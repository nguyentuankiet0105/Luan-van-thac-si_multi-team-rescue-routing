"""Khảo sát lối đi và chia đường bay cho nhiều UAV."""
import math

import pytest

from research_core.domain.models import NO_HAZARD, VEHICLES, EdgeState, VehicleType
from research_core.expert.engine import ExpertSystem
from research_core.roadgraph.graph import RoadEdge, RoadGraph, load_graph
from research_core.roadgraph.survey import access, narrow, survey
from research_core.uav.coverage import MAX_UAVS, plan_fleet

shapely = pytest.importorskip("shapely", reason="cần extra [data]")
LAT, LON = 16.06, 108.21
KX, KY = math.cos(math.radians(LAT)) * 111320, 110650


def at(x, y):
    return LAT + y / KY, LON + x / KX


def lane(cls="service"):
    a, b = at(0, 0), at(60, 0)
    e = RoadEdge(0, 1, 60, cls, 3.5, 20, 5, 0.0, False, "Kiệt thử", (a, b))
    return RoadGraph("thu", [(*a, 5), (*b, 5)], [e])


def house(x1, y1, x2, y2):
    return shapely.Polygon([at(x, y)[::-1] for x, y in ((x1, y1), (x2, y1), (x2, y2), (x1, y2))])


def test_width_comes_from_the_gap_between_houses():
    g = survey(lane(), [house(0, 1.5, 60, 10), house(0, -12, 60, -1.7)])
    e = g.edges[0]
    assert e.wall_m == pytest.approx(3.2, abs=0.1) and e.width_source == "map"
    assert e.width_m == pytest.approx(e.wall_m - 0.6, abs=0.05)
    assert e.clearance_source == "assumed"
    assert narrow(g) == [0]


def test_no_measurement_without_houses_on_both_sides():
    e = survey(lane(), [house(0, 1.5, 60, 10)]).edges[0]
    assert e.wall_m is None and e.width_source == "class" and e.width_m == 3.5


def test_survey_is_reproducible_and_survives_saving(tmp_path):
    homes = [house(0, 1.5, 60, 10), house(0, -12, 60, -1.7)]
    g = survey(lane(), homes)
    assert g.edges == survey(lane(), homes).edges
    g.save(tmp_path)
    saved = load_graph("thu", tmp_path).edges[0]
    assert (saved.wall_m, saved.clearance_m, saved.width_source) == \
        (g.edges[0].wall_m, g.edges[0].clearance_m, g.edges[0].width_source)


def test_headroom_rules():
    es, heavy = ExpertSystem(), VEHICLES[VehicleType.HEAVY]
    assert es.evaluate(NO_HAZARD, heavy, 6, 0).state is EdgeState.AVAILABLE  # chưa khảo sát: không xét chiều cao
    assert es.evaluate(NO_HAZARD, heavy, 6, 0, 3.0).state is EdgeState.BLOCKED
    assert es.evaluate(NO_HAZARD, heavy, 6, 0, 3.3).state is EdgeState.CONDITIONAL
    assert es.evaluate(NO_HAZARD, heavy, 6, 0, 5.0).state is EdgeState.AVAILABLE


def test_thesis_graphs_stay_unsurveyed():
    for gid in ("danang-small", "danang-medium", "danang-large"):
        assert not access(load_graph(gid))


def test_every_fleet_covers_every_alley_once():
    g = load_graph("danang-hamnghi")
    todo = narrow(g)
    plan = plan_fleet(g, todo, 0)
    assert len(plan["fleets"]) == MAX_UAVS
    for k, fleet in enumerate(plan["fleets"], 1):
        assert len(fleet["uavs"]) == k
        assert sorted(abs(c) - 1 for u in fleet["uavs"] for c in u["alleys"]) == todo
    minutes = [f["minutes"] for f in plan["fleets"]]
    assert minutes == sorted(minutes, reverse=True) and minutes[3] < minutes[0] / 3
