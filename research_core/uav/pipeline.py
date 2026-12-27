"""Từ phát hiện trên ảnh UAV tới dữ kiện cho hệ chuyên gia và điểm nghi có nạn nhân.

Phương tiện nằm trên đường → mức vật cản của cạnh (hệ chuyên gia mới kết luận khả thông hay không).
Người → điểm nghi có nạn nhân, không phải nguy cơ.
"""
from __future__ import annotations

import math
import random
from dataclasses import asdict, replace
from pathlib import Path

from research_core.domain.models import NO_HAZARD, Event, Hazard, Scenario, VictimSite
from research_core.roadgraph.graph import RoadGraph, haversine_m

from .detector import PERSON, VEHICLE_CLASSES, Detection, Detector
from .georef import CameraPose, footprint, pixel_to_latlon

SNAP_ROAD_M = 12.0  # phương tiện cách tim đường quá mức này coi như không chắn đường
SNAP_PERSON_M = 250.0
VEHICLE_WIDTH_M = {"car": 2.0, "truck": 2.6, "bus": 2.6, "motorcycle": 0.8, "boat": 2.0}


def _xy(origin, p) -> tuple[float, float]:
    k = 111320.0
    return (p[1] - origin[1]) * k * math.cos(math.radians(origin[0])), (p[0] - origin[0]) * k


def distance_to_edge_m(graph: RoadGraph, eid: int, p: tuple[float, float]) -> float:
    pts = [_xy(p, q) for q in graph.edges[eid].geometry]
    best = math.inf
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        dx, dy = x2 - x1, y2 - y1
        s = dx * dx + dy * dy
        t = max(0.0, min(1.0, -(x1 * dx + y1 * dy) / s)) if s else 0.0
        best = min(best, math.hypot(x1 + t * dx, y1 + t * dy))
    return best


def nearest_edge(graph: RoadGraph, p, max_m: float) -> int | None:
    d, e = min((distance_to_edge_m(graph, i, p), i) for i in range(len(graph.edges)))
    return e if d <= max_m else None


def nearest_node(graph: RoadGraph, p, max_m: float) -> int | None:
    d, n = min((haversine_m(p, q[:2]), i) for i, q in enumerate(graph.nodes))
    return n if d <= max_m else None


def simulate_poses(graph: RoadGraph, scenario: Scenario, count: int, seed: int,
                   altitude_m: float = 60.0) -> list[CameraPose]:
    """Vị trí chụp MÔ PHỎNG: dataset công khai không công bố tọa độ, nên ảnh được đặt dọc các đường
    gần điểm nạn nhân, đầu ảnh hướng theo trục đường."""
    rng = random.Random(f"uav-{seed}")
    near = sorted({e for s in scenario.sites for _, e in graph.adj[s.node]})
    out = []
    for e in rng.sample(near, min(count, len(near))):
        g = graph.edges[e].geometry
        i = max(0, len(g) // 2 - 1)
        a, b = g[i], g[i + 1]
        dx, dy = _xy(a, b)
        out.append(CameraPose((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, altitude_m,
                              math.degrees(math.atan2(dx, dy)) % 360))
    return out


def observe(graph: RoadGraph, images: list[Path], poses: list[CameraPose], detector: Detector,
            t_sim: float) -> dict:
    """Chạy nhận diện và gắn từng phát hiện vào mạng đường. Kết quả là JSON thuần."""
    out_images, lateral, persons = [], {}, {}
    for image, pose in zip(images, poses):
        dets, (w, h) = detector.detect(image)
        items = []
        for d in dets:
            p = pixel_to_latlon(pose, *d.center, w, h)
            item = d.as_dict() | {"lat": round(p[0], 6), "lon": round(p[1], 6)}
            if d.cls in VEHICLE_CLASSES:
                item["edge"] = nearest_edge(graph, p, SNAP_ROAD_M)
                if item["edge"] is not None:
                    lateral[item["edge"]] = lateral.get(item["edge"], 0.0) + VEHICLE_WIDTH_M[d.cls]
            elif d.cls == PERSON:
                item["node"] = nearest_node(graph, p, SNAP_PERSON_M)
                if item["node"] is not None:
                    persons[item["node"]] = persons.get(item["node"], 0) + 1
            items.append(item)
        out_images.append({"file": image.name, "width": w, "height": h, "pose": asdict(pose),
                           "footprint": [[round(a, 6), round(b, 6)] for a, b in footprint(pose, w, h)],
                           "detections": items})
    # Mức vật cản = phần bề rộng đường bị phương tiện chiếm.
    obstruction = {str(e): round(min(1.0, m / graph.edges[e].width_m), 2) for e, m in sorted(lateral.items())}
    return {"schema": 1, "graph": graph.id, "t_sim": t_sim, "images": out_images,
            "obstruction": obstruction, "persons": {str(n): c for n, c in sorted(persons.items())}}


def merge_observations(sc: Scenario, graph: RoadGraph, obs: dict) -> Scenario:
    """Thêm một mốc biến động có nguồn UAV và các điểm nghi có nạn nhân mới vào kịch bản."""
    if obs["graph"] != graph.id:
        raise ValueError(f"Quan sát thuộc đồ thị {obs['graph']}, không phải {graph.id}")
    t = float(obs["t_sim"])
    now: dict[int, Hazard] = {}
    for ev in sc.events:
        if ev.t_sim <= t:
            now.update(ev.changes)
    changes = {}
    for key, level in obs["obstruction"].items():
        e = int(key)
        h = now.get(e, NO_HAZARD)
        changes[e] = replace(h, obstruction=max(h.obstruction, level))
    # Các mốc sau vẫn phải giữ vật cản mà UAV đã thấy.
    later = []
    for ev in sc.events:
        if ev.t_sim > t:
            fixed = {e: (replace(h, obstruction=max(h.obstruction, changes[e].obstruction)) if e in changes else h)
                     for e, h in ev.changes.items()}
            ev = replace(ev, changes=fixed)
            later.append(ev)
    events = [ev for ev in sc.events if ev.t_sim <= t]
    events.append(Event(t, "Quan sát từ ảnh UAV", dict(sorted(changes.items())), "uav"))
    known = {s.node for s in sc.sites} | {x.depot_node for x in sc.teams}
    extra = tuple(VictimSite(f"U{i + 1:02}", int(n), c, round(4 + c, 1), "uav")
                  for i, (n, c) in enumerate((n, c) for n, c in obs["persons"].items() if int(n) not in known))
    return replace(sc, id=sc.id + "-uav", events=tuple(events + later), sites=sc.sites + extra)


__all__ = ["Detection", "merge_observations", "observe", "simulate_poses"]
