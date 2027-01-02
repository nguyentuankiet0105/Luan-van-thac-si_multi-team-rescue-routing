"""Diễn tập thực địa: đội cứu hộ chỉ biết những gì đã được báo, còn đường ngoài đời vẫn đổi theo ý nó.

Khác với `rolling`, ở đây có hai lớp bản đồ: lớp THẬT quyết định xe có qua được hay không, lớp ĐÃ BIẾT là thứ duy nhất
đàn kiến được nhìn. Lớp đã biết đổi khi UAV quét tới một đoạn, hoặc khi một đội đi tới nơi và thấy tận mắt.
Dùng chung cho các câu hỏi: thêm UAV thì cứu nhanh hơn bao nhiêu, nên xin thêm xe gì, ưu tiên người nguy cấp
thì được mất gì, và phương án của người chỉ huy so với đàn kiến ra sao.

Xuồng trả người ở điểm tập kết bên mép nước rồi xe đường bộ chở tiếp, như trong `rolling`. Người chờ chỉ được hướng dẫn
đi bộ khi sở chỉ huy biết hết tình trạng đường (`info = "full"`); còn đoạn chưa ai xác nhận thì mọi nhóm ở yên tại chỗ.

Mọi tùy chọn đều nằm trong `FieldOptions`; bộ thực nghiệm n = 30 của luận văn không gọi tới file này.
"""
from __future__ import annotations

import math
import random
from dataclasses import dataclass, field, replace
from functools import lru_cache
from itertools import groupby

from research_core.domain.models import NO_HAZARD, TOW, VEHICLES, Hazard, Scenario, VictimSite
from research_core.expert.engine import ExpertSystem
from research_core.mmas.solver import MMASConfig, MMASSolver
from research_core.oracle.assembly import Guide, Walkers
from research_core.oracle.boats import LAUNCH_MIN, UNLOAD_MIN, BoatNetwork, Leg, carriers
from research_core.oracle.cache import CostMatrixCache
from research_core.oracle.routers import DijkstraRouter
from research_core.roadgraph.graph import RoadGraph, haversine_m
from research_core.roadgraph.motion import board
from research_core.roadgraph.passability import PassabilityLayer
from research_core.roadgraph.survey import narrow
from research_core.uav.coverage import plan_fleet
from research_core.uav.schedule import looks

from .rolling import SLOTS, priority
from .runner import PRESETS, make_rng

INF = math.inf
AHEAD = 6  # tài xế nhìn trước ngần này đoạn để biết lúc nào phải phanh
TICK = 2.0  # phút: tin từ UAV về sở chỉ huy theo từng đợt
WEIGHTS = (1, 2, 4)  # trọng số một người theo mức cấp cứu 0, 1, 2; quy ước, cần y tế và thầy/cô cho ý kiến
DEADLINES = (None, 45.0, 25.0)  # nên được đón trước phút này; quy ước như trên
KEEP = 0.01  # phương án mới phải hơn chừng này (theo hàm vô hướng) mới đáng đổi
SEEN_OUTSIDE = 0.6  # phần điểm có người ở chỗ UAV nhìn thấy được, còn lại ở trong nhà; giả định
PHONE_ON = 0.8  # phần điểm có ít nhất một máy còn pin; giả định
PHONE_M = 150.0  # bắt được tín hiệu trong bán kính này; giả định
PHONE_MIN = 3.0  # phút để định vị một máy, theo thử nghiệm SARDO (arXiv 2003.05819)


@dataclass(frozen=True)
class FieldOptions:
    info: str = "full"  # full: biết ngay mọi thay đổi | uav: chờ UAV quét tới | none: chỉ biết khi xe tới nơi
    uavs: int = 1
    prior: str = "flood"  # lúc đầu đã biết gì: flood = bản đồ ngập ban đầu, blank = chưa biết gì
    recall: float = 1.0  # xác suất UAV nhận ra một vật chắn đường (đất đá, cây, nhà sập, vật cản) ở mỗi lần bay qua
    hold: bool = False  # các đội chờ UAV quét xong vòng đầu rồi mới xuất phát
    urgent: bool = False  # đàn kiến tính theo mức cấp cứu và hạn chót thay vì số điểm
    find: str = "known"  # known: biết sẵn mọi điểm | camera: UAV phải nhìn thấy | phone: thêm dò tín hiệu điện thoại
    routes: tuple[tuple[int, ...], ...] | None = None  # người chỉ huy giao sẵn; None là để đàn kiến lo
    rethink: bool = False  # có `routes` thì chỉ dùng cho lượt đầu, các lần sau để đàn kiến lập lại
    iterations: int = 40
    algo_seed: int = 1


@dataclass
class Move:
    """Một việc của một đội, từ phút t0 tới t1. kind: go | serve | drop | launch; `code` là ±(mã cạnh + 1).

    `launch` là hạ xuồng xuống nước (code 1) hoặc đưa lên xe kéo (code -1); `tow` là xuồng đang nằm trên xe kéo.
    """

    kind: str
    t0: float
    t1: float
    code: int = 0
    site: int = -1
    count: int = 0
    node: int = -1
    tow: bool = False


@dataclass
class Crew:
    node: int
    free: float
    load: int = 0
    route: list[int] = field(default_factory=list)
    log: list[Move] = field(default_factory=list)
    fuel: float = 0.0
    waiting: bool = False
    skipped: list[int] = field(default_factory=list)
    afloat: bool = False  # xuồng đang ở dưới nước
    way: tuple = (None, 0, 0, [])  # (việc đang đi, phiên bản bản đồ, đích, các bước còn lại)
    came: int = -1  # đoạn đường vừa đi tới `node`
    speed: float = 0.0  # m/s lúc tới `node`; 0 là đang đứng


@dataclass
class Outcome:
    sc: Scenario  # gồm cả các điểm tập kết ở mép nước, ở cuối danh sách điểm
    options: FieldOptions
    crews: list[Crew]
    picked: list[tuple[float, int, int, int]]  # (phút, đội, điểm, số người) lên xe lần đầu
    home: list[tuple[float, int, int]]  # (phút, đội, số người) về trạm
    notes: list[dict]  # những gì sở chỉ huy nhận được, theo thời gian
    seen: dict[int, float]  # đoạn đường -> phút đầu tiên biết tình trạng
    sweep_min: float
    known_site: list[float]
    replans: int
    guides: list[tuple[float, tuple[Guide, ...], tuple[int, ...]]]  # (phút ban hành, chỉ dẫn từng nhóm, các bến)

    def metrics(self, horizon: float | None = None) -> dict:
        """Người chưa được đón bị tính là chờ tới hết `horizon` (mặc định là quỹ thời gian dài nhất của các đội)."""
        sites = [s for s in self.sc.sites if s.source != "handover"]
        horizon = horizon or max(t.time_budget_min for t in self.sc.teams)
        total = sum(s.people for s in sites)
        got = [(min(t, horizon), s, n) for t, _, s, n in self.picked if t <= horizon]
        saved = sum(n for _, _, n in got)
        late = [n for t, s, n in got if t > (sites[s].deadline_min or INF)]
        due = sum(s.people for s in sites if s.deadline_min)
        in_time = sum(n for t, s, n in got if sites[s].deadline_min and t <= sites[s].deadline_min)
        level = {}
        for u in (0, 1, 2):
            n = sum(s.people for s in sites if s.urgency == u)
            wait = sum(t * c for t, s, c in got if sites[s].urgency == u)
            back = n - sum(c for _, s, c in got if sites[s].urgency == u)
            level[f"wait_{u}"] = (wait + back * horizon) / n if n else None
        turns = sum(n["kind"] == "surprise" for n in self.notes)
        return {
            "people": total, "saved": saved, "home": sum(n for t, _, n in self.home if t <= horizon),
            "wait": (sum(t * n for t, _, n in got) + (total - saved) * horizon) / max(total, 1),
            "worst": max([t for t, _, _ in got], default=0.0) if saved == total else horizon,
            "late": sum(late), "due": due, "in_time": in_time, "surprises": turns, "replans": self.replans,
            "drive": sum(m.t1 - m.t0 for c in self.crews for m in c.log if m.kind == "go"), **level,
        }


def with_urgency(sc: Scenario, seed: int | None = None) -> Scenario:
    """Gán mức cấp cứu cho các điểm chưa có. Bộ sinh số riêng nên không đổi phần còn lại của kịch bản."""
    if any(s.urgency for s in sc.sites):
        return sc
    rng = random.Random(f"urgency-{sc.scenario_seed if seed is None else seed}")
    sites = []
    for s in sc.sites:
        u = rng.choices((0, 1, 2), (.5, .3, .2))[0]
        sites.append(replace(s, urgency=u, deadline_min=DEADLINES[u]))
    return replace(sc, sites=tuple(sites))


def _worse(h: Hazard, old: Hazard, missed: bool) -> Hazard:
    """Thứ UAV thật sự báo về: bỏ sót vật chắn thì giữ hiểu biết cũ về nó, còn nước, lửa, điện vẫn thấy."""
    if not missed:
        return h
    return replace(h, debris=old.debris, obstruction=old.obstruction, tree=old.tree, collapse=old.collapse)


@lru_cache(1)
def _expert() -> ExpertSystem:
    """Dùng chung để các lần diễn tập khỏi suy diễn lại cùng một tình trạng đường."""
    return ExpertSystem()


class FieldRun:
    def __init__(self, graph: RoadGraph, sc: Scenario, opt: FieldOptions, expert: ExpertSystem | None = None,
                 fleet: dict | None = None):
        self.graph, self.opt, expert = graph, opt, expert or _expert()
        self.vehicles = sorted({t.vehicle for t in sc.teams})
        self.truth = PassabilityLayer(graph, self.vehicles, expert)
        self.belief = self.truth if opt.info == "full" else PassabilityLayer(graph, self.vehicles, expert)
        self.n = len(sc.sites)
        self.slots: dict[int, int] = {}  # nút điểm tập kết ở mép nước -> số thứ tự điểm
        self.landings: tuple[int, ...] = ()
        self.boat = next((v for v in self.vehicles if VEHICLES[v].floats), None)
        self.land = carriers(self.vehicles)
        if self.boat:  # chỗ dành sẵn, vị trí được chọn khi đã thấy mép nước
            home = sc.stations[0]
            sc = replace(sc, sites=sc.sites + tuple(VictimSite(f"TK{i + 1}", home, 0, 0.0, "handover")
                                                    for i in range(SLOTS)))
        self.sc = replace(sc, bases=sc.stations)
        self.at = [s.node for s in sc.sites]  # nơi đón người hiện tại của từng điểm
        self.there = [0.0] * len(sc.sites)  # phút người có mặt ở đó
        self.walkers, self.guides = Walkers(graph, self.at[: self.n]), []
        self._net: tuple[int, BoatNetwork] | None = None
        self.left = [s.people for s in sc.sites]
        self.touched = [False] * len(sc.sites)  # đã sơ cứu xong lượt đầu
        self.crews = [Crew(t.depot_node, 0.0) for t in sc.teams]
        self.picked, self.home, self.notes, self.seen = [], [], [], {}
        self.replans, self.sweep = 0, 0.0
        self.version = 0  # tăng mỗi khi lớp đã biết đổi, để các đội tính lại đường
        self.used: set = set()  # (loại xe, đoạn) mà kế hoạch hiện hành sẽ đi qua
        conf = replace(MMASConfig(), **PRESETS["mmas_warm"])
        self.solver = MMASSolver(conf, make_rng(opt.algo_seed, sc.scenario_seed))
        self.rng = random.Random(f"field-{sc.scenario_seed}-{opt.algo_seed}")
        self.horizon = max(t.time_budget_min for t in sc.teams)
        self.known = [0.0 if opt.find == "known" else INF] * self.n + [0.0] * (len(self.sc.sites) - self.n)
        self.scans: list[tuple[float, int]] = []
        if opt.info == "uav" or opt.find != "known":
            self._plan_scans(fleet or plan_fleet(graph, narrow(graph), sc.stations[0]))
        if opt.info != "full" and opt.prior == "flood":
            self.belief.apply({e: Hazard(flood_m=h.flood_m) for e, h in sc.events[0].changes.items() if h.flood_m})
        if opt.hold:
            for c in self.crews:
                c.free = self.sweep
        self.routers = {v: DijkstraRouter(graph, self.belief.cost[v]) for v in self.vehicles}

    @property
    def fixed(self) -> bool:
        return self.opt.routes is not None and not self.opt.rethink

    # ------------------------------------------------------------ UAV
    def _plan_scans(self, fleet: dict) -> None:
        """Lịch nhìn thấy từng đoạn đường, lặp lại hết vòng này tới vòng khác; kèm lúc tìm ra từng điểm có người."""
        opt = self.opt
        one, cycle = looks(self.graph, fleet, opt.uavs, self.sc.stations[0])
        delay = [0.0] * opt.uavs  # dừng lại định vị điện thoại làm trễ phần còn lại của chuyến bay
        if opt.find != "known":
            rng = random.Random(f"find-{self.sc.scenario_seed}")
            outside = [rng.random() < SEEN_OUTSIDE for _ in range(self.n)]
            phone = [rng.random() < PHONE_ON for _ in range(self.n)]
            at = [self.graph.nodes[s.node][:2] for s in self.sc.sites[: self.n]]
            late = []
            for x in one:
                t = x.t + delay[x.uav]
                e = self.graph.edges[x.edge]
                for i, s in enumerate(self.sc.sites[: self.n]):
                    if outside[i] and s.node in (e.u, e.v):
                        self.known[i] = min(self.known[i], t)
                    if opt.find == "phone" and phone[i] and self.known[i] == INF \
                            and haversine_m(self.graph.midpoint(x.edge), at[i]) <= PHONE_M:
                        delay[x.uav] += PHONE_MIN
                        self.known[i] = t + PHONE_MIN
                        t += PHONE_MIN
                late.append((t, x.edge))
            one = late
        else:
            one = [(x.t, x.edge) for x in one]
        cycle += max(delay)
        self.sweep = cycle
        rounds = max(1, math.ceil(self.horizon / max(cycle, 1.0)))
        self.scans = sorted((t + r * cycle, e) for r in range(rounds) for t, e in one)

    def _learn(self, changes: dict[int, Hazard], t: float) -> bool:
        """Cập nhật lớp đã biết. Trả về True khi tin mới đáng để lập lại kế hoạch.

        Tin nào cũng lập lại thì các đội đổi hướng liên tục và cứu chậm đi, nên chỉ tính hai trường hợp: một đoạn
        đang nằm trên tuyến bị chặn, hoặc một lối vừa mở ra trong khi còn điểm chưa ai nhận.
        """
        for e in changes:
            self.seen.setdefault(e, t)
        fresh = {e: h for e, h in changes.items() if self.belief.hazard.get(e, NO_HAZARD) != h}
        if not fresh:
            return False
        self.version += 1
        open_sites = set(range(len(self.left))) - {s for c in self.crews for s in c.route}
        orphan = any(self.left[s] and self.known[s] <= t for s in open_sites)
        return any((new == INF and (v, e) in self.used) or (old == INF and new < INF and orphan)
                   for v, d in self.belief.apply(fresh).items() for e, (old, new) in d.items() if old != new)

    def _real(self, e: int) -> Hazard:
        return self.truth.hazard.get(e, NO_HAZARD)

    # ------------------------------------------------------------ vòng thời gian
    def run(self) -> Outcome:
        events, scans, si, t, stale = list(self.sc.events), self.scans, 0, 0.0, True
        finds = sorted({x for x in self.known if 0 < x < INF})
        cap = self.horizon + 60  # các đội tự dừng theo quỹ thời gian, đây chỉ là chốt chặn
        while t <= cap:
            while events and events[0].t_sim <= t + 1e-9:
                ev = events.pop(0)
                if self.opt.info == "full":
                    for e in ev.changes:
                        self.seen.setdefault(e, t)
                self.truth.apply(ev.changes)
                self.version += self.opt.info == "full"
                self.notes.append({"t": ev.t_sim, "kind": "event", "edges": len(ev.changes)})
                stale |= self.opt.info == "full"
                self._guide(t)
            if self.opt.info == "uav":
                batch = {}
                while si < len(scans) and scans[si][0] <= t + 1e-9:
                    e = scans[si][1]
                    missed = self.opt.recall < 1 and self.rng.random() > self.opt.recall
                    batch[e] = _worse(self._real(e), self.belief.hazard.get(e, NO_HAZARD), missed)
                    si += 1
                if self._learn(batch, t):
                    stale = True
            while finds and finds[0] <= t + 1e-9:
                finds.pop(0)
                stale = True
                self.notes.append({"t": t, "kind": "found", "sites": sum(x <= t for x in self.known[: self.n])})
            self._arrivals(t)
            if stale:
                self._replan(t)
                stale = False
            again = False
            for k, c in enumerate(self.crews):
                if c.free <= t + 1e-9:
                    again |= self._start(k, c, t)
            if again:
                stale = True
                continue
            nxt = [c.free for c in self.crews if not c.waiting and c.free > t + 1e-9]
            busy = bool(nxt) or any(self.left) or any(c.load for c in self.crews)
            if not busy:
                break
            nxt += [e.t_sim for e in events[:1]] + finds[:1]
            if self.opt.info == "uav" and si < len(scans):
                nxt.append(max(math.ceil(scans[si][0] / TICK) * TICK, t + 1e-6))
            nxt = [x for x in nxt if x > t]
            if not nxt:
                break
            t = min(nxt)
        return Outcome(self.sc, self.opt, self.crews, self.picked, self.home, self.notes, self.seen, self.sweep,
                       self.known, self.replans, self.guides)

    def _guide(self, t: float) -> None:
        """Chỉ định điểm tập kết cho từng nhóm. Chưa biết chắc tình trạng đường thì không bảo ai rời chỗ."""
        if self.opt.info == "full":
            self.walkers.refresh(self.truth, t, self.left[: self.n], self.land, self.sc.stations)
            for i, g in enumerate(self.walkers.guides):
                self.at[i], self.there[i] = g.node, t + g.minutes
            self.guides.append((t, tuple(self.walkers.guides), ()))
        elif not self.guides:
            self.guides.append((t, tuple(Guide(n, False, why="unsure") for n in self.at[: self.n]), ()))

    def _arrivals(self, t: float) -> None:
        for c in self.crews:
            if c.free <= t + 1e-9:
                c.waiting = False

    # ------------------------------------------------------------ một đội rảnh thì làm gì tiếp
    def _start(self, k: int, c: Crew, t: float) -> bool:
        """Bắt đầu việc kế tiếp của đội k. Trả về True khi vừa phát hiện điều làm hỏng kế hoạch chung."""
        team = self.sc.teams[k]
        seats, v = VEHICLES[team.vehicle].seats, team.vehicle
        while True:
            c.route = [s for s in c.route if self.left[s]]
            goal, site, path = None, None, None
            if c.route and not (c.load and self._unload_first(v, c, c.route[0], seats)):
                site = c.route[0]
                goal = self.at[site]
            job = site if site is not None else "base"
            if c.way[:2] == (job, self.version) and c.way[3] and goal in (None, c.way[2]):
                goal, path = c.way[2:]
            elif site is None and c.load:
                goal = self._base(v, c.node)
            if goal is None:
                c.waiting = True  # hết việc, hoặc chở người mà chưa có lối về
                return False
            if goal == c.node and (v != self.boat or c.afloat):
                if site is not None:
                    if self.there[site] > t + 1e-9:  # tới sớm: chờ người đi bộ hoặc xuồng tới nơi
                        c.free = self.there[site]
                        return False
                    self._board(k, c, site, t)
                    return False
                if self._unload(k, c, t):
                    return True  # vừa có người chờ ở điểm tập kết
                if c.free > t:
                    return False
                continue
            fresh = path is None
            path = path or self._path(v, c.node, goal, c.afloat, not c.load)
            if path is None or (fresh and site is not None and self.fixed
                                and not self._affordable(k, c, path, site, t)):
                if site is not None:  # chưa tới được: để điểm này lại, thử điểm sau
                    c.skipped.append(c.route.pop(0))
                    continue
                c.waiting = True
                return False
            e, by = path[0]
            if e < 0:  # ở bến: hạ xuồng xuống nước hoặc đưa lên xe kéo
                c.afloat = by == v
                c.free, c.came, c.speed = t + LAUNCH_MIN, -1, 0.0
                c.log.append(Move("launch", t, c.free, 1 if c.afloat else -1, node=c.node))
                c.way = (job, self.version, goal, path[1:])
                return False
            if self.truth.cost[by][e] == INF:  # tới nơi mới thấy đường bị chặn
                self._learn({e: self._real(e)}, t)
                self.notes.append({"t": t, "kind": "surprise", "team": k, "edge": e})
                if not self.fixed:
                    return True
                continue
            self._learn({e: self._real(e)}, t)
            c.way = (job, self.version, goal, path[1:])
            edge = self.graph.edges[e]
            code, node = (e + 1, edge.v) if edge.u == c.node else (-(e + 1), edge.u)
            c.free = t + self._drive(c, by, path)
            c.fuel += self.truth.fuel[by][e] if by == v else 0.0  # xe kéo dùng nhiên liệu của nó
            c.log.append(Move("go", t, c.free, code, node=node, tow=by != v))
            c.node = node
            return False

    def _drive(self, c: Crew, by, path: list[tuple]) -> float:
        """Phút đi hết đoạn đầu của `path` theo đường thật, kể cả quay đầu, tăng tốc, vào cua và phanh."""
        ahead = [e for e, x in path[:AHEAD] if x == by and e >= 0]
        n = next((i for i, (e, _) in enumerate(path[:AHEAD]) if e < 0), len(ahead))  # tới bến thì dừng lại hạ xuồng
        ahead, minutes, lead = ahead[:n], self.truth.time[by], 0.0
        if c.came == ahead[0]:
            lead = self.truth.motion.about(by, c.node, ahead, self.truth.cost[by], minutes)
            c.speed = 0.0
        out = self.truth.motion.profile(by, ahead, minutes, c.came, c.speed, len(path) == n or n < AHEAD)
        c.came, c.speed = ahead[0], out[0][1]
        return lead + out[0][0]

    def _unload_first(self, v, c: Crew, s: int, seats: int) -> bool:
        """Hết chỗ cho nhóm kế tiếp, hoặc xuồng đang chở người mà không có đường nước đi thẳng."""
        return c.load + self.left[s] > seats or v == self.boat and self._path(v, c.node, self.at[s]) is None

    def _board(self, k: int, c: Crew, s: int, t: float) -> None:
        site, seats = self.sc.sites[s], VEHICLES[self.sc.teams[k].vehicle].seats
        n = min(self.left[s], seats - c.load)
        first = not self.touched[s]
        self.touched[s] = True
        c.free, c.speed = t + max(site.service_min if first else 0.0, board(n)), 0.0
        c.log.append(Move("serve", t, c.free, site=s, count=n, node=c.node))
        c.load += n
        self.left[s] -= n
        if s < self.n:
            self.picked.append((t, k, s, n))
        if c.free <= t:
            c.free = t + 1e-6

    def _unload(self, k: int, c: Crew, t: float) -> bool:
        n, c.load = c.load, 0
        if not n:
            c.waiting = True
            return False
        if self.sc.teams[k].vehicle != self.boat:
            self.home.append((t, k, n))
            c.free, c.speed = t + board(n), 0.0
            c.log.append(Move("drop", t, c.free, count=n, node=c.node))
            return False
        slot = self.slots[c.node]
        c.free = self.there[slot] = t + UNLOAD_MIN
        c.speed = 0.0
        c.log.append(Move("drop", t, c.free, site=slot, count=n, node=c.node))
        self.left[slot] += n
        self.sc = replace(self.sc, sites=tuple(replace(s, people=s.people + n) if i == slot else s
                                               for i, s in enumerate(self.sc.sites)))
        self.notes.append({"t": t, "kind": "handover", "team": k, "site": slot, "people": n})
        return True

    @property
    def net(self) -> BoatNetwork:
        """Mạng đi lại của xuồng theo hiểu biết hiện tại."""
        if self._net is None or self._net[0] != self.version:
            self._net = self.version, BoatNetwork(self.belief, self.boat, self.sc.stations, {}, self.vehicles,
                                                  landings=self.landings)
        return self._net[1]

    def _path(self, v, a: int, b: int, afloat: bool = True, empty: bool = False) -> list[tuple] | None:
        """Các bước [(đoạn, đi bằng xe nào)]; đoạn -1 là hạ xuồng hoặc đưa xuồng lên xe kéo."""
        if v != self.boat:
            path = self.routers[v].paths(a, {b})[b]
            return None if path is None else [(e, v) for e in path]
        leg: Leg | None = (self.net.travel(a, {b}, afloat) if empty else self.net.sail(a, {b}))[b]
        if leg is None:
            return None
        out: list[tuple] = []
        for i, p in enumerate(leg.parts):
            by = TOW if p.towed else v
            out += [(-1, by)] * bool(i) + [(e, by) for e in p.edges]
        return out

    def _length(self, path: list[tuple]) -> float:
        out = 0.0
        for by, part in groupby(path, key=lambda x: None if x[0] < 0 else x[1]):
            out += LAUNCH_MIN if by is None else self.belief.motion.run(by, [e for e, _ in part], self.belief.time[by])
        return out

    def _base(self, v, node: int) -> int | None:
        """Nơi trả người gần nhất theo hiểu biết hiện tại: trạm, còn với xuồng là điểm tập kết ở mép nước."""
        if v == self.boat:
            cost = {n: x.minutes for n, x in self.net.sail(node, set(self.landings)).items() if x}
        else:
            paths = self.routers[v].paths(node, set(self.sc.stations))
            cost = {n: self.belief.motion.run(v, p, self.belief.time[v]) for n, p in paths.items() if p is not None}
        return min(cost, key=lambda n: (cost[n], n)) if cost else None

    def _affordable(self, k: int, c: Crew, path: list[int], s: int, t: float) -> bool:
        """Người chỉ huy giao gì cũng phải còn đủ thời gian để đưa người về."""
        v, site = self.sc.teams[k].vehicle, self.sc.sites[s]
        back = self._base(v, self.at[s])
        home = self._path(v, self.at[s], back) if back is not None else None
        if home is None:
            return False
        spent = max(self._length(path), self.there[s] - t) + self._length(home) + board(self.left[s])
        return t + spent + max(site.service_min, board(self.left[s])) <= self.sc.teams[k].time_budget_min

    # ------------------------------------------------------------ sở chỉ huy lập lại kế hoạch
    def _replan(self, t: float) -> None:
        self._place_landings()
        for c in self.crews:
            c.route += [s for s in c.skipped if s not in c.route]
            c.skipped = []
            if c.waiting:
                c.waiting, c.free = False, max(c.free, t)
        if self.fixed or (self.opt.routes is not None and not self.replans):
            if not self.replans:
                for c, r in zip(self.crews, self.opt.routes):
                    c.route = list(r)
                self.notes.append({"t": t, "kind": "plan", "routes": [list(c.route) for c in self.crews]})
            self.replans += 1
            return
        done = {s for s, x in enumerate(self.left) if not x or self.known[s] > t + 1e-9}
        if len(done) == len(self.left) or all(x.time_budget_min <= max(t, c.free)
                                              for x, c in zip(self.sc.teams, self.crews)):
            for c in self.crews:
                c.route = []
            return
        ready = [max(c.free - t, 0.0) for c in self.crews]
        now = replace(
            self.sc,
            sites=tuple(replace(s, node=self.at[i], people=p, service_min=0.0 if self.touched[i] else s.service_min)
                        for i, (s, p) in enumerate(zip(self.sc.sites, self.left))),
            teams=tuple(replace(x, depot_node=c.node, load=c.load, afloat=c.afloat,
                                time_budget_min=max(x.time_budget_min - t - r, 0.0),
                                fuel_budget=max(x.fuel_budget - c.fuel, 0.0))
                        for x, c, r in zip(self.sc.teams, self.crews, ready)))
        cache = CostMatrixCache(self.belief, now, landings=self.landings)
        inst = cache.instance()
        inst = replace(inst, service=[INF if s in done else x for s, x in enumerate(inst.service)], ready=tuple(ready),
                       there=tuple(max(x - t, 0.0) for x in self.there), came=tuple(c.came for c in self.crews))
        if self.opt.urgent:
            w = [0 if s in done else x.people * WEIGHTS[x.urgency] for s, x in enumerate(now.sites)]
            due = [(x.deadline_min if x.deadline_min is not None else self.horizon) - t for x in now.sites]
            inst = replace(inst, weight=tuple(w), deadline=tuple(due))
        self.solver.drop_sites(done)
        result = self.solver.solve(inst, self.opt.iterations)
        plan = min(result.archive, key=priority(inst)) if result.archive else None
        old = inst.evaluate(tuple(tuple(s for s in c.route if s not in done) for c in self.crews))
        if plan and not inst.violations(old.routes) and old.objectives[2] <= plan.objectives[2] \
                and inst.scalar(old) <= inst.scalar(plan) + KEEP:
            plan = old  # kế hoạch đang chạy vẫn tốt gần bằng: không bắt các đội đổi hướng
        for k, c in enumerate(self.crews):
            c.route = list(plan.routes[k]) if plan else []
        self.used = set()
        for k, c in enumerate(self.crews):
            v, prev = self.sc.teams[k].vehicle, k
            for j in inst.visits(k, c.route):
                if v == self.boat:
                    leg = cache.boat_leg[v, prev, j]
                    self.used |= {(TOW if p.towed else v, e) for p in leg.parts for e in p.edges}
                else:
                    self.used |= {(v, e) for e in cache.leg(v, prev, j)[0] or ()}
                prev = j
        self.replans += 1
        self.notes.append({"t": t, "kind": "plan", "routes": [list(c.route) for c in self.crews]})

    def _place_landings(self) -> None:
        """Chọn điểm tập kết ở mép nước theo nơi người đang chờ; điểm nào còn dùng được thì giữ nguyên."""
        if not self.boat:
            return
        need: dict[int, int] = {}
        riding = [(c.node, c.load) for c, x in zip(self.crews, self.sc.teams) if x.vehicle == self.boat]
        for n, p in [*zip(self.at, self.left), *riding]:
            need[n] = need.get(n, 0) + p
        found = BoatNetwork(self.belief, self.boat, self.sc.stations, need, [x.vehicle for x in self.sc.teams],
                            self.landings).landings
        for n in found:
            if n not in self.slots and len(self.slots) < SLOTS:
                i = self.slots[n] = self.n + len(self.slots)
                self.at[i] = n
                self.sc = replace(self.sc, sites=tuple(replace(s, node=n) if j == i else s
                                                       for j, s in enumerate(self.sc.sites)))
        found = tuple(n for n in found if n in self.slots)
        if found != self.landings:
            self.landings, self._net = found, None
        t, guides, _ = self.guides[-1]
        self.guides[-1] = t, guides, tuple(dict.fromkeys((*self.guides[-1][2], *found)))


def rehearse(graph: RoadGraph, sc: Scenario, opt: FieldOptions = FieldOptions(), expert: ExpertSystem | None = None,
             fleet: dict | None = None) -> Outcome:
    return FieldRun(graph, sc, opt, expert, fleet).run()


CARGO_LOAD_MIN, CARGO_DROP_MIN, CARGO_MPS = 2.0, 1.0, 12.0  # một UAV chở hàng; giả định
CARGO_WORTH_MIN = 10.0  # chỉ thả khi người ở đó còn phải chờ thêm ít nhất chừng này phút


def supplies(graph: RoadGraph, out: Outcome) -> list[dict]:
    """Một UAV chở riêng thuốc và nước, thả cho những nơi còn phải chờ lâu. Không đụng tới tuyến của các đội.

    Thời điểm đội tới nơi được coi là đã biết trước đúng như diễn tập, nên kết quả là mức tốt nhất có thể.
    """
    base, t = out.sc.stations[0], 0.0
    horizon = max(x.time_budget_min for x in out.sc.teams)
    sites = [s for s in out.sc.sites if s.source != "handover"]
    until = [horizon] * len(sites)
    left = [s.people for s in sites]
    for at, _, s, n in out.picked:
        left[s] -= n
        if not left[s]:
            until[s] = at
    waiting, drops = set(range(len(sites))), []
    while waiting and t < horizon:
        fly = {i: haversine_m(graph.nodes[base][:2], graph.nodes[sites[i].node][:2]) / CARGO_MPS / 60
               for i in waiting}
        good = [i for i in waiting if out.known_site[i] <= t
                and until[i] - (t + CARGO_LOAD_MIN + fly[i]) >= CARGO_WORTH_MIN]
        if not good:
            later = [out.known_site[i] for i in waiting if t < out.known_site[i] < horizon]
            if not later:
                break
            t = min(later)
            continue
        i = max(good, key=lambda i: (sites[i].urgency, until[i], -i))
        waiting.discard(i)
        at = t + CARGO_LOAD_MIN + fly[i]
        drops.append({"site": i, "leave": round(t + CARGO_LOAD_MIN, 2), "t": round(at, 2), "until": round(until[i], 2),
                      "back": round(at + CARGO_DROP_MIN + fly[i], 2)})
        t = at + CARGO_DROP_MIN + fly[i]
    return drops
