"""Hệ chuyên gia: suy diễn tiến trên luật YAML, có vết giải thích."""
from __future__ import annotations

import operator
from dataclasses import dataclass
from pathlib import Path

import yaml

from research_core.domain.models import Capability, EdgeState, Hazard

OPS = {">=": operator.ge, ">": operator.gt, "<=": operator.le, "<": operator.lt, "==": operator.eq,
       "!=": operator.ne}
RULES_FILE = Path(__file__).with_name("rules.yaml")


@dataclass(frozen=True)
class Verdict:
    state: EdgeState
    speed: float
    risk: float  # mức rủi ro trên 1 km
    trace: tuple[dict, ...]  # các luật đã kích hoạt, theo thứ tự


class ExpertSystem:
    """`risk_scale`, `speed_scale`, `threshold_scale` phục vụ phân tích độ nhạy (1.0 = giữ nguyên)."""

    def __init__(self, path: Path = RULES_FILE, risk_scale: float = 1.0, speed_scale: float = 1.0,
                 threshold_scale: float = 1.0):
        doc = yaml.safe_load(Path(path).read_text(encoding="utf-8"))
        self.rules: list[dict] = doc["rules"]
        self.base_risk: float = doc["base_risk"]
        self.order = [EdgeState(s) for s in doc["meta"]["state_order"]]
        self.min_speed: float = doc["meta"]["min_speed"]
        self.risk_scale, self.speed_scale, self.threshold_scale = risk_scale, speed_scale, threshold_scale
        ids = [r["id"] for r in self.rules]
        if len(set(ids)) != len(ids):
            raise ValueError("Trùng mã luật")
        for r in self.rules:
            for _, op, _ in r["when"]:
                if op not in OPS:
                    raise ValueError(f"{r['id']}: phép so không hợp lệ {op!r}")
        self._cache: dict = {}

    def evaluate(self, hazard: Hazard, cap: Capability, width_m: float, slope: float,
                 clearance_m: float | None = None) -> Verdict:
        key = (hazard, cap, width_m, slope, clearance_m)
        if key not in self._cache:
            self._cache[key] = self._infer(hazard, cap, width_m, slope, clearance_m)
        return self._cache[key]

    def _infer(self, hazard: Hazard, cap: Capability, width_m: float, slope: float,
               clearance_m: float | None) -> Verdict:
        ts = self.threshold_scale
        facts: dict = {
            "flood_m": hazard.flood_m, "debris": hazard.debris, "obstruction": hazard.obstruction,
            "bridge_damage": hazard.bridge_damage, "tree": hazard.tree, "collapse": hazard.collapse,
            "fire": hazard.fire, "electric": hazard.electric, "width_m": width_m, "slope": slope,
            "depth_ratio": hazard.flood_m / (cap.max_wade_m * ts), "floats": cap.floats, "draft_m": cap.draft_m,
            "min_width_m": cap.min_width_m, "max_slope": cap.max_slope,
            "debris_tolerance": cap.debris_tolerance * ts,
            "obstruction_tolerance": cap.obstruction_tolerance * ts,
            "bridge_tolerance": cap.bridge_tolerance * ts,
        }
        if clearance_m is not None:  # chưa khảo sát thì không có dữ kiện này, các luật về chiều cao không kích hoạt
            facts |= {"clearance_m": clearance_m, "height_m": cap.height_m, "headroom_m": clearance_m - cap.height_m}
        fired: list[dict] = []
        done: set[str] = set()
        state, speed, keep = self.order[0], 1.0, 1.0 - self.base_risk
        progress = True
        while progress:  # lặp tới điểm bất động
            progress = False
            for rule in self.rules:
                if rule["id"] in done or not self._match(rule["when"], facts):
                    continue
                done.add(rule["id"])
                progress = True
                facts.update(rule.get("assert", {}))
                c = rule.get("conclude", {})
                if "state" in c:
                    state = max(state, EdgeState(c["state"]), key=self.order.index)
                if "speed" in c:
                    speed *= min(1.0, c["speed"] * self.speed_scale)
                if "risk" in c:
                    keep *= 1 - min(0.95, c["risk"] * self.risk_scale)
                fired.append({"rule": rule["id"], "name": rule["name"],
                              "because": [self._explain(w, facts) for w in rule["when"]]})
        return Verdict(state, max(speed, self.min_speed), 1 - keep, tuple(fired))

    @staticmethod
    def _match(conds: list, facts: dict) -> bool:
        for name, op, value in conds:
            if name not in facts:
                return False
            rhs = facts[value] if isinstance(value, str) and value in facts else value
            if not OPS[op](facts[name], rhs):
                return False
        return True

    @staticmethod
    def _explain(cond: list, facts: dict) -> str:
        name, op, value = cond

        def fmt(x):
            return f"{x:.2f}" if isinstance(x, float) else str(x)

        if isinstance(value, str) and value in facts:
            return f"{name}={fmt(facts[name])} {op} {value}={fmt(facts[value])}"
        return f"{name}={fmt(facts[name])} {op} {fmt(value)}"
