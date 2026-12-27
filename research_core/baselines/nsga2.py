"""NSGA-II cho cùng bài toán. Nhiễm sắc thể = (hoán vị các điểm, đội được gán); cùng số lần đánh giá với MMAS."""
from __future__ import annotations

import time

import numpy as np

from research_core.domain.models import EpochResult, Plan
from research_core.objectives.instance import TaskInstance
from research_core.objectives.pareto import ParetoArchive, crowding, dominates, hypervolume


class NSGA2Solver:
    def __init__(self, rng: np.random.Generator, population: int = 24, p_mut: float = 0.3):
        self.rng, self.size, self.p_mut = rng, population, p_mut
        self.pop: list | None = None

    def solve(self, inst: TaskInstance, iterations: int) -> EpochResult:
        t0 = time.perf_counter()
        archive = ParetoArchive()
        if self.pop is None:
            self.pop = [(self.rng.permutation(inst.n), self.rng.integers(inst.K, size=inst.n))
                        for _ in range(self.size)]
        # Khi bản đồ đổi, quần thể cũ được giữ lại và định giá lại.
        plans = [self._decode(c, inst) for c in self.pop]
        hist: dict[str, list[float]] = {"hv": [], "ms": []}
        for p in plans:
            archive.add_with_truncations(p, inst)
        self._log(hist, archive, inst, t0)
        for _ in range(iterations):
            rank, crowd = _rank(plans)
            kids = [self._child(rank, crowd, inst.K) for _ in range(self.size)]
            kid_plans = [self._decode(c, inst) for c in kids]
            for p in kid_plans:
                archive.add_with_truncations(p, inst)
            pool, pool_plans = self.pop + kids, plans + kid_plans
            rank, crowd = _rank(pool_plans)
            keep = sorted(range(len(pool)), key=lambda i: (rank[i], -crowd[i], i))[: self.size]
            self.pop, plans = [pool[i] for i in keep], [pool_plans[i] for i in keep]
            self._log(hist, archive, inst, t0)
        return EpochResult(archive.plans, hist, {})

    def _child(self, rank, crowd, K):
        def pick():
            i, j = self.rng.integers(self.size, size=2)
            return self.pop[i if (rank[i], -crowd[i]) <= (rank[j], -crowd[j]) else j]

        (p1, a1), (p2, a2) = pick(), pick()
        n = len(p1)
        i, j = sorted(self.rng.integers(n + 1, size=2))
        mid = p1[i:j]
        rest = p2[~np.isin(p2, mid)]
        perm = np.concatenate([rest[:i], mid, rest[i:]])
        assign = np.where(self.rng.random(n) < .5, a1, a2)
        if self.rng.random() < self.p_mut:
            x, y = self.rng.integers(n, size=2)
            perm[[x, y]] = perm[[y, x]]
        if self.rng.random() < self.p_mut:
            assign[self.rng.integers(n)] = self.rng.integers(K)
        return perm, assign

    @staticmethod
    def _decode(c, inst: TaskInstance) -> Plan:
        perm, assign = c[0].tolist(), c[1].tolist()
        K = inst.K
        routes: list[list[int]] = [[] for _ in range(K)]
        t, f, cur = [0.0] * K, [0.0] * K, list(range(K))
        for s in perm:
            k = assign[s]
            v = inst.vehicles[k]
            nt = t[k] + inst.time[v][cur[k]][K + s] + inst.service[s]
            nf = f[k] + inst.fuel[v][cur[k]][K + s]
            if nt <= inst.time_budget[k] and nf <= inst.fuel_budget[k]:
                routes[k].append(s)
                t[k], f[k], cur[k] = nt, nf, K + s
        return inst.evaluate(tuple(map(tuple, routes)))

    @staticmethod
    def _log(hist, archive, inst, t0) -> None:
        hist["ms"].append((time.perf_counter() - t0) * 1000)
        hist["hv"].append(hypervolume(archive.plans, inst))


def _rank(plans: list[Plan]) -> tuple[list[int], list[float]]:
    pts = [p.objectives for p in plans]
    n = len(pts)
    rank, crowd = [0] * n, [0.0] * n
    left, level = list(range(n)), 0
    while left:
        front = [i for i in left if not any(dominates(pts[j], pts[i]) for j in left)]
        for i, d in zip(front, crowding([pts[i] for i in front])):
            rank[i], crowd[i] = level, d
        left = [i for i in left if i not in set(front)]
        level += 1
    return rank, crowd
