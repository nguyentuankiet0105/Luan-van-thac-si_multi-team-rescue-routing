"""Ghi kết quả một lần chạy thành artifact JSON tự đủ cho web đọc. Web không gọi lại thuật toán."""
from __future__ import annotations

import gzip
import json
from pathlib import Path

from research_core.domain.models import VEHICLES, Scenario
from research_core.expert.engine import ExpertSystem
from research_core.objectives.pareto import hypervolume
from research_core.roadgraph.graph import RoadGraph

from .rolling import priority, run_rolling
from .runner import SuiteConfig

SCHEMA = 2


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


def _compact(trace: list[dict], served: int) -> list[dict]:
    """Bỏ nghiệm tốt nhất ở những vòng nó không đổi; web giữ lại bản gần nhất."""
    out, last = [], None
    for step in trace:
        found = [[round(t, 1), round(r, 4), int(u) - served] for t, r, u in step["found"]]
        row = {"tried": step["tried"], "found": found}
        if step["best"] != last:
            row["best"] = last = step["best"]
        out.append(row)
    return out


def _homeward(graph: RoadGraph, sc: Scenario, now, plan) -> list[dict | None]:
    """Chặng đưa người về căn cứ gần nhất sau điểm cuối, chỉ để trình diễn trên web.

    Bài toán tối ưu không tính chặng này: không nằm trong mục tiêu, quỹ thời gian hay nhiên liệu.
    """
    bases, out = {t.depot_node for t in sc.teams}, []
    for k, route in enumerate(plan.routes):
        v, start = sc.teams[k].vehicle, now.cache.terminals[now.inst.K + route[-1] if route else k]
        ways = [p for p in now.cache.routers[v].paths(start, bases).values() if p is not None]
        costs = [(now.cache.layer.path_metrics(v, p)[0], p) for p in ways]
        if not costs:
            out.append(None)  # mọi lối về đều bị chặn
            continue
        t, path = min(costs)
        out.append({"p": _path_nodes(graph, start, path), "t": round(t, 2)})
    return out


def build_artifact(run_id: str, title: str, cfg: SuiteConfig, sc: Scenario, graph: RoadGraph,
                   algorithms: tuple[str, ...], note: str = "") -> dict:
    """Diễn tập trọn một kịch bản và gom mọi thứ web cần để phát lại."""
    vehicles = sorted({t.vehicle for t in sc.teams})
    epochs = []
    for now in run_rolling(cfg, sc, graph, algorithms, ExpertSystem(**cfg.expert)):
        ev, inst, cache, layer = now.event, now.inst, now.cache, now.cache.layer
        legs: dict[str, dict] = {}
        algos = {}
        # Trục thứ ba trong artifact chỉ đếm điểm còn phải cứu, không tính điểm đã xong.
        served = len(now.done)
        for name, r in now.results.items():
            plans = sorted(r.archive, key=priority(inst))  # đầu danh sách là phương án các đội sẽ đi theo
            if r.trace:
                r.trace[-1]["best"] = plans[0].routes  # chiếu xong thì dừng đúng ở phương án được chọn
            shown = [p.routes for p in plans]
            for step in r.trace:
                shown += [*step["tried"], *([step["best"]] if step["best"] else [])]
            for routes in shown:
                for k, route in enumerate(routes):
                    v, prev = sc.teams[k].vehicle, k
                    for s in route:
                        j = inst.K + s
                        key = f"{v.value}:{prev}:{j}"
                        if key not in legs:
                            m = inst.time[v.value][prev][j], inst.risk[v.value][prev][j], inst.fuel[v.value][prev][j]
                            legs[key] = {"p": _path_nodes(graph, cache.terminals[prev], cache.path[(v, prev, j)]),
                                         "t": round(m[0], 2), "r": round(m[1], 4), "f": round(m[2], 3)}
                        prev = j
            algos[name] = {
                **({"trace": _compact(r.trace, served)} if r.trace else {}),
                "hv": round(hypervolume(r.archive, inst), 5), "ms": round(r.history["ms"][-1], 1),
                "info": r.info,
                "plans": [{"obj": [round(p.objectives[0], 2), round(p.objectives[1], 4), int(p.objectives[2]) - served],
                           "routes": [list(x) for x in p.routes]} for p in plans],
                "history": {h: [round(x, 5) for x in r.history[h]] for h in ("hv", "diversity") if h in r.history},
            }
        edges = {}
        for eid, h in sorted(layer.hazard.items()):
            verdicts = {v: layer.verdict(v, eid) for v in vehicles}
            edges[eid] = {
                "h": {k: x for k, x in h.as_dict().items() if x},
                "s": {v.value: d.state.value for v, d in verdicts.items()},
                "why": {v.value: [{"id": f["rule"], "name": f["name"], "because": f["because"]} for f in d.trace]
                        for v, d in verdicts.items() if d.trace},
            }
        epochs.append({"t": ev.t_sim, "label": ev.label, "source": ev.source, "changed": len(ev.changes),
                       "changed_edges": sorted(ev.changes), "edges": edges, "legs": legs, "algorithms": algos,
                       "done": {str(s): k for s, k in sorted(now.done.items())},
                       "teams": [t.as_dict() for t in now.teams]})
    # Chỉ mốc cuối mới có chặng về; ở các mốc trước, đội xong việc đứng chờ kế hoạch mới.
    epochs[-1]["home"] = _homeward(graph, sc, now, min(now.results[algorithms[0]].archive, key=priority(now.inst)))
    return {
        "schema": SCHEMA, "id": run_id, "title": title, "note": note, "graph": graph.id, "scenario": sc.id,
        "scenario_seed": sc.scenario_seed, "algo_seed": cfg.algo_seed, "iterations": cfg.iterations,
        "intensity": sc.intensity, "algorithms": list(algorithms),
        "vehicles": {v.value: VEHICLES[v].label for v in vehicles},
        "teams": [{"id": t.id, "vehicle": t.vehicle.value, "node": t.depot_node, "time_budget": t.time_budget_min,
                   "fuel_budget": t.fuel_budget} for t in sc.teams],
        "sites": [{"id": s.id, "node": s.node, "people": s.people, "service": s.service_min, "source": s.source}
                  for s in sc.sites],
        "epochs": epochs,
    }


def summary_of(art: dict) -> dict:
    """Dòng tóm tắt cho màn hình danh sách."""
    keys = ("id", "title", "note", "graph", "scenario_seed", "algo_seed", "iterations", "intensity", "algorithms")
    main = art["algorithms"][0]
    return {k: art[k] for k in keys} | {
        "teams": len(art["teams"]), "sites": len(art["sites"]), "epochs": len(art["epochs"]),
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
