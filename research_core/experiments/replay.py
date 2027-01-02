"""Nối diễn tập thực địa với web: đọc lại kịch bản từ artifact, ghi kết quả thành artifact cùng khuôn để phát lại."""
from __future__ import annotations

import math
from dataclasses import replace

from research_core.domain.models import (
    NO_HAZARD,
    VEHICLES,
    Event,
    Hazard,
    Scenario,
    Team,
    VehicleType,
    VictimSite,
)
from research_core.expert.engine import ExpertSystem
from research_core.oracle.routers import DijkstraRouter
from research_core.roadgraph.graph import RoadGraph
from research_core.roadgraph.passability import PassabilityLayer

from .artifact import SCHEMA, HubNames
from .field import DEADLINES, FieldOptions, Outcome, rehearse, supplies, with_urgency
from .robust import candidates, choose, futures

WALK_MIN = 12.0  # đi bộ tới chỗ cao trong ngần này phút là cùng


def scenario_of(run: dict) -> Scenario:
    """Kịch bản đã dùng để tạo ra artifact `run`."""
    events = []
    run = run | {"sites": [s for s in run["sites"] if s["source"] != "handover"]}
    for ep in run["epochs"]:
        changes = {e: Hazard(**ep["edges"][str(e)]["h"]) if str(e) in ep["edges"] else NO_HAZARD
                   for e in ep["changed_edges"]}
        events.append(Event(ep["t"], ep["label"], changes, ep["source"]))
    teams = tuple(Team(t["id"], VehicleType(t["vehicle"]), t["node"], t["time_budget"], t["fuel_budget"])
                  for t in run["teams"])
    sites = tuple(VictimSite(s["id"], s["node"], s["people"], s["service"], s["source"], s.get("urgency", 0),
                             s.get("deadline", DEADLINES[s.get("urgency", 0)])) for s in run["sites"])
    return Scenario(run["scenario"], run["graph"], run["scenario_seed"], run["intensity"], teams, sites,
                    tuple(events), tuple(run["stations"]))


def add_teams(sc: Scenario, vehicles: list[str]) -> Scenario:
    """Thêm đội đậu ở trạm chỉ huy, quỹ thời gian bằng trung bình các đội đang có."""
    teams = list(sc.teams)
    minutes = sum(t.time_budget_min for t in sc.teams) / len(sc.teams)
    for name in vehicles:
        v = VehicleType(name)
        fuel = minutes / 60 * min(VEHICLES[v].max_speed_kmh, 30) * VEHICLES[v].fuel_per_km * .7
        teams.append(Team(f"D{len(teams) + 1}", v, sc.stations[0], round(minutes, 1), round(fuel, 2)))
    return replace(sc, teams=tuple(teams), bases=sc.stations)


def shelters(graph: RoadGraph, sc: Scenario) -> dict[str, list[list[float]]]:
    """Từ mỗi điểm có người, đi bộ tới được những nút đường nào theo tình trạng lúc đầu: [[nút, phút]]."""
    foot = VehicleType.FOOT
    layer = PassabilityLayer(graph, [foot])
    layer.apply(sc.events[0].changes)
    router, out = DijkstraRouter(graph, layer.cost[foot]), {}
    for i, s in enumerate(sc.sites):
        if s.source == "handover":
            continue
        near = []
        for n, path in router.paths(s.node, set(range(len(graph.nodes)))).items():
            if path is not None and (t := sum(layer.time[foot][e] for e in path)) <= WALK_MIN:
                near.append([n, round(t, 1)])
        out[str(i)] = sorted(near, key=lambda x: (x[1], x[0]))
    return out


def _epoch_edges(graph: RoadGraph, layer: PassabilityLayer, vehicles) -> dict:
    out = {}
    for eid, h in sorted(layer.hazard.items()):
        verdicts = {v: layer.verdict(v, eid) for v in vehicles}
        out[eid] = {"h": {k: x for k, x in h.as_dict().items() if x},
                    "s": {v.value: d.state.value for v, d in verdicts.items()},
                    "why": {v.value: [{"id": f["rule"], "name": f["name"], "because": f["because"]} for f in d.trace]
                            for v, d in verdicts.items() if d.trace}}
    return out


def to_run(graph: RoadGraph, out: Outcome, base: dict, title: str = "") -> dict:
    """Artifact phát lại được trong cảnh 3D: mỗi mốc sự cố là một mốc, tuyến là những gì các đội THẬT SỰ đã đi."""
    sc = out.sc
    vehicles = sorted({t.vehicle for t in sc.teams})
    layer = PassabilityLayer(graph, vehicles, ExpertSystem())
    n = sum(s.source != "handover" for s in sc.sites)
    n += sum(s.node != sc.stations[0] or s.people > 0 for s in sc.sites[n:])  # bỏ các chỗ dành sẵn không dùng tới
    sc, K, names = replace(sc, sites=sc.sites[:n]), len(sc.teams), HubNames()
    end = max([c.log[-1].t1 for c in out.crews if c.log], default=0.0)
    epochs, times = [], [e.t_sim for e in sc.events if e.t_sim < end or not e.t_sim]
    for i, t0 in enumerate(times):
        ev = sc.events[i]
        layer.apply(ev.changes)
        stop = times[i + 1] if i + 1 < len(times) else math.inf
        left = [0 if s.source == "handover" else s.people for s in sc.sites]
        done: dict[str, int] = {}
        for k, c in enumerate(out.crews):  # mọi việc đã bắt đầu trước mốc này
            for m in c.log:
                if m.t0 >= t0:
                    break
                if m.kind == "serve":
                    left[m.site] -= m.count
                    if not left[m.site]:
                        done[str(m.site)] = k
                elif m.kind == "drop" and m.site >= 0:
                    left[m.site] += m.count
        done = {s: k for s, k in done.items() if not left[int(s)]}
        teams, routes, visits, stops = [], [], [], []
        for k, c in enumerate(out.crews):
            state, seq, load = {"node": sc.teams[k].depot_node, "ready": 0.0}, [], 0
            leg, clock, last, tow, afloat, there = [], 0.0, None, False, False, 0.0
            for m in c.log:
                if m.t0 < t0:
                    if m.kind == "go":
                        state["node"] = m.node
                    elif m.kind == "launch":
                        afloat = m.code > 0
                    else:
                        load += m.count if m.kind == "serve" else -m.count
                    if m.t1 > t0:  # việc dở lúc sang mốc
                        clock = there = m.t1 - t0
                        state["ready"] = round(clock, 3)
                        if m.kind == "go":
                            state["move"] = [m.code, round((t0 - m.t0) / (m.t1 - m.t0), 4)]
                        elif m.kind == "serve":
                            state |= {"serving": m.site, "boarding": m.count}
                        elif m.kind == "drop" and m.site < 0:
                            state["dropping"] = m.count
                    continue
                if last is not None and last >= stop:
                    break  # đã tới chỗ dừng đầu tiên sau mốc kế tiếp
                if m.kind == "go":
                    if not leg:
                        clock = max(clock, m.t0 - t0)
                    leg.append(m.code)
                    tow, there = m.tow, m.t1 - t0
                    continue
                begin, leave = m.t0 - t0, m.t1 - t0
                arrive = min(there, begin) if leg else min(max(clock, 0.0), begin)
                load += {"serve": m.count, "drop": -m.count}.get(m.kind, 0)
                s = {"node": m.node, "leg": {"p": leg, "t": round(max(arrive - clock, 0.0), 3), "r": 0, "f": 0}
                     | ({"tow": True} if tow else {}), "arrive": round(arrive, 3), "leave": round(leave, 3),
                     "took": {"serve": m.count, "drop": -m.count}.get(m.kind, 0), "load": load}
                if begin > arrive + 1e-3:
                    s["begin"] = round(begin, 3)
                if m.kind == "launch":
                    s["launch"] = "down" if m.code > 0 else "up"
                elif m.kind == "serve":
                    s["site"] = m.site
                    if any(x.get("site") == m.site for x in seq):
                        s["again"] = True
                elif m.site >= 0:
                    s["handover"] = m.site
                seq.append(s)
                leg, clock, last, tow, there = [], leave, m.t0, False, leave
            if leg:  # xe chạy nhưng chưa tới đâu thì bị chặn hoặc hết giờ
                goes = [m for m in c.log if m.kind == "go" and m.t0 >= t0]
                arrive = goes[-1].t1 - t0
                seq.append({"node": goes[-1].node, "leg": {"p": leg, "t": round(arrive - clock, 3), "r": 0, "f": 0}
                            | ({"tow": True} if tow else {}),
                            "arrive": round(arrive, 3), "leave": round(arrive, 3), "took": 0, "load": load})
            carried = sum(m.count * {"serve": 1, "drop": -1}.get(m.kind, 0) for m in c.log if m.t0 < t0)
            if carried:
                state["load"] = carried
            if afloat:
                state["afloat"] = True
            teams.append(state)
            stops.append(seq)
            routes.append(list(dict.fromkeys(s["site"] for s in seq if "site" in s)))
            visits.append([K + s["site"] if "site" in s else K + n for s in seq if "launch" not in s])
        guides, landings = next((g, x) for t, g, x in reversed(out.guides) if t <= t0 + 1e-6)
        plan = {"obj": [0, 0, sum(x > 0 for x in left)], "routes": routes, "visits": visits, "stops": stops}
        epochs.append({"t": ev.t_sim, "label": ev.label, "source": ev.source, "changed": len(ev.changes),
                       "changed_edges": sorted(ev.changes), "edges": _epoch_edges(graph, layer, vehicles), "legs": {},
                       "algorithms": {"field": {"hv": 0, "ms": 0, "plans": [plan], "info": {}, "history": {"hv": []}}},
                       "done": done, "left": left, "teams": teams, "landings": list(landings),
                       **names.of(guides, landings)})
    sites = []
    for s in sc.sites:
        x = {"id": s.id, "node": s.node, "people": 0 if s.source == "handover" else s.people,
             "service": s.service_min, "source": s.source}
        if s.urgency:
            x |= {"urgency": s.urgency, "deadline": s.deadline_min}
        sites.append(x)
    return {"schema": SCHEMA, **{k: base[k] for k in ("note", "graph", "scenario", "scenario_seed", "algo_seed",
                                                      "iterations", "intensity")},
            "id": f"{base['id']}-dien-tap", "title": title or base["title"], "algorithms": ["field"],
            "vehicles": {v.value: VEHICLES[v].label for v in vehicles},
            "teams": [{"id": t.id, "vehicle": t.vehicle.value, "node": t.depot_node, "time_budget": t.time_budget_min,
                       "fuel_budget": t.fuel_budget, "seats": VEHICLES[t.vehicle].seats} for t in sc.teams],
            "stations": list(sc.stations), "sites": sites, "epochs": epochs,
            **{k: base[k] for k in ("access", "fleet") if k in base}}


def _tidy(m: dict) -> dict:
    return {k: round(v, 2) if isinstance(v, float) else v for k, v in m.items()}


def rehearse_run(graph: RoadGraph, run: dict, o: dict) -> dict:
    """Một lần diễn tập theo lựa chọn trên web. `o`: các trường của FieldOptions, thêm `extra` (đội xin thêm),
    `supply` (UAV chở hàng), `robust` (chọn phương án chịu bất ngờ), `mine` (phân công của người chơi)."""
    sc = scenario_of(run)
    if all(s.source != "user" for s in sc.sites):
        sc = with_urgency(sc)
    if o.get("brief"):  # chỉ hỏi tình hình các điểm, chưa diễn tập
        return {"sites": [{"urgency": s.urgency, "deadline": s.deadline_min} for s in sc.sites],
                "shelters": shelters(graph, sc)}
    sc = add_teams(sc, list(o.get("extra") or ()))
    known = FieldOptions.__dataclass_fields__
    opt = FieldOptions(**{k: v for k, v in o.items() if k in known and k != "routes"})
    picked = None
    if o.get("robust"):
        plans = candidates(graph, sc, 8, 40, 2)
        picked, table = choose(graph, sc, plans, futures(graph, sc, 8, seed=1))
        opt = replace(opt, routes=plans[picked], rethink=True)
        picked = {"changed": picked > 0, "plain": _tidy(table[0]), "robust": _tidy(table[picked])}
    if o.get("mine"):
        opt = replace(opt, routes=tuple(tuple(r) for r in o["mine"]), rethink=bool(o.get("rethink")))
    fleet = run.get("fleet") or None
    out = rehearse(graph, sc, opt, fleet=fleet)
    crews = [[["tow" if m.tow else m.kind, round(m.t0, 3), round(m.t1, 3), m.code, m.site, m.count, m.node]
              for m in c.log] for c in out.crews]
    return {
        "run": to_run(graph, out, run), "metrics": _tidy(out.metrics()), "crews": crews,
        "notes": [n for n in out.notes if n["kind"] != "plan"] + [
            {"t": n["t"], "kind": "plan"} for n in out.notes if n["kind"] == "plan"],
        "seen": {str(e): round(t, 1) for e, t in sorted(out.seen.items())}, "sweep": round(out.sweep_min, 1),
        "known": [None if x == math.inf else round(x, 1) for x in out.known_site],
        "drops": supplies(graph, out) if o.get("supply") else [], "robust": picked,
        "routes": next((n["routes"] for n in out.notes if n["kind"] == "plan"), [list(r) for r in opt.routes or ()]),
    }


__all__ = ["rehearse_run", "scenario_of", "shelters", "to_run"]
