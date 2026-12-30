"""Từ ảnh UAV tới dữ kiện cho hệ chuyên gia.

YOLO tách mặt đường thông và mặt đường bị chặn. Phần mặt đường bị chặn trở thành mức `debris` của đoạn đường được
chụp; hệ chuyên gia mới kết luận từng loại xe có qua được hay không. Ảnh không thấy đủ mặt đường thì không kết luận.
"""
from __future__ import annotations

import math
import random
from dataclasses import asdict, replace
from pathlib import Path

from research_core.domain.models import NO_HAZARD, Event, Hazard, Scenario
from research_core.roadgraph.graph import RoadGraph, haversine_m
from research_core.roadgraph.overture import ALLEYS

from .detector import Detection, Detector
from .georef import CameraPose, footprint, ground_width_m, pixel_to_latlon

SNAP_ROAD_M = 12.0  # tâm ảnh cách tim đường quá mức này thì ảnh không nói về đoạn đường nào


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


def simulate_poses(graph: RoadGraph, scenario: Scenario, count: int, seed: int,
                   altitude_m: float = 55.0, apart_m: float = 60.0) -> list[CameraPose]:
    """Vị trí chụp MÔ PHỎNG: dataset công khai không công bố tọa độ, nên ảnh được đặt lên các đoạn đường mà kịch bản
    để trống (không ngập, không sự cố), đầu ảnh hướng theo trục đường. Seed quyết định ảnh nào ở đâu."""
    rng = random.Random(f"uav-{seed}")
    busy = {e for ev in scenario.events for e, h in ev.changes.items() if not h.is_clear()}
    free = [i for i, e in enumerate(graph.edges) if i not in busy and e.length_m >= 40
            and e.road_class not in ALLEYS]  # ảnh Florida chụp phố rộng, không đặt vào kiệt
    rng.shuffle(free)
    out: list[CameraPose] = []
    for e in free:
        g = graph.edges[e].geometry
        i = max(0, len(g) // 2 - 1)
        a, b = g[i], g[i + 1]
        mid = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if len(out) < count and all(haversine_m(mid, (p.lat, p.lon)) >= apart_m for p in out):
            dx, dy = _xy(a, b)
            out.append(CameraPose(*mid, altitude_m, math.degrees(math.atan2(dx, dy)) % 360))
    return out


def observe(graph: RoadGraph, images: list[Path], poses: list[CameraPose], detector: Detector,
            t_sim: float) -> dict:
    """Chạy nhận diện và gắn từng ảnh vào đoạn đường ở tâm ảnh. Kết quả là JSON thuần."""
    out_images, debris = [], {}
    for image, pose in zip(images, poses):
        f = detector.detect(image)
        items = []
        for d in f.detections:
            lat, lon = pixel_to_latlon(pose, *d.center, f.width, f.height)
            items.append(d.as_dict() | {"lat": round(lat, 6), "lon": round(lon, 6)})
        edge = nearest_edge(graph, (pose.lat, pose.lon), SNAP_ROAD_M)
        level = round(f.road.blocked, 2) if f.road.usable else None
        if edge is not None and level:
            debris[edge] = max(debris.get(edge, 0.0), level)
        gsd = ground_width_m(pose) / f.width
        width = round(f.road_px * gsd, 1) if f.road_px and f.road.usable else None
        out_images.append({"file": image.name, "width": f.width, "height": f.height, "pose": asdict(pose),
                           "footprint": [[round(a, 6), round(b, 6)] for a, b in footprint(pose, f.width, f.height)],
                           "edge": edge, "road_seen": round(f.road.seen, 3), "blocked": level,
                           "road_width_m": width, "detections": items})
    return {"schema": 2, "graph": graph.id, "t_sim": t_sim, "images": out_images,
            "debris": {str(e): v for e, v in sorted(debris.items())}}


def merge_observations(sc: Scenario, graph: RoadGraph, obs: dict) -> Scenario:
    """Đưa quan sát UAV vào kịch bản: nhập vào mốc cùng thời điểm, hoặc thêm một mốc mới nếu chưa có."""
    if obs["graph"] != graph.id:
        raise ValueError(f"Quan sát thuộc đồ thị {obs['graph']}, không phải {graph.id}")
    t, seen = float(obs["t_sim"]), {int(e): v for e, v in obs["debris"].items()}

    def raised(h: Hazard, e: int) -> Hazard:
        return replace(h, debris=max(h.debris, seen[e]))

    now: dict[int, Hazard] = {}
    for ev in sc.events:
        if ev.t_sim <= t:
            now.update(ev.changes)
    changes = {e: raised(now.get(e, NO_HAZARD), e) for e in seen}
    events, placed = [], False
    for ev in sc.events:
        if ev.t_sim > t:  # các mốc sau vẫn phải giữ đất đá mà UAV đã thấy
            if not placed:
                events.append(Event(t, "Quan sát từ ảnh UAV", dict(sorted(changes.items())), "uav"))
                placed = True
            ev = replace(ev, changes={e: raised(h, e) if e in seen else h for e, h in ev.changes.items()})
        elif ev.t_sim == t:
            ev = replace(ev, changes=dict(sorted((ev.changes | changes).items())), source="uav")
            placed = True
        events.append(ev)
    if not placed:
        events.append(Event(t, "Quan sát từ ảnh UAV", dict(sorted(changes.items())), "uav"))
    return replace(sc, id=sc.id + "-uav", events=tuple(events))


__all__ = ["Detection", "merge_observations", "observe", "simulate_poses"]
