"""Thực nghiệm ghép cặp cho các chế độ diễn tập thực địa. Tách hẳn khỏi bộ n = 30 của luận văn."""
from __future__ import annotations

import statistics as st
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace

import numpy as np

from research_core.domain.models import VEHICLES, Scenario, Team, VehicleType
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.roadgraph.survey import narrow
from research_core.uav.coverage import plan_fleet

from .field import FieldOptions, rehearse, supplies, with_urgency
from .robust import candidates, choose, futures, tail, trial
from .runner import get_graph

GRAPH = "danang-hamnghi"
FIRST_SEED = 1000  # tách khỏi seed 0–29 của bộ thực nghiệm chính và seed 11 của bản trình diễn
SQUAD = ("heavy", "pickup", "motorbike", "motorbike", "boat")
SMALL = ("heavy", "pickup", "motorbike", "boat")
RUNS = (1, 2)  # mỗi kịch bản chạy hai seed thuật toán rồi lấy trung bình
YOLO_RECALL = 0.45  # 35/78 ảnh có đường bị chặn được YOLO tìm ra, xem docs/YOLO-UAV.md


def _uav(k: int, **x) -> FieldOptions:
    return FieldOptions(info="uav", uavs=k, **x)


STUDIES: dict[str, tuple[tuple[str, ...], str, dict[str, FieldOptions]]] = {
    # tên: (đội xe, điều kiện làm mốc so sánh, các điều kiện)
    "thong-tin": (SQUAD, "0 UAV", {
        "0 UAV": FieldOptions(info="none"), **{f"{k} UAV": _uav(k) for k in (1, 2, 3, 6)},
        "3 UAV, YOLO sót": _uav(3, recall=YOLO_RECALL), "3 UAV, chờ quét xong": _uav(3, hold=True),
        "biết hết ngay": FieldOptions()}),
    "chua-biet-ngap": (SQUAD, "0 UAV", {
        "0 UAV": FieldOptions(info="none", prior="blank"), **{f"{k} UAV": _uav(k, prior="blank") for k in (1, 3, 6)}}),
    "nguy-cap": (SQUAD, "đếm điểm", {"đếm điểm": FieldOptions(), "ưu tiên người nguy cấp": FieldOptions(urgent=True)}),
    "trung-chuyen": (SQUAD, "không trung chuyển", {
        "không trung chuyển": FieldOptions(), "có trung chuyển": FieldOptions(handover=True)}),
    "tim-nguoi": (SQUAD, "3 UAV, camera", {
        "3 UAV, camera": _uav(3, find="camera"), "3 UAV, camera và điện thoại": _uav(3, find="phone"),
        "biết sẵn vị trí": _uav(3)}),
}
METRICS = ("saved", "home", "wait", "worst", "in_time", "wait_2", "drive", "surprises")
LOWER = {"wait", "worst", "wait_2", "drive", "surprises"}


def scenario(seed: int, vehicles: tuple[str, ...] = SQUAD) -> Scenario:
    spec = ScenarioSpec(GRAPH, 16, vehicles, "medium", 2, 15, 65, incidents=3)
    return with_urgency(generate(get_graph(GRAPH), spec, seed))


def _mean(rows: list[dict]) -> dict:
    keys = [k for k in rows[0] if all(r[k] is not None for r in rows)]
    return {k: st.fmean(r[k] for r in rows) for k in keys}


def _info_one(name: str, seed: int) -> dict:
    vehicles, _, conds = STUDIES[name]
    graph, sc = get_graph(GRAPH), scenario(seed, vehicles)
    fleet = plan_fleet(graph, narrow(graph), sc.stations[0])
    out = {}
    for cond, opt in conds.items():
        out[cond] = _mean([rehearse(graph, sc, replace(opt, algo_seed=r), fleet=fleet).metrics() for r in RUNS])
    return {"seed": seed, "conditions": out}


def add_team(sc: Scenario, vehicle: str) -> Scenario:
    """Thêm một đội đậu ở trạm chỉ huy, quỹ thời gian bằng trung bình các đội đang có."""
    v = VehicleType(vehicle)
    minutes = st.fmean(t.time_budget_min for t in sc.teams)
    fuel = minutes / 60 * min(VEHICLES[v].max_speed_kmh, 30) * VEHICLES[v].fuel_per_km * .7
    new = Team(f"D{len(sc.teams) + 1}", v, sc.stations[0], round(minutes, 1), round(fuel, 2))
    return replace(sc, teams=(*sc.teams, new), bases=sc.stations)


def _fleet_one(seed: int) -> dict:
    """Đội bốn xe và một UAV, rồi thử xin thêm từng thứ một."""
    graph, sc = get_graph(GRAPH), scenario(seed, SMALL)
    fleet = plan_fleet(graph, narrow(graph), sc.stations[0])
    tries = {"đội hiện có": (sc, _uav(1)), "thêm 1 UAV": (sc, _uav(2)),
             **{f"thêm 1 {VEHICLES[VehicleType(v)].label.lower()}": (add_team(sc, v), _uav(1))
                for v in ("heavy", "pickup", "motorbike", "boat")},
             "thêm điểm trung chuyển": (sc, _uav(1, handover=True))}
    h = max(t.time_budget_min for t in sc.teams)
    return {"seed": seed, "conditions": {
        name: _mean([rehearse(graph, s, replace(o, algo_seed=r), fleet=fleet).metrics(h) for r in RUNS])
        for name, (s, o) in tries.items()}}


def _robust_one(seed: int, train: int = 12, test: int = 30) -> dict:
    """Chọn trên `train` diễn biến, chấm trên `test` diễn biến khác chưa từng thấy."""
    graph, sc = get_graph(GRAPH), scenario(seed, SMALL)
    plans = candidates(graph, sc)
    pick, _ = choose(graph, sc, plans, futures(graph, sc, train, seed=1))
    worlds, out = futures(graph, sc, test, seed=2), {}
    for mode, rethink in (("giữ nguyên phân công", False), ("lập lại khi có biến", True)):
        for name, i in (("phương án thường", 0), ("phương án chịu bất ngờ", pick)):
            got = [o.metrics() for o in trial(graph, worlds, plans[i], rethink)]
            saved = [m["saved"] for m in got]
            out[f"{name}, {mode}"] = {"saved": st.fmean(saved), "tail": tail(saved),
                                      "wait": st.fmean(m["wait"] for m in got)}
    return {"seed": seed, "same": pick == 0, "conditions": out}


def _supply_one(seed: int) -> dict:
    graph, sc = get_graph(GRAPH), scenario(seed)
    out = rehearse(graph, sc, FieldOptions())
    drops, h = {d["site"]: d for d in supplies(graph, out)}, max(t.time_budget_min for t in sc.teams)
    dry = helped = 0.0
    before = sum(t * n for t, _, _, n in out.picked) + sum(
        (s.people - sum(n for _, _, i, n in out.picked if i == k)) * h for k, s in enumerate(sc.sites))
    for k, s in enumerate(sc.sites):
        got = [(t, n) for t, _, i, n in out.picked if i == k]
        got.append((h, s.people - sum(n for _, n in got)))
        at = drops[k]["t"] if k in drops else np.inf
        dry += sum(min(t, at) * n for t, n in got)
        helped += sum(n for t, n in got if t > at)
    people = sum(s.people for s in sc.sites)
    return {"seed": seed, "conditions": {"không tiếp tế": {"dry": before / people, "helped": 0.0},
                                         "một UAV chở hàng": {"dry": dry / people, "helped": helped}}}


def summarise(rows: list[dict], base: str, metrics, lower=LOWER) -> dict:
    """Trung bình từng điều kiện và so sánh ghép cặp với `base`; p đã hiệu chỉnh Holm trong từng thước đo."""
    from scipy.stats import wilcoxon

    out: dict = {"n": len(rows), "baseline": base, "conditions": {}}
    names = list(rows[0]["conditions"])
    for m in metrics:
        ps = []
        use = [r for r in rows if all(r["conditions"][c].get(m) is not None for c in names)]
        for c in names:
            x = [r["conditions"][c][m] for r in use]
            y = [r["conditions"][base][m] for r in use]
            d = [a - b for a, b in zip(x, y)]
            cell = {"mean": round(st.fmean(x), 3), "sd": round(st.stdev(x), 3)}
            if c != base:
                p = 1.0 if all(abs(v) < 1e-9 for v in d) else float(wilcoxon(x, y).pvalue)
                good = [(-v if m in lower else v) for v in d]
                boot = np.random.default_rng(0).choice(d, (4000, len(d))).mean(axis=1)
                ci = [round(float(q), 3) for q in np.quantile(boot, (.025, .975))]
                cell |= {"diff": round(st.fmean(d), 3), "ci": ci,
                         "wins": sum(v > 1e-9 for v in good), "losses": sum(v < -1e-9 for v in good), "p": p}
                ps.append((p, c))
            out["conditions"].setdefault(c, {})[m] = cell
        worst = 0.0
        for i, (p, c) in enumerate(sorted(ps)):
            worst = max(worst, min(1.0, p * (len(ps) - i)))
            out["conditions"][c][m]["p_holm"] = round(worst, 5)
    return out


def run_study(name: str, scenarios: int = 60, workers: int = 4) -> dict:
    seeds = list(range(FIRST_SEED, FIRST_SEED + scenarios))
    with ProcessPoolExecutor(workers) as pool:
        if name in STUDIES:
            rows, base, metrics = list(pool.map(_info_one, [name] * scenarios, seeds)), STUDIES[name][1], METRICS
        elif name == "xin-them":
            rows, base, metrics = list(pool.map(_fleet_one, seeds)), "đội hiện có", METRICS
        elif name == "bat-ngo":
            rows, base = list(pool.map(_robust_one, seeds)), "phương án thường, giữ nguyên phân công"
            metrics = ("saved", "tail", "wait")
        elif name == "tiep-te":
            rows, base, metrics = list(pool.map(_supply_one, seeds)), "không tiếp tế", ("dry", "helped")
        else:
            raise ValueError(f"Không có thí nghiệm {name}")
    out = summarise(rows, base, metrics, LOWER | {"dry"})
    if name == "bat-ngo":
        out["same"] = sum(r["same"] for r in rows)
        two = [{"conditions": {c: x for c, x in r["conditions"].items() if c.endswith("biến")}} for r in rows]
        out["rethink"] = summarise(two, "phương án thường, lập lại khi có biến", metrics)
    return out | {"study": name, "rows": rows}


ALL = (*STUDIES, "xin-them", "bat-ngo", "tiep-te")
