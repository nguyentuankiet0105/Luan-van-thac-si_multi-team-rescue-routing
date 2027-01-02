import json

import numpy as np
import pytest

from research_core.domain.models import EdgeState, VehicleType
from research_core.experiments import stats
from research_core.experiments.artifact import build_artifact, save_artifact
from research_core.experiments.config import load_suites
from research_core.experiments.rolling import run_rolling
from research_core.experiments.runner import PRESETS, SuiteConfig, build_instances, run_scenario, run_suite
from research_core.roadgraph.passability import PassabilityLayer
from research_core.uav.detector import Detection, Frame, RoadView, road_view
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
    hubs = {s: x["node"] for s, x in enumerate(art["sites"]) if x["source"] == "handover"}
    assert all(s >= len(scenario.sites) for s in hubs)
    for ep in art["epochs"]:
        shore = [*art["stations"], *ep["landings"]]
        N = K + len(art["sites"])
        place = [g["node"] for g in ep["guides"]] + list(hubs.values())
        node = [t["node"] for t in ep["teams"]] + place + shore
        for p in (p for a in ep["algorithms"].values() for p in a["plans"]):
            total, left, brought = 0.0, list(ep["left"]), []
            for k, stops in enumerate(p["visits"]):  # nghiệm của đàn kiến, không kể việc đón tiếp ở điểm tập kết
                assert [j - K for i, j in enumerate(stops) if j < N and j not in stops[:i]] == p["routes"][k]
                prev = k
                for j in stops:
                    leg, cur = ep["legs"][f"{veh[k]}:{prev}:{j}"], node[prev]
                    cur = _walk(graph, leg["p"], cur)
                    assert cur == node[j]
                    prev = j
            for k, stops in enumerate(p["stops"]):
                at, t, load, seats = ep["teams"][k], ep["teams"][k]["ready"], ep["teams"][k].get("load", 0), None
                cur, seats, afloat = at["node"], art["teams"][k]["seats"], at.get("afloat", False)
                for s in stops:
                    leg = s["leg"]
                    assert s["arrive"] == pytest.approx(t + leg["t"], abs=.02) and s["leave"] >= s["arrive"] - 1e-6
                    cur = _walk(graph, leg["p"], cur)
                    assert cur == s["node"]
                    if veh[k] == "boat" and leg["p"]:  # xuồng chỉ tự chạy khi đang ở dưới nước
                        assert bool(leg.get("tow")) is not afloat
                    for c in leg["p"]:
                        info = ep["edges"].get(abs(c) - 1)
                        mover = "pickup" if leg.get("tow") else veh[k]
                        assert info["s"][mover] != "BLOCKED" if info else mover != "boat"
                    if "launch" in s:
                        afloat = s["launch"] == "down"
                    elif "site" in s:
                        assert s["took"] > 0
                        if s["site"] in hubs:
                            brought.append((s.get("begin", s["arrive"]), -s["took"], s["site"]))
                        else:
                            left[s["site"]] -= s["took"]
                    elif "handover" in s:
                        assert veh[k] == "boat" and hubs[s["handover"]] == s["node"] in ep["landings"]
                        brought.append((s["leave"], -s["took"], s["handover"]))
                    else:
                        assert s["node"] in art["stations"] and veh[k] != "boat"
                    load += s["took"]
                    assert load == s["load"] and 0 <= load <= seats
                    t = s["leave"]
                if stops:
                    total += t - at["ready"]
                if p["routes"][k]:
                    assert load == 0 and not any(left[s] for s in p["routes"][k] if s not in hubs)
            for h in hubs:  # không đón ai ở điểm tập kết trước khi họ tới nơi, và không ai biến mất
                here = ep["left"][h]
                for _, n, s in sorted(brought, key=lambda x: (x[0], -x[1])):
                    here += n if s == h else 0
                    assert here >= 0
                assert here == p.get("stranded", {}).get(h, 0) or h not in {s for r in p["routes"] for s in r}


def _walk(graph, codes, cur):
    """Các cạnh phải nối tiếp nhau; trả về nút cuối."""
    for c in codes:
        e = graph.edges[abs(c) - 1]
        a, b = (e.u, e.v) if c > 0 else (e.v, e.u)
        assert a == cur
        cur = b
    return cur


def test_teams_continue_from_where_they_are(graph, scenario, spec):
    """Sau sự cố không đội nào nhảy về căn cứ, không điểm nào được cứu hai lần, tài nguyên không tăng lại."""
    steps = list(run_rolling(SuiteConfig("t", spec, iterations=5), scenario, graph, ("mmas_warm", "mmas_plain")))
    assert len(steps) > 1
    for a, b in zip(steps, steps[1:]):
        assert a.done.items() <= b.done.items()
        n = len(scenario.sites)
        assert all(x >= y >= 0 for x, y in zip(a.left[:n], b.left))
        assert {s for s, x in enumerate(b.left[:n]) if not x} == set(b.done)
        for x, y, seats in zip(a.teams, b.teams, a.inst.seats):
            assert 0 <= y.load <= seats
            assert y.time_left <= x.time_left and y.fuel_left <= x.fuel_left + 1e-9
            if y.move:
                edge = graph.edges[abs(y.move[0]) - 1]
                assert y.node == (edge.v if y.move[0] > 0 else edge.u) and 0 <= y.move[1] <= 1
            elif y.serving is not None:
                assert y.node == a.nodes[y.serving] and y.boarding <= y.load
            elif y.dropping:
                assert y.node in scenario.stations and not y.load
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
    """Nửa mặt đường bị chặn; thay YOLO để kiểm tra phần sau nhận diện."""

    def __init__(self, seen=.2, blocked=.5):
        self.road = RoadView(seen, blocked)

    def detect(self, image):
        ring = ((480, 480), (520, 480), (500, 520))
        return Frame(1000, 1000, [Detection("road_blocked", .9, (480, 480, 520, 520), (ring,))], self.road)


@pytest.mark.parametrize("t_sim", [0, 30, 500])
def test_uav_to_edges(tmp_path, graph, scenario, t_sim):
    pose = simulate_poses(graph, scenario, 1, 0)
    obs = observe(graph, [tmp_path / "a.jpg"], pose, FakeDetector(), t_sim=t_sim)
    (eid, level), = obs["debris"].items()
    eid = int(eid)
    assert distance_to_edge_m(graph, eid, (pose[0].lat, pose[0].lon)) < 1 and level == .5
    sc = merge_observations(scenario, graph, json.loads(json.dumps(obs)))
    times = [e.t_sim for e in sc.events]
    assert times == sorted(set(times)) and t_sim in times  # không có hai mốc trùng thời điểm
    layer = PassabilityLayer(graph, [VehicleType.HEAVY])
    for e in sc.events:  # hệ chuyên gia kết luận, và kết luận còn hiệu lực ở các mốc sau
        layer.apply(e.changes)
        if e.t_sim >= t_sim:
            assert layer.hazard[eid].debris >= level
            assert layer.state[VehicleType.HEAVY][eid] is EdgeState.BLOCKED
    build_instances(graph, sc)


def test_uav_says_nothing_without_road(tmp_path, graph, scenario):
    obs = observe(graph, [tmp_path / "a.jpg"], simulate_poses(graph, scenario, 1, 0), FakeDetector(.01, 1), 0)
    assert obs["debris"] == {} and obs["images"][0]["blocked"] is None


def test_road_view_overlap():
    m = np.zeros((3, 10, 10), bool)
    m[0, :4], m[1, 2:6], m[2, 8:] = True, True, True  # đường thông, đường bị chặn (chắc hơn), xe
    v = road_view(["road_clear", "road_blocked", "vehicle"], [.5, .8, .9], m)
    assert (v.seen, v.blocked) == pytest.approx((.6, 4 / 6))
    assert not road_view([], [], m[:0]).usable


def test_uav_wrong_graph(graph, scenario):
    with pytest.raises(ValueError):
        merge_observations(scenario, graph, {"graph": "khac", "t_sim": 0, "debris": {}})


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


@pytest.mark.parametrize("angle", [0, 30, 45, 90])
def test_road_width_from_mask(angle):
    from math import cos, radians, sin

    from research_core.uav.width import road_width_px

    y, x = np.mgrid[:480, :640]
    off = (x - 320) * sin(radians(angle)) - (y - 240) * cos(radians(angle))
    road = abs(off) <= 20  # rộng 41 điểm ảnh
    road |= (abs(x - 320) <= 5) & (y < 240) & (angle == 0)  # lối vào nhà, hẹp hơn đường
    road[200:204, 300:303] = False  # lỗ thủng nhỏ trong mặt nạ
    assert road_width_px(road) == pytest.approx(41, abs=2)
    assert road_width_px(np.zeros((50, 50), bool)) is None
