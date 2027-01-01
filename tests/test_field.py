"""Diễn tập thực địa: đội chỉ biết điều đã được báo, đếm người đúng, và chế độ mới không đụng bài toán gốc."""
from dataclasses import replace

import pytest

from research_core.domain.models import VEHICLES
from research_core.experiments.artifact import build_artifact
from research_core.experiments.config import SuiteConfig
from research_core.experiments.field import DEADLINES, FieldOptions, rehearse, supplies, with_urgency
from research_core.experiments.replay import rehearse_run, scenario_of
from research_core.experiments.robust import candidates, choose, futures, tail
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.roadgraph.survey import narrow
from research_core.uav.coverage import plan_fleet
from research_core.uav.schedule import looks

MODES = {
    "biết hết": FieldOptions(), "không ai báo": FieldOptions(info="none"), "UAV": FieldOptions(info="uav", uavs=2),
    "chưa biết ngập": FieldOptions(info="none", prior="blank"),
    "camera": FieldOptions(info="uav", uavs=2, find="camera"),
    "điện thoại": FieldOptions(info="uav", uavs=2, find="phone"), "nguy cấp": FieldOptions(urgent=True),
    "đội giao sẵn": FieldOptions(routes=((0, 1), (2,), (3,), (4, 5))),
}


@pytest.fixture(scope="module")
def field_sc(graph):
    spec = ScenarioSpec(graph.id, 10, ("heavy", "pickup", "motorbike", "boat"), "medium", 2, 15, 60)
    return with_urgency(generate(graph, spec, 4))


@pytest.fixture(scope="module")
def artifact(graph, field_sc):
    plain = replace(field_sc, sites=tuple(replace(s, urgency=0, deadline_min=None) for s in field_sc.sites))
    cfg = SuiteConfig("t", ScenarioSpec(graph.id), iterations=5)
    return build_artifact("demo", "Demo", cfg, plain, graph, ("mmas_warm",))


@pytest.mark.parametrize("mode", MODES)
def test_rehearsal_keeps_count_of_people(graph, field_sc, mode):
    out = rehearse(graph, field_sc, replace(MODES[mode], iterations=15))
    m = out.metrics()
    people = sum(s.people for s in field_sc.sites)
    assert 0 <= m["home"] <= m["saved"] <= people == m["people"]
    for team, crew in zip(field_sc.teams, out.crews):
        load, end = 0, 0.0
        for x in crew.log:
            assert x.t0 >= end - 1e-6 and x.t1 >= x.t0  # không làm hai việc cùng lúc
            end = x.t1
            load += {"serve": x.count, "drop": -x.count}.get(x.kind, 0)
            assert 0 <= load <= VEHICLES[team.vehicle].seats
    for i, s in enumerate(field_sc.sites):
        assert sum(n for _, _, j, n in out.picked if j == i) <= s.people


def test_same_seed_same_rehearsal(graph, field_sc):
    opt = FieldOptions(info="uav", uavs=2, find="phone", iterations=10)
    a, b = (rehearse(graph, field_sc, opt) for _ in range(2))
    assert a.picked == b.picked and a.notes == b.notes


def test_nobody_reports_means_no_news_before_a_team_arrives(graph, field_sc):
    out = rehearse(graph, field_sc, FieldOptions(info="none", prior="blank", iterations=10))
    assert rehearse(graph, field_sc, FieldOptions(iterations=10)).metrics()["surprises"] == 0
    driven = {abs(x.code) - 1 for c in out.crews for x in c.log if x.kind == "go"}
    hit = {n["edge"] for n in out.notes if n["kind"] == "surprise"}
    assert not hit & driven or out.metrics()["surprises"] > 0


def test_more_uavs_shorten_the_first_sweep(graph):
    fleet = plan_fleet(graph, narrow(graph), 0)
    one, two = looks(graph, fleet, 1, 0), looks(graph, fleet, 2, 0)
    assert two[1] < one[1]
    assert {x.edge for x in one[0]} == {x.edge for x in two[0]} == set(range(len(graph.edges)))
    assert [x.t for x in one[0]] == sorted(x.t for x in one[0])


def test_urgent_axis_counts_missed_and_late(toy):
    inst = replace(toy, weight=(4, 1, 2), deadline=(5.0, 1000.0, 1000.0))
    assert inst.total == 14
    assert inst.gain(0, (0,)) == 4  # trễ hạn chỉ được một nửa
    assert inst.gain(0, (1,)) == 2
    assert inst.evaluate(((),)).objectives[2] == 14
    assert toy.total == toy.n and toy.gain(0, (0, 1)) == 2


def test_urgency_is_reproducible_and_leaves_scenario_alone(field_sc):
    again = with_urgency(field_sc)
    assert again.sites == field_sc.sites
    assert all(s.deadline_min == DEADLINES[s.urgency] for s in field_sc.sites)
    assert again.teams == field_sc.teams and again.events == field_sc.events


def test_supply_drops_only_to_people_still_waiting(graph, field_sc):
    out = rehearse(graph, field_sc, FieldOptions(iterations=10))
    drops = supplies(graph, out)
    assert len({d["site"] for d in drops}) == len(drops)
    assert all(d["t"] < d["until"] and d["leave"] < d["t"] < d["back"] for d in drops)


def test_robust_choice_is_never_worse_on_the_worlds_it_saw(graph, field_sc):
    plans, worlds = candidates(graph, field_sc, most=4, iterations=15, runs=1), futures(graph, field_sc, 4, seed=1)
    pick, table = choose(graph, field_sc, plans, worlds)
    assert 0 <= pick < len(plans) == len(table)
    assert table[pick]["tail"] >= table[0]["tail"]
    assert tail([1, 2, 3, 4, 5]) <= 3


def test_replay_artifact_is_consistent_and_default_has_no_urgency(graph, artifact):
    assert all("urgency" not in s for s in artifact["sites"])
    assert scenario_of(artifact).teams
    base = {"info": "full", "uavs": 2, "find": "known", "urgent": False, "supply": True,
            "robust": False, "extra": ["boat"]}
    got = rehearse_run(graph, artifact, base)
    run = got["run"]
    assert len(run["teams"]) == len(artifact["teams"]) + 1 == len(got["crews"])
    assert got["metrics"]["saved"] <= got["metrics"]["people"]


@pytest.mark.parametrize("mode", ["biết hết", "UAV", "không ai báo"])
def test_boat_floats_only_on_water_and_people_walk_only_when_roads_are_known(graph, field_sc, mode):
    out = rehearse(graph, field_sc, replace(MODES[mode], iterations=15))
    k = next(i for i, t in enumerate(field_sc.teams) if t.vehicle == "boat")
    afloat = False
    for m in out.crews[k].log:
        if m.kind == "launch":
            afloat = m.code > 0
        elif m.kind == "go":
            hazard = {}
            for ev in field_sc.events:
                if ev.t_sim <= m.t0 + 1e-6:
                    hazard |= ev.changes
            wet = hazard.get(abs(m.code) - 1)
            assert m.tow is not afloat
            if afloat:
                assert wet and wet.flood_m >= VEHICLES["boat"].draft_m
        elif m.kind == "drop":  # xuồng không bao giờ tự về trạm
            assert m.site >= len(field_sc.sites) and m.node not in field_sc.stations
    for _, guides, _ in out.guides:
        assert mode == "biết hết" or not any(g.path for g in guides)
