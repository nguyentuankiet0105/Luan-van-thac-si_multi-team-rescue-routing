"""Đối chứng: gộp thời gian và rủi ro thành một chi phí, Dijkstra trên chi phí gộp rồi phân công tham lam."""
from __future__ import annotations

from research_core.domain.models import Plan
from research_core.objectives.instance import TaskInstance


def scalarized_plan(inst: TaskInstance, risk_weight: float) -> Plan:
    """`inst` phải được dựng từ oracle có cùng `risk_weight` (phút trên một đơn vị rủi ro)."""
    return inst.evaluate(inst.assign(lambda k, cur, s, dt, dr: dt - inst.service[s] + risk_weight * dr))
