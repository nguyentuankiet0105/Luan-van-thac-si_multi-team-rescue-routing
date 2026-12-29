"""Sinh kịch bản CÓ CẤU TRÚC và có seed: vùng trũng dễ ngập, sườn dốc dễ sạt, sự cố lan theo thời gian."""
from __future__ import annotations

import math
import random
from dataclasses import dataclass, replace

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
from research_core.roadgraph.graph import RoadGraph, haversine_m


@dataclass(frozen=True)
class Intensity:
    basins: int  # số vùng ngập
    peak_m: float  # mực nước dâng tối đa
    radius: float  # bán kính vùng ngập, tỉ lệ kích thước bản đồ
    slides: int
    blockages: float  # tỉ lệ cạnh có vật cản
    bridge_p: float


INTENSITY = {
    "low": Intensity(1, 1.0, 0.18, 1, 0.005, 0.05),
    "medium": Intensity(2, 1.6, 0.22, 3, 0.012, 0.15),
    "high": Intensity(3, 2.4, 0.28, 6, 0.025, 0.30),
}


@dataclass(frozen=True)
class ScenarioSpec:
    graph_id: str
    n_sites: int = 24
    vehicles: tuple[str, ...] = ("heavy", "pickup", "motorbike", "boat")
    intensity: str = "medium"
    n_events: int = 4  # số lần biến động sau thời điểm ban đầu
    event_gap_min: float = 20.0
    time_budget_min: float = 150.0
    reopen: bool = False  # có đường thông trở lại ở nửa sau kịch bản hay không
    incidents: int = 0  # số sự cố mỗi loại: cây đổ, sập công trình, cháy, rò điện (0 = không sinh)


def _weighted(rng: random.Random, items: list[int], weights: list[float]) -> int:
    return rng.choices(items, weights)[0]


def generate(graph: RoadGraph, spec: ScenarioSpec, scenario_seed: int) -> Scenario:
    rng = random.Random(f"scenario-{scenario_seed}")
    cfg = INTENSITY[spec.intensity]
    mids = [graph.midpoint(i) for i in range(len(graph.edges))]
    lats = [n[0] for n in graph.nodes]
    lons = [n[1] for n in graph.nodes]
    extent = haversine_m((min(lats), min(lons)), (max(lats), max(lons)))
    hazards, basins = _hazard_field(graph, cfg, spec, mids, extent, rng)

    if spec.incidents:
        _incidents(graph, spec, mids, hazards, random.Random(f"incidents-{scenario_seed}"))

    # Mỗi event chỉ ghi các cạnh có tình trạng khác mốc trước.
    events: list[Event] = []
    prev: dict[int, Hazard] = {}
    for step, now in enumerate(hazards):
        diff = {e: h for e, h in now.items() if prev.get(e, NO_HAZARD) != h}
        diff |= {e: NO_HAZARD for e in prev if e not in now}
        label = "Tình trạng ban đầu" if step == 0 else f"Biến động lần {step}"
        events.append(Event(step * spec.event_gap_min, label, dict(sorted(diff.items()))))
        prev = now

    teams = _teams(graph, spec, rng)
    sites = _sites(graph, spec, basins, extent, {t.depot_node for t in teams}, rng)
    return Scenario(f"{graph.id}-{spec.intensity}-s{scenario_seed}", graph.id, scenario_seed, spec.intensity,
                    teams, sites, tuple(events))


def _hazard_field(graph, cfg, spec, mids, extent, rng):
    ids = list(range(len(graph.edges)))
    # Tâm ngập ưu tiên nơi thấp.
    low = [math.exp(-e.elev_min / 4) for e in graph.edges]
    basins = [(_weighted(rng, ids, low), rng.uniform(.7, 1.3) * cfg.radius * extent / 2,
               rng.uniform(.7, 1.2) * cfg.peak_m, 0) for _ in range(cfg.basins)]
    # Một vùng ngập phát sinh muộn (nước tràn sang nơi khác).
    basins.append((_weighted(rng, ids, low), .8 * cfg.radius * extent / 2, cfg.peak_m,
                   rng.randint(1, max(spec.n_events, 1))))
    # Tâm sạt lở ưu tiên sườn dốc.
    steep = [max(e.slope, 0.001) ** 2 for e in graph.edges]
    slides = [(_weighted(rng, ids, steep), rng.uniform(80, 250), rng.uniform(.3, 1.0), rng.randint(0, spec.n_events))
              for _ in range(cfg.slides)]
    blocks = [(e, rng.uniform(.2, 1.0), rng.randint(0, spec.n_events)) for e in ids if rng.random() < cfg.blockages]
    bridges = [(i, rng.uniform(.1, 1.0), rng.randint(0, spec.n_events))
               for i, e in enumerate(graph.edges) if e.bridge and rng.random() < cfg.bridge_p]
    peak_step = spec.n_events if not spec.reopen else max(1, spec.n_events // 2)

    steps = []
    for step in range(spec.n_events + 1):
        now: dict[int, Hazard] = {}
        for center, radius, peak, start in basins:
            if step < start:
                continue
            grow = (0.45 + 0.55 * (step - start) / max(peak_step - start, 1)) if step <= peak_step \
                else max(0.0, 1 - 0.45 * (step - peak_step))
            level = graph.edges[center].elev_min + peak * min(grow, 1.0)
            for e, m in enumerate(mids):
                if graph.edges[e].bridge:
                    continue
                d = haversine_m(mids[center], m)
                if d > radius:
                    continue
                # Mặt nước hạ dần ra rìa vùng ngập.
                depth = level - graph.edges[e].elev_min - peak * (d / radius) ** 2 * .6
                depth = round(min(depth, 3.0) * 20) / 20
                if depth >= 0.05:
                    h = now.get(e, NO_HAZARD)
                    now[e] = replace(h, flood_m=max(h.flood_m, depth))
        for center, radius, sev, start in slides:
            if step < start:
                continue
            reach = radius * (1 + .25 * (step - start))
            for e, m in enumerate(mids):
                d = haversine_m(mids[center], m)
                if d <= reach and (e == center or graph.edges[e].slope > .03):
                    h = now.get(e, NO_HAZARD)
                    s = round(sev * (1 - .6 * d / reach), 2)
                    now[e] = replace(h, debris=max(h.debris, s))
        for e, sev, start in blocks:
            if step >= start and not (spec.reopen and step >= start + 2):  # được dọn sau hai mốc
                now[e] = replace(now.get(e, NO_HAZARD), obstruction=round(sev, 2))
        for e, sev, start in bridges:
            if step >= start:
                now[e] = replace(now.get(e, NO_HAZARD), bridge_damage=round(sev, 2))
        steps.append(now)
    return steps, basins


def _incidents(graph, spec, mids, steps, rng) -> None:
    """Thêm sự cố đô thị vào các mốc. Dùng bộ sinh số riêng nên không đổi phần còn lại của kịch bản."""
    main = {"primary", "secondary", "tertiary"}
    long = [i for i, e in enumerate(graph.edges) if e.length_m >= 25 and not e.bridge]
    wet = [i for i in long if steps[0].get(i, NO_HAZARD).flood_m >= 0.1]
    pools = {"tree": [i for i in long if graph.edges[i].road_class in main],
             "collapse": [i for i in long if graph.edges[i].road_class not in main],
             "fire": [i for i in long if graph.edges[i].road_class not in main], "electric": wet}
    used: list[int] = []
    for kind, pool in pools.items():
        for k in range(spec.incidents):
            free = [i for i in pool or long if all(haversine_m(mids[i], mids[j]) > 110 for j in used)]
            if not free:
                continue
            e = rng.choice(free)
            used.append(e)
            sev = round(rng.uniform(.6, 1.0), 2)
            for step in range(k % len(steps), len(steps)):  # mốc đầu có đủ bốn loại, các mốc sau thêm dần
                now = steps[step]
                now[e] = replace(now.get(e, NO_HAZARD), **{kind: sev})
                if kind == "fire":  # khói và nhiệt lan sang các đoạn sát bên
                    for i, m in enumerate(mids):
                        if i != e and haversine_m(m, mids[e]) < 45:
                            h = now.get(i, NO_HAZARD)
                            now[i] = replace(h, fire=max(h.fire, 0.3))


def _teams(graph: RoadGraph, spec: ScenarioSpec, rng: random.Random) -> tuple[Team, ...]:
    # Điểm xuất phát đặt ở nơi cao, trên đường lớn: hai đến ba căn cứ dùng chung.
    main = {"trunk", "primary", "secondary", "tertiary"}
    cand = sorted({n for e in graph.edges if e.road_class in main and e.width_m >= 5 for n in (e.u, e.v)})
    cand = cand or list(range(len(graph.nodes)))
    cand.sort(key=lambda n: (-graph.nodes[n][2], n))
    high = cand[: max(6, len(cand) // 3)]
    bases = rng.sample(high, min(len(high), max(1, (len(spec.vehicles) + 1) // 2)))
    teams = []
    for k, name in enumerate(spec.vehicles):
        v = VehicleType(name)
        cap = VEHICLES[v]
        budget = spec.time_budget_min * rng.uniform(.85, 1.15)
        fuel = budget / 60 * min(cap.max_speed_kmh, 30) * cap.fuel_per_km * .7
        teams.append(Team(f"D{k + 1}", v, bases[k % len(bases)], round(budget, 1), round(fuel, 2)))
    return tuple(teams)


def _sites(graph, spec, basins, extent, taken, rng) -> tuple[VictimSite, ...]:
    centers = [graph.midpoint(b[0]) for b in basins]
    nodes = [n for n in range(len(graph.nodes)) if n not in taken]
    # Nạn nhân tập trung quanh vùng ngập nhưng vẫn có nơi khác.
    w = [0.15 + sum(math.exp(-haversine_m(c, graph.nodes[n][:2]) / (0.12 * extent)) for c in centers) for n in nodes]
    chosen: list[int] = []
    while len(chosen) < min(spec.n_sites, len(nodes)):
        n = _weighted(rng, nodes, w)
        if n not in chosen:
            chosen.append(n)
    return tuple(VictimSite(f"N{i + 1:02}", n, (p := rng.randint(1, 8)), round(4 + 1.0 * p, 1))
                 for i, n in enumerate(chosen))
