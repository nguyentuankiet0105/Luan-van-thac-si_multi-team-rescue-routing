import itertools

import numpy as np
import pytest

from research_core.baselines.exact import exact_front
from research_core.baselines.nsga2 import NSGA2Solver
from research_core.domain.models import Plan
from research_core.mmas.impact import gamma_matrix
from research_core.mmas.pheromone import PheromoneStore, bounds
from research_core.mmas.solver import MMASConfig, MMASSolver, repair
from research_core.objectives.instance import TaskInstance
from research_core.objectives.pareto import ParetoArchive, dominates, hypervolume

RESTARTS = ["impact", "full", "none", "binary", "eta", "scratch"]


@pytest.mark.parametrize("restart", RESTARTS)
def test_mmas_feasible_nondominated_and_reproducible(instances, restart):
    def run():
        s = MMASSolver(MMASConfig(restart=restart), np.random.default_rng(4))
        return [s.solve(i, 12) for i in instances]

    for r, q, inst in zip(run(), run(), instances):
        assert [p.objectives for p in r.archive] == [p.objectives for p in q.archive]
        for p in r.archive:
            assert inst.violations(p.routes) == []
            assert inst.evaluate(p.routes).objectives == pytest.approx(p.objectives, rel=1e-12)
        for x, y in itertools.permutations(r.archive, 2):
            assert not dominates(x.objectives, y.objectives)
        assert len(r.history["hv"]) == 13


def test_first_epoch_identical_across_restarts(instances):
    """Trước sự cố đầu tiên mọi biến thể phải giống hệt nhau, để so sánh ghép cặp có nghĩa."""
    out = {tuple(MMASSolver(MMASConfig(restart=r), np.random.default_rng(4)).solve(instances[0], 8).history["hv"])
           for r in RESTARTS}
    assert len(out) == 1


@pytest.mark.parametrize("order", ["affine_first", "blend_first"])
def test_warm_start_keeps_bounds(rng, order):
    for _ in range(200):
        s = PheromoneStore(8, *bounds(rng.uniform(.05, 1), .1, 20))
        for _ in range(20):
            s.evaporate_and_deposit(.1, [tuple(rng.integers(8, size=2)) for _ in range(5)], rng.uniform(1, 20))
        lo, hi = bounds(rng.uniform(.05, 1), .1, 20)
        s.warm_start(rng.random((8, 8)), lo, hi, order)
        assert s.tau.min() >= lo - 1e-9 and s.tau.max() <= hi + 1e-9


def test_affine_preserves_order_when_gamma_zero(rng):
    s = PheromoneStore(6, .1, 5.0)
    for _ in range(30):
        s.evaporate_and_deposit(.1, [tuple(rng.integers(6, size=2))], 2.0)
    before = s.tau.copy().ravel()
    s.warm_start(np.zeros((6, 6)), .5, 20.0)
    i, j = np.triu_indices(36, 1)
    after = s.tau.ravel()
    strict = np.abs(before[i] - before[j]) > 1e-9
    assert ((before[i] < before[j]) == (after[i] < after[j]))[strict].all()
    s.warm_start(np.ones((6, 6)), .5, 20.0)
    assert (s.tau == 20.0).all()


def test_pheromone_is_protected():
    s = PheromoneStore(3, .1, 1.0)
    with pytest.raises(ValueError):
        s.tau[0, 0] = 5
    s._tau[0, 0] = 99
    with pytest.raises(AssertionError):
        s.check()


def test_gamma(instances):
    a, b = instances[0], instances[-1]
    assert gamma_matrix("impact", a, a).max() == 0
    g = gamma_matrix("impact", a, b)
    assert 0 <= g.min() and 0 < g.max() <= 1
    assert ((g > 1e-6) == (gamma_matrix("binary", a, b) > 0)).all()


def _block(inst: TaskInstance, pairs) -> TaskInstance:
    t = [r[:] for r in inst.time["pickup"]]
    for i, j in pairs:
        t[i][j] = float("inf")
    return TaskInstance(inst.vehicles, {"pickup": t}, inst.risk, inst.fuel, inst.service, inst.time_budget,
                        inst.fuel_budget)


def test_repair_branches(toy):
    s = MMASSolver(MMASConfig(ants=6), np.random.default_rng(0))
    s.solve(toy, 10)
    assert s.best.routes == ((0, 1, 2),)
    assert s._repair_best(toy, [])[0] == "recompute_f"
    branch, plan = s._repair_best(_block(toy, [(2, 3)]), [])
    assert branch == "repair_in_place" and plan.routes == ((0, 1),) and plan.objectives[2] == 1
    dead = _block(toy, [(0, 1)])
    alt = repair(Plan(((1,),), (0, 0, 0)), dead)
    assert s._repair_best(dead, [alt]) == ("repair_from_archive", alt)
    assert s._repair_best(dead, [])[0] == "greedy_rebuild"


def test_exact_matches_brute_force(rng):
    n = 5
    for _ in range(8):
        t, r = rng.uniform(1, 20, (n + 1, n + 1)).tolist(), rng.uniform(0, 1, (n + 1, n + 1)).tolist()
        f = rng.uniform(1, 5, (n + 1, n + 1)).tolist()
        inst = TaskInstance(("foot",), {"foot": t}, {"foot": r}, {"foot": f}, [2.0] * n, [40.0], [11.0])
        brute = ParetoArchive(10**9)
        for m in range(n + 1):
            for route in itertools.permutations(range(n), m):
                if not inst.violations((route,)):
                    brute.add(inst.evaluate((route,)))
        got = sorted(p.objectives for p in exact_front(inst))
        assert np.allclose(got, sorted(p.objectives for p in brute.plans))


def _with_station(rng, n, seats, load=0, risk_mode="sum") -> TaskInstance:
    """Bài toán ngẫu nhiên một đội, một trạm, ma trận đối xứng."""
    pts = rng.uniform(0, 10, (n + 2, 2))  # đội, n điểm, trạm
    t = np.linalg.norm(pts[:, None] - pts[None], axis=2)
    r = np.triu(rng.uniform(0, 1, t.shape), 1)
    m = [t, r + r.T, t * .3]
    to = [x[-1, :-1] for x in m]
    join = [np.maximum if risk_mode == "max" and i == 1 else np.add for i in range(3)]
    return TaskInstance(
        ("pickup",), *({"pickup": x[:-1, :-1].tolist()} for x in m), [2.0] * n, [70.0], [22.0], risk_mode,
        people=tuple(int(x) for x in rng.integers(1, 9, n)), seats=(seats,), load=(load,),
        base={"pickup": [0] * (n + 1)}, home={"pickup": tuple(x.tolist() for x in to)},
        via={"pickup": tuple(f(x[:, None], x[None, :]).tolist() for f, x in zip(join, to))})


def _drive(inst, route) -> tuple[float, float, float]:
    """Chạy lại tuyến từng chặng một theo `visits`, độc lập với cách tính gộp trong `route_metrics`."""
    N, cur, load, left = inst.K + inst.n, 0, inst.load[0], list(inst.people)
    t = f = 0.0
    risks = [0.0]
    for j in inst.visits(0, route):
        a, b = (cur, j) if cur < N else (j, cur)  # trạm chỉ có trong bảng `home`
        cost = [inst.home["pickup"][m][a] if b >= N else (inst.time, inst.risk, inst.fuel)[m]["pickup"][a][b]
                for m in range(3)]
        t, f, cur = t + cost[0], f + cost[2], j
        risks.append(cost[1])
        if j >= N:
            load = 0
            continue
        s = j - inst.K
        t += inst.service[s] if left[s] == inst.people[s] else 0
        take = min(left[s], inst.seats[0] - load)
        assert take > 0
        load, left[s] = load + take, left[s] - take
    assert load == 0 and not any(left[s] for s in route)
    return t, max(risks) if inst.risk_mode == "max" else sum(risks), f


@pytest.mark.parametrize("risk_mode", ["sum", "max"])
@pytest.mark.parametrize("seats", [1, 6, 16])
def test_capacity_and_return_trips(rng, seats, risk_mode):
    """Chi phí gộp phải khớp khi đi từng chặng; thuật toán chính xác khớp vét cạn; mọi bộ giải đều hợp lệ."""
    for _ in range(4):
        inst = _with_station(rng, 4, seats, load=int(rng.integers(0, seats + 1)), risk_mode=risk_mode)
        brute = ParetoArchive(10**9)
        for m in range(5):
            for route in itertools.permutations(range(4), m):
                assert inst.route_metrics(0, route) == pytest.approx(_drive(inst, route))
                if not inst.violations((route,)):
                    brute.add(inst.evaluate((route,)))
        got = sorted(p.objectives for p in exact_front(inst))
        assert np.allclose(got, sorted(p.objectives for p in brute.plans))
        for solver in (MMASSolver(MMASConfig(), np.random.default_rng(1)), NSGA2Solver(np.random.default_rng(1))):
            res = solver.solve(inst, 25)
            assert not any(inst.violations(p.routes) for p in res.archive)
            assert all(inst.evaluate(p.routes).objectives == pytest.approx(p.objectives) for p in res.archive)
            assert hypervolume(res.archive, inst) >= .85 * hypervolume(exact_front(inst), inst)


def test_mmas_reaches_exact_on_toy(toy):
    res = MMASSolver(MMASConfig(), np.random.default_rng(1)).solve(toy, 30)
    assert hypervolume(res.archive, toy) == pytest.approx(hypervolume(exact_front(toy), toy))


def test_nsga2_feasible(instances):
    s = NSGA2Solver(np.random.default_rng(2))
    for inst in instances:
        r = s.solve(inst, 8)
        assert r.archive and not any(inst.violations(p.routes) for p in r.archive)


def test_hypervolume_against_monte_carlo(instances, rng):
    inst = instances[0]
    r = MMASSolver(MMASConfig(), np.random.default_rng(1)).solve(inst, 10)
    ts, rs = inst.scales
    pts = np.array([(p.objectives[0] / ts, p.objectives[1] / rs, p.objectives[2] / (inst.n + 1)) for p in r.archive])
    x = rng.random((60000, 3))
    est = (x[:, None, :] >= pts[None]).all(axis=2).any(axis=1).mean()
    assert hypervolume(r.archive, inst) == pytest.approx(est, abs=.01)


def test_empty_plan_does_not_win(instances):
    """Trục 'số điểm bỏ lại' ngăn nghiệm không đi đâu trội mọi nghiệm khác."""
    inst = instances[0]
    empty = inst.evaluate(tuple(() for _ in range(inst.K)))
    assert not dominates(empty.objectives, inst.greedy.objectives)
    assert inst.scalar(empty) > inst.scalar(inst.greedy)


def test_recording_does_not_change_results():
    """Ghi vết để chiếu lại trên web không được làm đổi kết quả của thuật toán."""
    from research_core.experiments.runner import SuiteConfig, build_instances, get_graph, run_algorithm
    from research_core.hazard.generator import ScenarioSpec, generate

    spec = ScenarioSpec("danang-small", 8, n_events=2)
    graph = get_graph("danang-small")
    sc = generate(graph, spec, 0)
    cfg = SuiteConfig("t", spec, iterations=6)
    instances, _, _ = build_instances(graph, sc)
    plain, recorded = (run_algorithm("mmas_warm", cfg, sc, graph, instances, record=r) for r in (False, True))
    for a, b in zip(plain, recorded):
        assert [p.routes for p in a.archive] == [p.routes for p in b.archive]
        assert not a.trace and len(b.trace) == 7
        assert {p.objectives for p in b.archive} <= {o for step in b.trace for o in step["found"]}
