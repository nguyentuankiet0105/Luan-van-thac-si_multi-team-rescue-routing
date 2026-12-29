import json

import pytest

from research_core.domain.models import EdgeState, VehicleType
from research_core.experiments import stats
from research_core.experiments.artifact import build_artifact, save_artifact
from research_core.experiments.config import load_suites
from research_core.experiments.rolling import priority, run_rolling
from research_core.experiments.runner import PRESETS, SuiteConfig, build_instances, run_scenario, run_suite
from research_core.roadgraph.passability import PassabilityLayer
from research_core.uav.detector import Detection
from research_core.uav.georef import CameraPose, ground_width_m, pixel_to_latlon
from research_core.uav.pipeline import distance_to_edge_m, merge_observations, observe, simulate_poses


def _strip(rows):
    for r in rows:
        r.pop("oracle_ms")
        for e in r["epochs"]:
            e.pop("ms")
    return rows


def test_suite_reproducible_and_parallel_safe(spec):
    cfg = SuiteConfig("t", spec, scenarios=2, iterations=5)
    a = _strip(run_suite(cfg, 1))
    assert a == _strip(run_suite(cfg, 2))
    assert {r["algorithm"] for r in a} == set(PRESETS)
    assert all(not e["violations"] for r in a for e in r["epochs"])


def test_algo_seed_does_not_change_scenario(spec):
    runs = [run_scenario(SuiteConfig("t", spec, iterations=2, presets=("scalarized", "mmas_plain"), algo_seed=s), 0)
            for s in (1, 2)]
    assert runs[0][0]["epochs"][0]["hv"] == runs[1][0]["epochs"][0]["hv"]
    assert runs[0][1]["epochs"][0]["hv"] != runs[1][1]["epochs"][0]["hv"]


def test_recovery_and_wilcoxon():
    def row(algo, sc, h):
        return {"suite": "s", "scenario": sc, "algorithm": algo, "iterations": 3,
                "epochs": [{"hv": 1.0, "hv_history": [1.0] * 4}, {"hv": h[-1], "hv_history": h}]}

    rows = []
    for i in range(10):
        rows += [row("a", f"s{i}", [0, .5, .96 + i / 1000, 1.0]), row("b", f"s{i}", [.96, .97, .98, .98]),
                 row("c", f"s{i}", [0, 0, 0, .5])]
    stats.add_recovery(rows)
    got = {r["algorithm"]: r["epochs"][1] for r in rows}
    assert [got[a]["recovery95"] for a in "abc"] == [2, 0, 4]
    assert not got["c"]["reached95"]
    c = stats.compare(rows, "a", "b", "recovery95", True)
    assert (c["wins"], c["losses"]) == (10, 0) and c["p"] < .01


def test_config_loads():
    suites = {s.name: s for s in load_suites("thesis.yaml")}
    assert suites["main"].scenarios >= 30 and suites["main"].scenario.graph_id == "danang-medium"
    assert suites["beta-3.0"].mmas["beta"] == 3.0


def test_artifact_is_self_contained(tmp_path, graph, scenario, spec):
    cfg = SuiteConfig("t", spec, iterations=5)
    art = build_artifact("run-1", "Thử", cfg, scenario, graph, ("mmas_warm", "mmas_plain"))
    save_artifact(art, tmp_path)
    save_artifact(art, tmp_path)
    assert len(json.loads((tmp_path / "index.json").read_text())) == 1
    veh = [t["vehicle"] for t in art["teams"]]
    K = len(veh)
    for ep in art["epochs"]:
        node = [t["node"] for t in ep["teams"]] + [s["node"] for s in art["sites"]]
        for p in (p for a in ep["algorithms"].values() for p in a["plans"]):
            total = 0.0
            for k, route in enumerate(p["routes"]):
                prev = k
                for j in (K + s for s in route):
                    leg = ep["legs"][f"{veh[k]}:{prev}:{j}"]
                    total += leg["t"] + art["sites"][j - K]["service"]
                    cur = node[prev]
                    for c in leg["p"]:  # các cạnh phải nối tiếp nhau và khả thông
                        e = graph.edges[abs(c) - 1]
                        a, b = (e.u, e.v) if c > 0 else (e.v, e.u)
                        assert a == cur
                        cur = b
                        info = ep["edges"].get(abs(c) - 1)
                        assert not info or info["s"][veh[k]] != "BLOCKED"
                    assert cur == node[j]
                    prev = j
            assert total == pytest.approx(p["obj"][0], abs=.3)


def test_teams_bring_people_home(graph, scenario, spec):
    """Chặng về nối từ điểm cuối tới một căn cứ, không qua đường bị chặn, và chỉ có ở mốc cuối."""
    art = build_artifact("r", "Thử", SuiteConfig("t", spec, iterations=5), scenario, graph, ("mmas_warm",))
    *before, last = art["epochs"]
    assert all("home" not in e for e in before) and len(last["home"]) == len(art["teams"])
    routes = last["algorithms"]["mmas_warm"]["plans"][0]["routes"]
    for team, state, route, home in zip(art["teams"], last["teams"], routes, last["home"]):
        if home is None:
            continue
        cur = art["sites"][route[-1]]["node"] if route else state["node"]
        for c in home["p"]:
            e = graph.edges[abs(c) - 1]
            a, cur_next = (e.u, e.v) if c > 0 else (e.v, e.u)
            assert a == cur
            cur = cur_next
            info = last["edges"].get(abs(c) - 1)
            assert not info or info["s"][team["vehicle"]] != "BLOCKED"
        assert cur in {t["node"] for t in art["teams"]}


def test_teams_continue_from_where_they_are(graph, scenario, spec):
    """Sau sự cố không đội nào nhảy về căn cứ, không điểm nào được cứu hai lần, tài nguyên không tăng lại."""
    steps = list(run_rolling(SuiteConfig("t", spec, iterations=5), scenario, graph, ("mmas_warm", "mmas_plain")))
    assert len(steps) > 1
    for a, b in zip(steps, steps[1:]):
        plan = min(a.results["mmas_warm"].archive, key=priority(a.inst))
        assert a.done.items() <= b.done.items() and len(b.done) > len(a.done)
        for k, (x, y) in enumerate(zip(a.teams, b.teams)):
            new = [s for s in plan.routes[k] if b.done.get(s) == k]
            assert new == list(plan.routes[k][: len(new)])  # đi đúng thứ tự
            assert y.time_left <= x.time_left and y.fuel_left <= x.fuel_left + 1e-9
            if y.move:
                edge = graph.edges[abs(y.move[0]) - 1]
                assert y.node == (edge.v if y.move[0] > 0 else edge.u) and 0 <= y.move[1] <= 1
            elif new:
                assert y.node == scenario.sites[new[-1]].node
        for res in b.results.values():
            for p in res.archive:
                assert not b.inst.violations(p.routes)
                assert not {s for r in p.routes for s in r} & set(b.done)


def test_georeferencing():
    pose = CameraPose(16.8, 107.1, 60, 0)
    assert pixel_to_latlon(pose, 500, 400, 1000, 800) == pytest.approx((16.8, 107.1))
    lat, lon = pixel_to_latlon(pose, 500, 0, 1000, 800)
    assert (lat - 16.8) * 111320 == pytest.approx(ground_width_m(pose) * .4) and lon == pytest.approx(107.1)
    east = pixel_to_latlon(CameraPose(16.8, 107.1, 60, 90), 500, 0, 1000, 800)
    assert east[0] == pytest.approx(16.8) and east[1] > 107.1


class FakeDetector:
    """Ba ô tô ở giữa ảnh và một người; thay YOLO để kiểm tra phần sau nhận diện."""

    def detect(self, image):
        cars = [Detection("car", .9, (480 + d, 480, 520 + d, 520)) for d in (0, 1, 2)]
        return [*cars, Detection("person", .8, (490, 490, 510, 510))], (1000, 1000)


def test_uav_to_edges(tmp_path, graph, scenario):
    pose = simulate_poses(graph, scenario, 1, 0)
    obs = observe(graph, [tmp_path / "a.jpg"], pose, FakeDetector(), t_sim=30)
    (eid, level), = obs["obstruction"].items()
    eid = int(eid)
    assert distance_to_edge_m(graph, eid, (pose[0].lat, pose[0].lon)) < 1
    assert level == min(1.0, round(6 / graph.edges[eid].width_m, 2))
    sc = merge_observations(scenario, graph, json.loads(json.dumps(obs)))
    assert [e.t_sim for e in sc.events] == sorted(e.t_sim for e in sc.events)
    layer = PassabilityLayer(graph, [VehicleType.HEAVY])
    for e in sc.events:  # hệ chuyên gia kết luận, và kết luận còn hiệu lực ở các mốc sau
        layer.apply(e.changes)
    assert layer.hazard[eid].obstruction >= level > .55
    assert layer.state[VehicleType.HEAVY][eid] is EdgeState.BLOCKED
    build_instances(graph, sc)


def test_uav_wrong_graph(graph, scenario):
    with pytest.raises(ValueError):
        merge_observations(scenario, graph, {"graph": "khac", "t_sim": 0, "obstruction": {}, "persons": {}})


def test_incidents_keep_the_rest_of_the_scenario():
    from dataclasses import replace as swap

    from research_core.hazard.generator import ScenarioSpec, generate
    from research_core.roadgraph.graph import load_graph

    graph = load_graph("danang-hamnghi")
    spec = ScenarioSpec("danang-hamnghi", 12, n_events=2)
    plain, city = generate(graph, spec, 3), generate(graph, swap(spec, incidents=1), 3)
    assert (plain.teams, plain.sites) == (city.teams, city.sites)

    def seen(sc, kind):
        return any(getattr(h, kind) for ev in sc.events for h in ev.changes.values())

    for kind in ("tree", "collapse", "fire", "electric"):
        assert seen(city, kind) and not seen(plain, kind)
