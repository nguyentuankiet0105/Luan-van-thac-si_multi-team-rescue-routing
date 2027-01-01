import pytest

from research_core.domain.models import NO_HAZARD, VEHICLES, EdgeState, Hazard, VehicleType
from research_core.expert.engine import ExpertSystem

V = VehicleType
OK, COND, BLOCK = EdgeState.AVAILABLE, EdgeState.CONDITIONAL, EdgeState.BLOCKED
ES = ExpertSystem()


def ev(h, v, width=6.0, slope=0.0):
    return ES.evaluate(h, VEHICLES[v], width, slope)


@pytest.mark.parametrize("hazard,vehicle,state", [
    (NO_HAZARD, V.PICKUP, OK),
    (Hazard(flood_m=.4), V.MOTORBIKE, BLOCK),
    (Hazard(flood_m=.4), V.PICKUP, COND),
    (Hazard(flood_m=.4), V.HEAVY, OK),
    (Hazard(flood_m=1.5), V.HEAVY, BLOCK),
    (Hazard(flood_m=1.5), V.BOAT, OK),
    (NO_HAZARD, V.BOAT, BLOCK),  # phải khiêng xuồng
    (Hazard(debris=.6), V.PICKUP, BLOCK),
    (Hazard(debris=.6), V.FOOT, COND),
    (Hazard(bridge_damage=.3), V.HEAVY, BLOCK),
    (Hazard(bridge_damage=.3), V.MOTORBIKE, COND),
    (Hazard(obstruction=.6), V.PICKUP, BLOCK),
    (Hazard(obstruction=.6), V.MOTORBIKE, COND),
    (Hazard(tree=.6), V.PICKUP, BLOCK),
    (Hazard(tree=.6), V.MOTORBIKE, COND),
    (Hazard(collapse=.6), V.HEAVY, BLOCK),
    (Hazard(fire=.3), V.PICKUP, COND),
    (Hazard(fire=.8), V.BOAT, BLOCK),
    (Hazard(electric=.8), V.PICKUP, COND),
    (Hazard(electric=.8, flood_m=.4), V.HEAVY, BLOCK),  # ngập và có điện thì mọi xe phải tránh
    (Hazard(electric=.8, flood_m=.4), V.BOAT, BLOCK),
])
def test_capability_table(hazard, vehicle, state):
    assert ev(hazard, vehicle).state is state


def test_narrow_and_steep():
    assert ev(NO_HAZARD, V.HEAVY, width=2.6).state is BLOCK
    assert ev(NO_HAZARD, V.MOTORBIKE, width=2.6).state is OK
    assert ev(NO_HAZARD, V.HEAVY, slope=.2).state is BLOCK


def test_forward_chaining_and_trace():
    d = ev(Hazard(flood_m=1.0), V.PICKUP)
    assert [t["rule"] for t in d.trace] == ["R01", "R05"]
    assert "depth_ratio=1.82" in d.trace[0]["because"][1]


def test_multiple_hazards_combine():
    a, b = ev(Hazard(flood_m=.4), V.PICKUP), ev(Hazard(flood_m=.4, debris=.2), V.PICKUP)
    assert b.risk > a.risk and b.speed < a.speed


def test_sensitivity_scaling():
    h, cap = Hazard(flood_m=.4), VEHICLES[V.PICKUP]
    assert ExpertSystem(risk_scale=1.3).evaluate(h, cap, 6, 0).risk > ES.evaluate(h, cap, 6, 0).risk
    assert ExpertSystem(threshold_scale=.7).evaluate(h, cap, 6, 0).state is BLOCK


def test_bad_rules_rejected(tmp_path):
    p = tmp_path / "r.yaml"
    p.write_text("meta: {state_order: [AVAILABLE], min_speed: 0.1}\nbase_risk: 0\n"
                 "rules: [{id: X, name: x, when: [[a, '~', 1]]}]")
    with pytest.raises(ValueError):
        ExpertSystem(p)
