"""Ghi kết quả một lần chạy thành artifact JSON tự đủ cho web đọc. Web không gọi lại thuật toán."""
from __future__ import annotations

import gzip
import json
from dataclasses import replace
from pathlib import Path

from research_core.domain.models import VEHICLES, Scenario
from research_core.expert.engine import ExpertSystem
from research_core.objectives.pareto import hypervolume
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.survey import access, narrow
from research_core.uav.coverage import plan_fleet

from .relay import Stop
from .rolling import Step, run_rolling
from .runner import SuiteConfig

SCHEMA = 4


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
    path.write_bytes(gzip.compress(raw, 9, mtime=0) if path.suffix == ".gz" else raw)


def _path_nodes(graph: RoadGraph, start: int, path: list[int]) -> list[int]:
    """Chiều đi của từng cạnh: dương nếu đi u→v, âm nếu v→u; mã hóa ±(id + 1)."""
    out, cur = [], start
    for e in path:
        edge = graph.edges[e]
        out.append(e + 1 if edge.u == cur else -(e + 1))
        cur = edge.v if edge.u == cur else edge.u
    return out


def _stops(graph: RoadGraph, start: int, stops: list[Stop]) -> list[dict]:
    """Từng lần dừng của một đội để web phát lại đúng như lõi đã tính, không phải suy ra từ thứ tự ghé."""
    out = []
    for x in stops:
        leg = {"p": _path_nodes(graph, start, x.leg.edges), "t": round(x.leg.minutes, 2), "r": round(x.leg.risk, 4),
               "f": round(x.leg.fuel, 3)}
        row = {"node": x.node, "leg": leg | ({"tow": True} if x.leg.towed else {}), "arrive": round(x.arrive, 3),
               "leave": round(x.leave, 3), "took": x.took, "load": x.load}
        if x.begin > x.arrive + 1e-6:
            row["begin"] = round(x.begin, 3)
        if x.kind == "launch":
            row["launch"] = "down" if x.afloat else "up"
        elif x.site >= 0:
            row["site" if x.kind == "site" else "handover"] = x.site
        if x.again:
            row["again"] = True
        out.append(row)
        start = x.node
    return out


class HubNames:
    """Mỗi điểm tập kết giữ nguyên một chữ cái suốt lượt diễn tập, để không ai bị gọi tới nhầm chỗ."""

    def __init__(self):
        self.names: dict[int, str] = {}

    def __getitem__(self, node: int) -> str:
        i = len(self.names)
        return self.names.setdefault(node, chr(65 + i % 26) + (str(i // 26) if i >= 26 else ""))

    def of(self, guides, landings) -> dict:
        """Phần `hubs` và `guides` của một mốc trong artifact."""
        # Nhóm ở yên ngay chỗ xuồng vẫn trả người thì chỗ đó chính là điểm tập kết của họ.
        guides = [replace(g, hub=True, why="") if not g.hub and not g.path and g.node in landings else g
                  for g in guides]
        walk = dict.fromkeys(g.node for g in guides if g.hub)
        hubs = [{"node": n, "name": self[n], **({"water": True} if n in landings else {})}
                for n in [*walk, *(n for n in landings if n not in walk)]]
        rows = []
        for g in guides:
            row: dict = {"node": g.node}
            if g.path:
                row |= {"p": list(g.path), "t": round(g.minutes, 2)} | ({"at": round(g.at, 4)} if g.at else {})
            rows.append(row | ({"hub": self[g.node]} if g.hub else {"why": g.why} if g.why else {}))
        return {"hubs": hubs, "guides": rows}


def _compact(trace: list[dict], served: int, visits) -> list[dict]:
    """Bỏ nghiệm tốt nhất ở những vòng nó không đổi; web giữ lại bản gần nhất."""
    out, last = [], None
    for step in trace:
        found = [[round(t, 1), round(r, 4), int(u) - served] for t, r, u in step["found"]]
        row = {"tried": [visits(x) for x in step["tried"]], "found": found}
        if step["best"] != last:
            last = step["best"]
            row["best"] = visits(last)
        out.append(row)
    return out


def _survey(graph: RoadGraph, sc: Scenario) -> dict:
    """Xe nào vào được từng lối đi khi chưa tính sự cố, và phương án bay quét. Đồ thị chưa khảo sát thì không có."""
    fits = access(graph)
    if not fits:
        return {}
    return {
        "access": {i: {v: {"s": d.state.value, "why": [f["name"] for f in d.trace]} for v, d in x.items()}
                   for i, x in fits.items() if x},
        "fleet": plan_fleet(graph, narrow(graph), sc.stations[0]),
    }


def build_artifact(run_id: str, title: str, cfg: SuiteConfig, sc: Scenario, graph: RoadGraph,
                   algorithms: tuple[str, ...], note: str = "") -> dict:
    """Diễn tập trọn một kịch bản và gom mọi thứ web cần để phát lại."""
    vehicles = sorted({t.vehicle for t in sc.teams})
    epochs, names = [], HubNames()
    steps: list[Step] = list(run_rolling(cfg, sc, graph, algorithms, ExpertSystem(**cfg.expert)))
    real = len(sc.sites)
    used = real + len(steps[-1].slots)  # bỏ các chỗ dành sẵn cho điểm tập kết mà không dùng tới
    for now in steps:
        ev, inst, cache, layer = now.event, now.inst, now.cache, now.cache.layer
        legs: dict[str, dict] = {}

        def visits(routes, inst=inst):
            return [[shift(j) for j in inst.visits(k, x)] for k, x in enumerate(routes)]

        def shift(j, inst=inst):
            return j - (inst.n - used if j >= inst.K + inst.n else 0)

        algos = {}
        # Trục thứ ba trong artifact chỉ đếm điểm còn phải cứu, không tính điểm đã xong.
        served = sum(not p for p in now.left)
        for name, r in now.results.items():
            plans = sorted(r.archive, key=now.rank)  # đầu danh sách là phương án các đội sẽ đi theo
            if r.trace:
                r.trace[-1]["best"] = plans[0].routes  # chiếu xong thì dừng đúng ở phương án được chọn
            shown = [p.routes for p in plans]
            for step in r.trace:
                shown += [*step["tried"], *([step["best"]] if step["best"] else [])]
            for routes in shown:
                for k, route in enumerate(routes):
                    v, prev = sc.teams[k].vehicle, k
                    for j in inst.visits(k, route):
                        key = f"{v.value}:{shift(prev)}:{shift(j)}"
                        if key not in legs:
                            path, t, risk, fuel = cache.leg(v, prev, j)
                            legs[key] = {"p": _path_nodes(graph, cache.terminals[prev], path),
                                         "t": round(t, 2), "r": round(risk, 4), "f": round(fuel, 3)}
                        prev = j
            algos[name] = {
                **({"trace": _compact(r.trace, served, visits)} if r.trace else {}),
                "hv": round(hypervolume(r.archive, inst), 5), "ms": round(r.history["ms"][-1], 1),
                "info": r.info,
                "plans": [{"obj": [round(p.objectives[0], 2), round(p.objectives[1], 4), int(p.objectives[2]) - served],
                           "routes": [list(x) for x in p.routes], "visits": visits(p.routes),
                           "stops": [_stops(graph, now.teams[k].node, x) for k, x in enumerate(now.line(p).stops)],
                           **({"stranded": now.line(p).stranded} if now.line(p).stranded else {})} for p in plans],
                "history": {h: [round(x, 5) for x in r.history[h]] for h in ("hv", "diversity") if h in r.history},
            }
        edges = {}
        for eid, h in sorted(now.hazard.items()):
            verdicts = {v: layer.verdict(v, eid, h) for v in vehicles}
            edges[eid] = {
                "h": {k: x for k, x in h.as_dict().items() if x},
                "s": {v.value: d.state.value for v, d in verdicts.items()},
                "why": {v.value: [{"id": f["rule"], "name": f["name"], "because": f["because"]} for f in d.trace]
                        for v, d in verdicts.items() if d.trace},
            }
        epochs.append({"t": ev.t_sim, "label": ev.label, "source": ev.source, "changed": len(ev.changes),
                       "changed_edges": sorted(ev.changes), "edges": edges, "legs": legs, "algorithms": algos,
                       "done": {str(s): k for s, k in sorted(now.done.items())},
                       "left": list(now.left[:used]), "teams": [t.as_dict() for t in now.teams],
                       "landings": list(now.cache.landings),
                       **names.of(now.guides, now.cache.landings)})
    spots = [{"id": f"TK{i + 1}", "node": n, "people": 0, "service": 0, "source": "handover"}
             for i, n in enumerate(steps[-1].slots)]
    return {
        "schema": SCHEMA, "id": run_id, "title": title, "note": note, "graph": graph.id, "scenario": sc.id,
        "scenario_seed": sc.scenario_seed, "algo_seed": cfg.algo_seed, "iterations": cfg.iterations,
        "intensity": sc.intensity, "algorithms": list(algorithms),
        "vehicles": {v.value: VEHICLES[v].label for v in vehicles},
        "teams": [{"id": t.id, "vehicle": t.vehicle.value, "node": t.depot_node, "time_budget": t.time_budget_min,
                   "fuel_budget": t.fuel_budget, "seats": VEHICLES[t.vehicle].seats} for t in sc.teams],
        "stations": list(sc.stations),
        "sites": [{"id": s.id, "node": s.node, "people": s.people, "service": s.service_min, "source": s.source,
                   **({"urgency": s.urgency, "deadline": s.deadline_min} if s.urgency else {})} for s in sc.sites]
        + spots,
        "epochs": epochs,
        **_survey(graph, sc),
    }


def summary_of(art: dict) -> dict:
    """Dòng tóm tắt cho màn hình danh sách."""
    keys = ("id", "title", "note", "graph", "scenario_seed", "algo_seed", "iterations", "intensity", "algorithms")
    main = art["algorithms"][0]
    return {k: art[k] for k in keys} | {
        "teams": len(art["teams"]), "sites": sum(s["source"] != "handover" for s in art["sites"]),
        "epochs": len(art["epochs"]),
        "uav": any(e["source"] == "uav" for e in art["epochs"]),
        "hv": [e["algorithms"][main]["hv"] for e in art["epochs"]],
        "pareto_size": len(art["epochs"][-1]["algorithms"][main]["plans"]),
    }


def save_artifact(art: dict, directory: Path) -> Path:
    path = directory / f"{art['id']}.json.gz"
    write_json(path, art)
    index = directory / "index.json"
    items = json.loads(index.read_text(encoding="utf-8")) if index.exists() else []
    items = sorted([i for i in items if i["id"] != art["id"]] + [summary_of(art)], key=lambda i: i["id"])
    index.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    return path
