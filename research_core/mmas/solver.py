"""MMAS đa mục tiêu trên G_task, có khởi động ấm khi bản đồ đổi."""
from __future__ import annotations

import time
from dataclasses import dataclass

import numpy as np

from research_core.domain.models import EpochResult, Plan
from research_core.objectives.instance import TaskInstance
from research_core.objectives.pareto import ParetoArchive, hypervolume

from .impact import gamma_matrix
from .pheromone import PheromoneStore, bounds


@dataclass(frozen=True)
class MMASConfig:
    ants: int = 24
    alpha: float = 1.0
    beta: float = 1.5  # β lớn (≥ 3) khiến heuristic lấn át pheromone
    rho: float = 0.1
    p_best: float = 0.05
    global_best_every: int = 5
    restart: str = "impact"  # impact | full | none | eta | binary | scratch
    impact_saturation: float = 0.5
    reset_target: str = "tau_max"
    warm_start_order: str = "affine_first"
    stagnation: int = 60  # số vòng không cải thiện thì khởi tạo lại pheromone


class MMASSolver:
    def __init__(self, config: MMASConfig, rng: np.random.Generator, record: bool = False):
        self.cfg, self.rng, self.record = config, rng, record  # record không đụng tới rng nên không đổi kết quả
        self.store: PheromoneStore | None = None
        self.best: Plan | None = None
        self.archive = ParetoArchive()
        self.prev: TaskInstance | None = None

    # ------------------------------------------------------------------ API
    def solve(self, inst: TaskInstance, iterations: int) -> EpochResult:
        t0 = time.perf_counter()
        info = self._start(inst)
        hist: dict[str, list[float]] = {k: [] for k in ("hv", "f_best", "diversity", "tau_min", "tau_max", "ms")}
        self._log(hist, inst, 0.0, t0)
        tensors = _Tensors(inst, self.cfg)
        trace: list[dict] = []
        seen: set[tuple] = set()
        self._record(trace, seen, [])
        stale = 0
        for it in range(1, iterations + 1):
            plans = [inst.evaluate(r) for r in self._construct(inst, tensors)]
            it_best = min(plans, key=inst.scalar)
            for p in plans:
                self.archive.add_with_truncations(p, inst)
            f_it = inst.scalar(it_best)
            if self.best is None or f_it < inst.scalar(self.best) - 1e-12:
                self.best, stale = it_best, 0
                self.store.set_bounds(*bounds(f_it, self.cfg.rho, inst.n, self.cfg.p_best))
            else:
                stale += 1
            dep = self.best if it % self.cfg.global_best_every == 0 else it_best
            self.store.evaporate_and_deposit(self.cfg.rho, _arcs(dep, inst.K), 1.0 / inst.scalar(dep))
            if stale >= self.cfg.stagnation:
                self.store.reinitialize()
                stale = 0
            self._log(hist, inst, _diversity(plans, it_best, inst.K), t0)
            self._record(trace, seen, [it_best, plans[0]])
        self.prev = inst
        return EpochResult(list(self.archive.plans), hist, info, trace)

    def drop_sites(self, done: set[int]) -> None:
        """Bỏ các điểm đã phục vụ khỏi nghiệm đang giữ, để khởi động ấm khi các đội đang đi dở tuyến."""
        def cut(p: Plan) -> Plan:
            return Plan(tuple(tuple(s for s in r if s not in done) for r in p.routes), p.objectives)

        self.archive.plans = [cut(p) for p in self.archive.plans]
        self.best = cut(self.best) if self.best else None

    # ------------------------------------------------------------- khởi động
    def _start(self, inst: TaskInstance) -> dict:
        cfg = self.cfg
        if self.prev is None or cfg.restart == "scratch":
            self.best, self.archive = None, ParetoArchive()
            self.store = PheromoneStore(inst.K + inst.n,
                                        *bounds(inst.scalar(inst.greedy), cfg.rho, inst.n, cfg.p_best))
            return {"branch": "scratch"}
        # Bước 1: định giá lại s_best và archive trên bản đồ mới.
        old_plans = self.archive.plans
        self.archive = ParetoArchive()
        repaired = [repair(p, inst) for p in old_plans]
        for p in repaired:
            if p.served:
                self.archive.add_with_truncations(p, inst)
        branch, self.best = self._repair_best(inst, repaired)
        self.archive.add_with_truncations(self.best, inst)
        # Bước 2: khoảng chặn mới; bước 3–5 nằm trong PheromoneStore.warm_start.
        lo, hi = bounds(inst.scalar(self.best), cfg.rho, inst.n, cfg.p_best)
        gamma = gamma_matrix(cfg.restart, self.prev, inst, cfg.impact_saturation)
        self.store.warm_start(gamma, lo, hi, cfg.warm_start_order, cfg.reset_target)
        return {"branch": branch, "gamma_mean": float(gamma.mean()), "gamma_full": float((gamma >= 1).mean())}

    def _repair_best(self, inst: TaskInstance, repaired: list[Plan]) -> tuple[str, Plan]:
        fixed = repair(self.best, inst)
        if fixed.routes == self.best.routes:
            return "recompute_f", fixed
        if fixed.served:
            return "repair_in_place", fixed
        usable = [p for p in repaired if p.served]
        if usable:
            return "repair_from_archive", min(usable, key=inst.scalar)
        return "greedy_rebuild", inst.greedy

    # ------------------------------------------------------------ xây nghiệm
    def _construct(self, inst: TaskInstance, x: _Tensors) -> list[tuple[tuple[int, ...], ...]]:
        """Cả đàn kiến đi song song; ở mỗi bước, đội rảnh sớm nhất chọn điểm kế tiếp."""
        m, K, n = self.cfg.ants, inst.K, inst.n
        a = np.arange(m)
        omega = self.rng.random(m)[:, None, None, None]  # trọng số riêng của từng con kiến, chỉ dùng trong η
        eta = 1.0 / (omega * x.tn + (1 - omega) * x.rn + 0.05)
        w = (self.store.tau[:, K:] ** self.cfg.alpha) * eta ** self.cfg.beta  # [m, V, size, n]
        cur = np.tile(np.arange(K), (m, 1))
        t, f = np.zeros((m, K)), np.zeros((m, K))
        free = np.ones((m, n), bool)
        active = np.ones((m, K), bool)
        routes: list[list[list[int]]] = [[[] for _ in range(K)] for _ in range(m)]
        while True:
            alive = active.any(axis=1) & free.any(axis=1)
            if not alive.any():
                break
            k = np.where(active, t, np.inf).argmin(axis=1)
            v, c = x.veh[k], cur[a, k]
            nt = t[a, k][:, None] + x.T[v, c] + x.service
            nf = f[a, k][:, None] + x.F[v, c]
            ok = free & (nt <= x.tb[k][:, None]) & (nf <= x.fb[k][:, None]) & alive[:, None]
            cum = np.where(ok, w[a, v, c], 0.0).cumsum(axis=1)
            total = cum[:, -1]
            go = total > 0
            active[a[~go], k[~go]] = False
            if not go.any():
                continue
            s = (cum <= (self.rng.random(m) * total)[:, None]).sum(axis=1)
            for i in a[go]:
                routes[i][k[i]].append(int(s[i]))
            g, kg, sg = a[go], k[go], s[go]
            t[g, kg], f[g, kg] = nt[g, sg], nf[g, sg]
            cur[g, kg] = K + sg
            free[g, sg] = False
        return [tuple(tuple(r) for r in ant) for ant in routes]

    def _record(self, trace: list[dict], seen: set[tuple], tried: list[Plan]) -> None:
        """Ghi một vòng để web chiếu lại: nghiệm tốt nhất, vài nghiệm vừa thử, các điểm mới vào tập Pareto."""
        if not self.record:
            return
        now = {p.objectives for p in self.archive.plans}
        trace.append({"best": self.best.routes if self.best else None, "tried": [p.routes for p in tried],
                      "found": sorted(now - seen)})
        seen |= now

    def _log(self, hist: dict, inst: TaskInstance, diversity: float, t0: float) -> None:
        hist["ms"].append((time.perf_counter() - t0) * 1000)
        hist["hv"].append(hypervolume(self.archive.plans, inst))
        hist["f_best"].append(inst.scalar(self.best) if self.best else float("nan"))
        hist["diversity"].append(diversity)
        hist["tau_min"].append(self.store.tau_min)
        hist["tau_max"].append(self.store.tau_max)


class _Tensors:
    """Dữ liệu của TaskInstance dưới dạng mảng, chỉ gồm các cột là điểm nạn nhân."""

    def __init__(self, inst: TaskInstance, cfg: MMASConfig):
        names = sorted(inst.time)
        K = inst.K
        self.veh = np.array([names.index(v) for v in inst.vehicles])
        self.T = np.array([inst.time[v] for v in names])[:, :, K:]
        self.F = np.array([inst.fuel[v] for v in names])[:, :, K:]
        risk = np.array([inst.risk[v] for v in names])[:, :, K:]
        self.service = np.array(inst.service)
        self.tb, self.fb = np.array(inst.time_budget), np.array(inst.fuel_budget)
        self.tn, self.rn = _normalize(self.T), _normalize(risk)


def _normalize(x: np.ndarray) -> np.ndarray:
    ok = np.isfinite(x)
    mean = x[ok].mean() if ok.any() else 1.0
    return np.where(ok, x, 1e6) / max(mean, 1e-9)


def _arcs(p: Plan, K: int) -> list[tuple[int, int]]:
    out = []
    for k, r in enumerate(p.routes):
        prev = k
        for s in r:
            out.append((prev, K + s))
            prev = K + s
    return out


def _diversity(plans: list[Plan], best: Plan, K: int) -> float:
    """Khoảng cách Jaccard trung bình (theo cung) từ các nghiệm tới nghiệm tốt nhất của vòng."""
    b = set(_arcs(best, K))
    d = []
    for p in plans:
        s = set(_arcs(p, K))
        union = len(s | b)
        d.append(1 - len(s & b) / union if union else 0.0)
    return float(np.mean(d))


def repair(p: Plan, inst: TaskInstance) -> Plan:
    """Cắt mỗi tuyến tại chặng đầu tiên không còn đi được hoặc vượt tài nguyên."""
    return inst.evaluate(tuple(inst.feasible_prefix(k, r) for k, r in enumerate(p.routes)))
