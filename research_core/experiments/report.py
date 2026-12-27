"""Tổng hợp thư mục runs thành report.json, TABLES.md và các hình cho luận văn.

Mọi con số trong báo cáo đều được tính từ file kết quả; không có giá trị nhập tay.
"""
from __future__ import annotations

import json
import re
import statistics as st
from collections import defaultdict
from pathlib import Path

from . import stats

LOWER = {"hv": False, "recovery95": True, "recovery99": True, "min_unserved": True}
LABEL = {
    "mmas_warm": "Khởi động ấm (đề xuất)", "mmas_plain": "MMAS chuẩn", "mmas_cold": "Giữ nghiệm, xóa pheromone (γ = 1)",
    "mmas_noreset": "Giữ nguyên pheromone (γ = 0)", "mmas_eta": "η-strategy", "mmas_binary": "Reset nhị phân",
    "nsga2": "NSGA-II", "scalarized": "Dijkstra chi phí gộp", "blend_first": "Trộn trước, affine sau",
}
METRIC = {"hv": "Hypervolume", "recovery95": "Vòng lặp đạt 95%", "recovery99": "Vòng lặp đạt 99%",
          "min_unserved": "Số điểm bỏ lại ít nhất"}


def _read(runs: Path) -> dict[str, list[dict]]:
    out = {}
    for p in sorted(runs.glob("*.jsonl")):
        rows = [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines()]
        stats.add_recovery(rows)
        out[p.stem] = rows
    return out


def _holm(items: list[dict]) -> None:
    """Hiệu chỉnh Holm trong một họ kiểm định."""
    order = sorted(items, key=lambda c: c["p"])
    running = 0.0
    for i, c in enumerate(order):
        running = max(running, min(1.0, c["p"] * (len(order) - i)))
        c["p_holm"] = running


def _curve(rows: list[dict], algo: str, key: str = "hv_history") -> list[float]:
    """Đường trung bình sau sự cố, chuẩn hóa theo hypervolume tốt nhất của từng mốc."""
    best: dict = defaultdict(float)
    for r in rows:
        for e, ep in enumerate(r["epochs"]):
            best[r["scenario"], e] = max(best[r["scenario"], e], ep["hv"])
    series = [[h / best[r["scenario"], e] for h in ep[key]]
              for r in rows if r["algorithm"] == algo for e, ep in enumerate(r["epochs"]) if e and best[r["scenario"], e]]
    return [round(st.fmean(x), 5) for x in zip(*series)]


def build_report(runs: Path, out: Path) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    suites = _read(runs)
    rep: dict = {"labels": LABEL, "metrics": METRIC, "suites": {}, "comparisons": {}}
    for name, rows in suites.items():
        meta = json.loads((runs / f"{name}.meta.json").read_text(encoding="utf-8"))
        table = stats.summary_table(rows)
        for t in table:
            if t["algorithm"] == "scalarized":  # chạy một lần, không lặp, nên không có chỉ số hồi phục
                t["recovery95"] = t["recovery99"] = None
        rep["suites"][name] = {"config": meta["config"], "table": table}
        algos = {r["algorithm"] for r in rows}
        pairs = [(b, "mmas_warm") for b in LABEL if b in algos and b != "mmas_warm"] if "mmas_warm" in algos else []
        if {"mmas_plain", "mmas_cold"} <= algos:
            pairs.append(("mmas_plain", "mmas_cold"))
        comps = [stats.compare(rows, b, t, m, LOWER[m]) for b, t in pairs for m in LOWER
                 if not (b == "scalarized" and m.startswith("recovery"))]
        _holm(comps)
        rep["comparisons"][name] = comps
    if "main" in suites:
        rep["curves"] = {a: _curve(suites["main"], a) for a in
                         ("mmas_warm", "mmas_plain", "mmas_cold", "mmas_noreset", "nsga2")}
    rep["studies"] = {p.stem.removeprefix("study-"): json.loads(p.read_text()) for p in sorted(runs.glob("study-*.json"))}
    rep["studies"] = _digest(rep["studies"])
    rep = _clean(rep)
    (out / "report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "TABLES.md").write_text(_markdown(rep), encoding="utf-8")
    try:
        _figures(rep, out)
    except ImportError:
        print("Chưa cài matplotlib nên bỏ qua phần hình (pip install -e '.[plot]')")
    print("đã ghi", out)
    return rep


def _clean(x):
    if isinstance(x, float):
        return float(f"{x:.6g}")
    if isinstance(x, dict):
        return {k: _clean(v) for k, v in x.items()}
    if isinstance(x, list | tuple):
        return [_clean(v) for v in x]
    return x


def _digest(s: dict) -> dict:
    out: dict = {}
    if "oracle" in s:
        by = defaultdict(list)
        for r in s["oracle"]:
            by[r["graph"]].append(r)
        out["oracle"] = [{
            "graph": g, "nodes": rs[0]["nodes"], "n": len(rs), "dirty_ratio": st.fmean(r["dirty_ratio"] for r in rs),
            **{f"{a}_{m}": st.fmean(r[a][m] for r in rs) for a in ("dijkstra", "dstar_lite") for m in ("expanded", "ms")},
        } for g, rs in sorted(by.items(), key=lambda kv: kv[1][0]["nodes"])]
    if "exact" in s:
        by = defaultdict(list)
        for r in s["exact"]:
            by[r["n"]].append(r)
        out["exact"] = [{"n_sites": n, "runs": len(rs), "gap_mean": st.fmean(r["gap_pct"] for r in rs),
                         "gap_max": max(r["gap_pct"] for r in rs), "exact_ms": st.fmean(r["exact_ms"] for r in rs),
                         "exact_ms_max": max(r["exact_ms"] for r in rs), "mmas_ms": st.fmean(r["mmas_ms"] for r in rs),
                         "front_found_pct": st.fmean(r["front_found_pct"] for r in rs)} for n, rs in sorted(by.items())]
    if "sensitivity" in s:
        by = defaultdict(list)
        for r in s["sensitivity"]:
            by[r["case"]].append(r)
        out["sensitivity"] = [{"case": c, "n": len(rs), **{m: st.fmean(r[m] for r in rs) for m in
                               ("time", "risk", "unserved", "served_overlap", "same_team")}} for c, rs in by.items()]
    if "vehicles" in s:
        out["vehicles"] = s["vehicles"]
    return out


def _p(x: float) -> str:
    return "< 0,001" if x < .001 else f"{x:.3f}".replace(".", ",")


def _f(x: float, d: int = 3) -> str:
    return f"{x:.{d}f}".replace(".", ",")


def _markdown(rep: dict) -> str:
    L = ["# Bảng số liệu thực nghiệm", "", "File này do lệnh `report` sinh tự động từ `runs/`. Không sửa tay.", ""]
    for name, s in rep["suites"].items():
        c = s["config"]
        sc = c["scenario"]
        L += [f"## {name}", "",
              f"Đồ thị `{sc['graph_id']}`, {sc['n_sites']} điểm, {len(sc['vehicles'])} đội, cường độ {sc['intensity']}, "
              f"{sc['n_events']} lần biến động, ngân sách {c['iterations']} vòng lặp, {c['scenarios']} kịch bản.", "",
              "| Thuật toán | Hypervolume | Vòng lặp đạt 95% | Vòng lặp đạt 99% | Bỏ lại ít nhất | ms |", "|---|---|---|---|---|---|"]
        for t in s["table"]:
            cell = lambda m, d, t=t: f"{_f(t[m][0], d)} ± {_f(t[m][1], d)}" if t[m] else "–"  # noqa: E731
            L.append(f"| {LABEL[t['algorithm']]} | {cell('hv', 4)} | {cell('recovery95', 1)} | {cell('recovery99', 1)} "
                     f"| {cell('min_unserved', 2)} | {cell('ms', 0)} |")
        L += ["", "| So sánh | Chỉ số | Đối chứng | Phương án | Thắng/Hòa/Thua | p | p (Holm) |", "|---|---|---|---|---|---|---|"]
        for k in rep["comparisons"][name]:
            L.append(f"| {LABEL[k['treatment']]} so với {LABEL[k['baseline']]} | {METRIC[k['metric']]} "
                     f"| {_f(k['baseline_mean'], 4)} | {_f(k['treatment_mean'], 4)} "
                     f"| {k['wins']}/{k['ties']}/{k['losses']} | {_p(k['p'])} | {_p(k['p_holm'])} |")
        L.append("")
    s = rep["studies"]
    if "oracle" in s:
        L += ["## Oracle: Dijkstra và D* Lite", "", "Chỉ tính phần cập nhật sau sự cố, cả hai đều chỉ tính lại cặp bẩn.", "",
              "| Đồ thị | Nút | Cặp bẩn | Nút mở rộng: Dijkstra | D* Lite | Thời gian (ms): Dijkstra | D* Lite |",
              "|---|---|---|---|---|---|---|"]
        L += [f"| {o['graph']} | {o['nodes']} | {_f(100 * o['dirty_ratio'], 1)}% | {o['dijkstra_expanded']:.0f} "
              f"| {o['dstar_lite_expanded']:.0f} | {o['dijkstra_ms']:.0f} | {o['dstar_lite_ms']:.0f} |" for o in s["oracle"]]
        L.append("")
    if "exact" in s:
        L += ["## K = 1: khoảng cách tới nghiệm tối ưu", "",
              "| Số điểm | Kịch bản | Khoảng cách HV trung bình (%) | Lớn nhất (%) | Tìm được trên mặt Pareto thật (%) "
              "| Chính xác (ms) | MMAS (ms) |", "|---|---|---|---|---|---|---|"]
        L += [f"| {o['n_sites']} | {o['runs']} | {_f(o['gap_mean'])} | {_f(o['gap_max'])} | {_f(o['front_found_pct'], 1)} "
              f"| {_f(o['exact_ms'], 1)} | {_f(o['mmas_ms'], 1)} |" for o in s["exact"]]
        L.append("")
    if "sensitivity" in s:
        L += ["## Độ nhạy của hệ số hệ chuyên gia (±30%)", "",
              "| Trường hợp | Phút | Rủi ro | Bỏ lại | Trùng điểm phục vụ | Trùng đội phụ trách |", "|---|---|---|---|---|---|"]
        L += [f"| {o['case']} | {_f(o['time'], 1)} | {_f(o['risk'])} | {_f(o['unserved'], 2)} "
              f"| {_f(100 * o['served_overlap'], 1)}% | {_f(100 * o['same_team'], 1)}% |" for o in s["sensitivity"]]
        L.append("")
    if "vehicles" in s:
        v = s["vehicles"]
        d = v["distinct_counts"]
        L += ["## Đóng góp 1: ba phương tiện, ba tuyến", "",
              f"Trên {v['pairs']} cặp (căn cứ, điểm) mà cả ba phương tiện đều tới được: "
              f"{d['1']} cặp chung một tuyến, {d['2']} cặp có hai tuyến, {d['3']} cặp có ba tuyến khác nhau.", ""]
    return "\n".join(L)


def _figures(rep: dict, out: Path) -> None:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    color = {"mmas_warm": "#257de0", "mmas_plain": "#f47230", "mmas_cold": "#00b894", "mmas_noreset": "#6a4ce2"}
    ink, muted, grid = "#191919", "#666666", "#e7e7e7"
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": grid, "axes.labelcolor": muted,
                         "xtick.color": muted, "ytick.color": muted, "axes.spines.top": False, "axes.spines.right": False,
                         "axes.grid": True, "grid.color": grid, "grid.linewidth": .6, "axes.axisbelow": True,
                         "text.color": ink, "figure.dpi": 200, "svg.hashsalt": "rescue"})

    def save(fig, name):
        fig.tight_layout()
        fig.savefig(out / f"{name}.png", metadata={"Software": None})
        plt.close(fig)

    if "curves" in rep:
        fig, ax = plt.subplots(figsize=(6.4, 3.6))
        for a in ("mmas_warm", "mmas_noreset", "mmas_cold", "mmas_plain"):
            y = [100 * v for v in rep["curves"][a]]
            ax.plot(range(len(y)), y, color=color[a], lw=2, label=LABEL[a])
        ax.axhline(95, color=muted, lw=.8, ls=(0, (4, 3)))
        ax.set(xlabel="Vòng lặp sau sự cố", ylabel="% hypervolume tốt nhất", ylim=(80, 100.5), xlim=(0, len(y) - 1))
        ax.text(len(y) - 1, 95.2, "ngưỡng 95%", ha="right", color=muted, fontsize=8)
        ax.legend(frameon=False, loc="lower right", fontsize=8)
        save(fig, "hinh-hoi-tu")

    budgets = [(rep["suites"][n]["config"]["iterations"], n) for n in rep["suites"] if re.fullmatch(r"budget-\d+|main", n)]
    if len(budgets) > 1:
        budgets.sort()
        fig, axes = plt.subplots(1, 2, figsize=(7.2, 3.3))
        for ax, metric, title in zip(axes, ("recovery95", "recovery99"), ("Đạt 95%", "Đạt 99%")):
            for a in ("mmas_warm", "mmas_noreset", "mmas_cold", "mmas_plain"):
                y = [next(t for t in rep["suites"][n]["table"] if t["algorithm"] == a)[metric][0] for _, n in budgets]
                ax.plot([b for b, _ in budgets], y, color=color[a], lw=2, marker="o", ms=5, label=LABEL[a])
            ax.set(xlabel="Ngân sách vòng lặp", ylabel="Vòng lặp hồi phục trung bình", title=title)
            ax.set_ylim(bottom=0)
        axes[0].legend(frameon=False, fontsize=7)
        save(fig, "hinh-ngan-sach")

    st_ = rep["studies"]
    if "oracle" in st_:
        fig, axes = plt.subplots(1, 2, figsize=(7.2, 3))
        for ax, m, title in zip(axes, ("expanded", "ms"), ("Số nút mở rộng", "Thời gian (ms)")):
            x = range(len(st_["oracle"]))
            for off, a, c, lab in ((-.19, "dijkstra", "#257de0", "Dijkstra"), (.19, "dstar_lite", "#f47230", "D* Lite")):
                bars = ax.bar([i + off for i in x], [o[f"{a}_{m}"] for o in st_["oracle"]], .36, color=c, label=lab)
                ax.bar_label(bars, fmt="{:,.0f}", fontsize=6, color=muted, padding=2)
            ax.set_xticks(list(x), [f"{o['nodes']} nút" for o in st_["oracle"]])
            ax.set_title(title, fontsize=9)
            ax.grid(axis="x", visible=False)
            ax.set_yscale("log")
            vals = [o[f"{a}_{m}"] for o in st_["oracle"] for a in ("dijkstra", "dstar_lite")]
            ax.set_ylim(min(vals) / 4, max(vals) * 3)
        axes[0].legend(frameon=False, fontsize=8, loc="upper left")
        save(fig, "hinh-oracle")
    if "exact" in st_:
        fig, ax = plt.subplots(figsize=(5, 3.2))
        x = [o["n_sites"] for o in st_["exact"]]
        ax.plot(x, [o["exact_ms"] for o in st_["exact"]], color="#257de0", lw=2, marker="o", label="Chính xác")
        ax.plot(x, [o["mmas_ms"] for o in st_["exact"]], color="#f47230", lw=2, marker="o", label="MMAS, 60 vòng lặp")
        ax.set(xlabel="Số điểm nạn nhân (K = 1)", ylabel="Thời gian (ms, thang log)", yscale="log", xticks=x)
        ax.legend(frameon=False, fontsize=8)
        save(fig, "hinh-chinh-xac")
    v = st_.get("vehicles", {})
    if "routes" in v:
        _vehicle_map(v, rep, plt, save)


def _vehicle_map(v: dict, rep: dict, plt, save) -> None:
    from research_core.domain.models import VEHICLES, VehicleType
    from research_core.hazard.generator import ScenarioSpec, generate

    from .runner import get_graph

    cfg = dict(rep["suites"]["main"]["config"]["scenario"]) if "main" in rep["suites"] else {
        "graph_id": "quangtri-medium", "time_budget_min": 70}
    cfg["vehicles"] = tuple(cfg.get("vehicles", ("heavy", "pickup", "motorbike", "boat")))
    graph = get_graph(cfg["graph_id"])
    sc = generate(graph, ScenarioSpec(**cfg), v["seed"])
    hazard: dict = {}
    for ev in sc.events:
        hazard.update(ev.changes)
    names = list(v["routes"])
    pts = [p for n in names for e in v["routes"][n]["edges"] for p in graph.edges[e].geometry]
    pad = .003
    box = (min(p[1] for p in pts) - pad, max(p[1] for p in pts) + pad,
           min(p[0] for p in pts) - pad, max(p[0] for p in pts) + pad)
    fig, axes = plt.subplots(1, 3, figsize=(7.4, 3.4))
    for ax, n, c in zip(axes, names, ("#257de0", "#f47230", "#00b894")):
        for i, e in enumerate(graph.edges):
            wet = i in hazard and not hazard[i].is_clear()
            ax.plot([p[1] for p in e.geometry], [p[0] for p in e.geometry], color="#dc3c3d" if wet else "#cfcfcf",
                    lw=.9 if wet else .5, zorder=2 if wet else 1)
        for e in v["routes"][n]["edges"]:
            g = graph.edges[e].geometry
            ax.plot([p[1] for p in g], [p[0] for p in g], color=c, lw=2.4, zorder=3, solid_capstyle="round")
        for node, mark in ((v["source"], "s"), (v["target"], "o")):
            ax.plot(graph.nodes[node][1], graph.nodes[node][0], mark, color="#191919", ms=5, zorder=4)
        t, r, _ = v["routes"][n]["metrics"]
        ax.set_title(f"{VEHICLES[VehicleType(n)].label}\n{_f(t, 1)} phút, rủi ro {_f(r, 2)}", fontsize=8.5)
        ax.set(xlim=box[:2], ylim=box[2:], xticks=[], yticks=[], aspect=1.04)
        ax.grid(False)
    fig.text(.5, .01, "Vuông: căn cứ. Tròn: điểm nạn nhân. Đỏ: đoạn có nguy cơ. Nền đường © OpenStreetMap contributors",
             ha="center", fontsize=6.5, color="#666666")
    save(fig, "hinh-ba-phuong-tien")
