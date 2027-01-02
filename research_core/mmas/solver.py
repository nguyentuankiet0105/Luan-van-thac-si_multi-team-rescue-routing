"""MMAS đa mục tiêu trên G_task, có khởi động ấm khi bản đồ đổi."""
from __future__ import annotations

import time
from dataclasses import dataclass

import numpy as np

from research_core.domain.models import EpochResult, Plan
from research_core.objectives.instance import Moves, TaskInstance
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
        # Chặng kế tiếp đi thẳng (0) hoặc phải ghé trạm trả người trước (1); η tính theo đúng chặng sẽ đi.
        tau = self.store.tau[:, K:] ** self.cfg.alpha
        w = [tau * (1.0 / (omega * tn + (1 - omega) * rn + 0.05)) ** self.cfg.beta  # [m, đội, size, n]
             for tn, rn in zip(x.tn, x.rn)]
        if x.pull is not None:
            w = [m * x.pull for m in w]
        load, came = np.tile(x.load, (m, 1)), np.tile(x.came, (m, 1))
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
            c, on = cur[a, k], load[a, k][:, None]
            full = (on > 0) & ((on + x.people > x.seats[k][:, None]) | ~x.direct[k, c])
            new = np.where(full, 0, on) + x.rest[k]
            lead, more, edge = x.turns(k, c, on, came[a, k][:, None], full, new)
            nt = t[a, k][:, None] + lead + np.where(full, x.T[1][k, c], x.T[0][k, c]) + x.stay[k]
            if x.there is not None:  # tới sớm hơn người đi bộ thì phải chờ
                there = t[a, k][:, None] + lead + np.where(full, x.first[1][k, c], x.first[0][k, c])
                nt = nt + np.clip(x.there[k] - there, 0.0, None)
            nf = f[a, k][:, None] + np.where(full, x.F[1][k, c], x.F[0][k, c])
            ok = (free & alive[:, None] & (nt + more + x.home_t[k] <= x.tb[k][:, None])
                  & (nf + x.home_f[k] <= x.fb[k][:, None]))
            cum = np.where(ok, np.where(full, w[1][a, k, c], w[0][a, k, c]), 0.0).cumsum(axis=1)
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
            came[g, kg] = edge[g, sg]
            cur[g, kg] = K + sg
            load[g, kg] = new[g, sg]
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
        K, n = inst.K, inst.n
        teams = range(K)
        self.people = np.array(inst.people or [0] * n)
        self.seats = np.array(inst.seats or [1] * K)
        self.load = np.array(inst.load or [0] * K)
        extra = np.array([[inst.shuttles(k, s) for s in range(n)] for k in teams])  # chuyến chạy thêm
        self.rest = self.people - extra * self.seats[:, None]  # số người trên xe lúc rời điểm, nếu tới bằng xe trống
        self.stay = np.array([[inst.stay(k, s) for s in range(n)] for k in teams])
        self._moves(inst, extra > 0)
        self.tb, self.fb = np.array(inst.time_budget), np.array(inst.fuel_budget)

        # Chế độ ưu tiên: điểm nặng ký và gần hết hạn hút kiến mạnh hơn. Không bật thì không nhân gì cả.
        self.pull = None
        if inst.weight:
            slack = np.clip(np.array(inst.deadline), 0.0, None)
            pull = np.array(inst.weight, float) * (1 + np.exp(-slack / 20))
            self.pull = pull / max(pull.mean(), 1e-9)

        def legs(metric: int) -> tuple[np.ndarray, np.ndarray]:
            """Ma trận [đội, đỉnh, điểm] khi đi thẳng và khi ghé trạm, đã cộng các chuyến chạy thêm."""
            direct = np.array([(inst.time, inst.risk, inst.fuel)[metric][v] for v in inst.vehicles])[:, :, K:]
            if not inst.people:
                return direct, direct
            via = np.array([inst.via[v][metric] for v in inst.vehicles])[:, :, K:]
            trip = np.array([[via[k][K + s][s] if extra[k][s] else 0.0 for s in range(n)] for k in teams])[:, None, :]
            if metric == 1 and inst.risk_mode == "max":
                return np.maximum(direct, trip), np.maximum(via, trip)
            fixed = extra[:, None, :] * trip
            if metric == 0:
                fixed = fixed + np.array([[inst.shuttling(k, s) for s in range(n)] for k in teams])[:, None, :]
            return direct + fixed, via + fixed

        self.T, risk, self.F = legs(0), legs(1), legs(2)
        self.direct = np.isfinite(self.T[0]) if inst.people else np.ones_like(self.T[0], bool)
        self.there = self.first = None
        if inst.there:
            self.there = np.array(inst.there)[None, :] - np.array([inst.free(k) for k in teams])[:, None]  # [đội, điểm]
            self.first = [np.array([m[v] for v in inst.vehicles])[:, :, K:]
                          for m in (inst.time, {v: inst.via[v][0] for v in inst.vehicles})]
        back = [[inst.back(k, K + s, (0, -1)) for s in range(n)] for k in teams]
        self.home_t = np.array([[b[0] for b in row] for row in back])
        self.home_f = np.array([[b[2] for b in row] for row in back])
        self.tn, self.rn = _normalize(self.T), _normalize(risk)

    def _moves(self, inst: TaskInstance, shuttles: np.ndarray) -> None:
        """Các bảng quay đầu và lên xuống xe, xếp theo đội."""
        K, n, N = inst.K, inst.n, inst.K + inst.n
        self.came = np.array(inst.came or [-1] * K)
        self.docked = np.array([v in inst.docked for v in inst.vehicles])
        self.board, self.shuttles, self.sites = inst.board, shuttles, np.arange(K, N)
        none = Moves([[-1] * N] * N, [[-1] * N] * N, [[0.0] * N] * N, [-1] * N, [0.0] * N, [[-1] * N] * N)
        m = [inst.moves.get(v, none) for v in inst.vehicles]
        self.first_edge, self.last = (np.array([getattr(x, a) for x in m])[:, :, K:] for a in ("first", "last"))
        self.turn, self.out = np.array([x.turn for x in m])[:, :, K:], np.array([x.out for x in m])
        self.out_turn, self.back = np.array([x.out_turn for x in m]), np.array([x.back for x in m])[:, :, K:]
        self.round = self.back[:, self.sites, np.arange(n)]  # đoạn đi tới điểm s sau một chuyến về trạm

    def unload(self, k: np.ndarray, people: np.ndarray) -> np.ndarray:
        return np.where((people > 0) & ~self.docked[k][:, None], self.board[0] + self.board[1] * people, 0.0)

    def turns(self, k, c, on, came, full, new) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Phút phải mất trước khi lăn bánh, phút mất thêm nếu sau đó về trạm, và đoạn đường đi tới từng điểm.

        Cùng quy tắc với `TaskInstance.extend` và `back`, tính một lượt cho cả đàn kiến.
        """
        out, out_turn = self.out[k, c][:, None], self.out_turn[k, c][:, None]
        lead = np.where(full, out_turn * (out == came) + self.unload(k, on),
                        self.turn[k, c] * (self.first_edge[k, c] == came) * (came >= 0))
        docked = self.docked[k][:, None]
        edge = np.where(full, self.back[k, c], self.last[k, c])
        edge = np.where((edge >= 0) | docked, edge, came)
        home, home_turn = self.out[k][:, self.sites], self.out_turn[k][:, self.sites]
        lead = lead + np.where(self.shuttles[k] & (home == edge), home_turn, 0.0)
        edge = np.where(self.shuttles[k] & ((self.round[k] >= 0) | docked), self.round[k], edge)
        return lead, home_turn * (home == edge) + self.unload(k, new), edge


def _normalize(pair: tuple[np.ndarray, np.ndarray]) -> list[np.ndarray]:
    """Chia cho trung bình của các chặng đi thẳng, để hai loại chặng so được với nhau."""
    ok = np.isfinite(pair[0])
    mean = max(pair[0][ok].mean() if ok.any() else 1.0, 1e-9)
    return [np.where(np.isfinite(x), x, 1e6) / mean for x in pair]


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
