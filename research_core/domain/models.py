"""Các khái niệm của bài toán. Module này không import module nào khác trong dự án."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum


class VehicleType(StrEnum):
    HEAVY = "heavy"  # xe hạng nặng
    PICKUP = "pickup"  # bán tải
    MOTORBIKE = "motorbike"  # xe máy
    FOOT = "foot"  # đi bộ
    BOAT = "boat"  # xuồng


@dataclass(frozen=True)
class Capability:
    """Năng lực của phương tiện. Thêm loại mới chỉ cần thêm một dòng, không phải sửa luật."""

    label: str
    max_speed_kmh: float
    max_wade_m: float  # độ sâu nước lội được
    min_width_m: float  # bề rộng đường tối thiểu
    max_slope: float  # độ dốc tối đa (tỉ lệ)
    debris_tolerance: float  # mức đất đá vượt được, 0..1
    obstruction_tolerance: float  # mức vật cản vượt được, 0..1
    bridge_tolerance: float  # mức hư hại cầu còn qua được, 0..1
    fuel_per_km: float  # đơn vị nhiên liệu trên 1 km
    seats: int  # số người được cứu chở được mỗi chuyến, không tính đội cứu hộ
    floats: bool = False
    draft_m: float = 0.0  # mớn nước tối thiểu để nổi
    height_m: float = 2.0  # chiều cao cả xe, người và đồ trên xe


# Các giá trị dưới đây là GIẢ ĐỊNH mô phỏng, cần hiệu chỉnh với đơn vị cứu hộ trước khi dùng thật.
VEHICLES: dict[VehicleType, Capability] = {
    VehicleType.HEAVY: Capability("Xe hạng nặng", 50, 0.90, 3.5, 0.12, 0.45, 0.55, 0.15, 1.00, 16,
                                    height_m=3.2),
    VehicleType.PICKUP: Capability("Bán tải", 60, 0.55, 2.4, 0.18, 0.30, 0.35, 0.40, 0.50, 6,
                                     height_m=2.2),
    VehicleType.MOTORBIKE: Capability("Xe máy", 45, 0.25, 0.8, 0.22, 0.35, 0.70, 0.60, 0.12, 1,
                                        height_m=1.9),
    VehicleType.FOOT: Capability("Đi bộ", 5, 0.45, 0.4, 0.45, 0.80, 0.95, 0.75, 0.05, 1, height_m=1.8),
    VehicleType.BOAT: Capability("Xuồng", 15, 99.0, 1.2, 0.30, 0.50, 0.50, 0.60, 0.30, 6, True, 0.35, height_m=1.5),
}


# Xuồng không tự đi trên cạn: một xe kéo chở nó tới điểm tập kết ở mép nước. Xe kéo đi được ở đâu thì lấy theo loại này.
TOW = VehicleType.PICKUP


class EdgeState(StrEnum):
    AVAILABLE = "AVAILABLE"
    CONDITIONAL = "CONDITIONAL"
    BLOCKED = "BLOCKED"


@dataclass(frozen=True)
class Hazard:
    """Tình trạng nguy cơ trên một cạnh đường."""

    flood_m: float = 0.0
    debris: float = 0.0
    obstruction: float = 0.0
    bridge_damage: float = 0.0
    tree: float = 0.0  # cây đổ
    collapse: float = 0.0  # công trình sập lấp đường
    fire: float = 0.0  # cháy, dưới 0.5 là khói và nhiệt lan tới
    electric: float = 0.0  # dây điện đứt, nguy hiểm nhất khi đường có nước

    def is_clear(self) -> bool:
        return not any(vars(self).values())

    def as_dict(self) -> dict[str, float]:
        return {
            "flood_m": round(self.flood_m, 2),
            "debris": round(self.debris, 2),
            "obstruction": round(self.obstruction, 2),
            "bridge_damage": round(self.bridge_damage, 2),
            "tree": round(self.tree, 2),
            "collapse": round(self.collapse, 2),
            "fire": round(self.fire, 2),
            "electric": round(self.electric, 2),
        }


NO_HAZARD = Hazard()


@dataclass(frozen=True)
class Event:
    """Một mốc biến động: tập cạnh nhận tình trạng mới."""

    t_sim: float  # phút
    label: str
    changes: dict[int, Hazard]
    source: str = "simulation"  # simulation | uav


@dataclass(frozen=True)
class Team:
    id: str
    vehicle: VehicleType
    depot_node: int
    time_budget_min: float
    fuel_budget: float
    load: int = 0  # số người đang có trên xe
    afloat: bool = False  # xuồng đã ở dưới nước; False là đang nằm trên xe kéo


@dataclass(frozen=True)
class VictimSite:
    id: str
    node: int
    people: int
    service_min: float
    source: str = "simulation"
    urgency: int = 0  # 0 chờ được, 1 cần sớm, 2 nguy kịch; chỉ dùng khi bật chế độ ưu tiên người nguy cấp
    deadline_min: float | None = None  # nên được đón trước phút này


@dataclass(frozen=True)
class Scenario:
    id: str
    graph_id: str
    scenario_seed: int
    intensity: str
    teams: tuple[Team, ...]
    sites: tuple[VictimSite, ...]
    events: tuple[Event, ...]  # events[0] là tình trạng ban đầu
    bases: tuple[int, ...] = ()  # các trạm nhận người; để trống thì là nơi các đội xuất phát

    @property
    def stations(self) -> tuple[int, ...]:
        return self.bases or tuple(dict.fromkeys(t.depot_node for t in self.teams))


@dataclass(frozen=True)
class Plan:
    """routes[k] là dãy chỉ số điểm nạn nhân (0..n-1) của đội k."""

    routes: tuple[tuple[int, ...], ...]
    objectives: tuple[float, float, float]  # (phút, rủi ro, số điểm bỏ lại hoặc tổn thất có trọng số)

    @property
    def served(self) -> int:
        return sum(len(r) for r in self.routes)


@dataclass
class EpochResult:
    """Kết quả tối ưu tại một mốc biến động."""

    archive: list[Plan]
    history: dict[str, list[float]] = field(default_factory=dict)
    info: dict = field(default_factory=dict)
    trace: list[dict] = field(default_factory=list)  # từng vòng lặp, chỉ có khi solver bật record
