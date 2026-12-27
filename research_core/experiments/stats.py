"""Chỉ số hồi phục và kiểm định Wilcoxon signed-rank trên các kịch bản ghép cặp."""
from __future__ import annotations

import statistics as st
from collections import defaultdict

from scipy.stats import wilcoxon


def add_recovery(rows: list[dict], thresholds=(0.95, 0.99)) -> None:
    """Số vòng lặp để đạt ngưỡng (vd 95%) hypervolume tốt nhất mà bất kỳ thuật toán nào đạt được tại mốc đó.

    0 nghĩa là đạt ngay khi khởi động; không đạt trong ngân sách thì ghi ngân sách + 1 (bị chặn trên).
    """
    best: dict = defaultdict(float)
    for r in rows:
        for e, ep in enumerate(r["epochs"]):
            key = (r["suite"], r["scenario"], e)
            best[key] = max(best[key], ep["hv"])
    for r in rows:
        for e, ep in enumerate(r["epochs"]):
            target = best[(r["suite"], r["scenario"], e)]
            for th in thresholds:
                hit = next((i for i, h in enumerate(ep["hv_history"]) if h >= th * target - 1e-9), None)
                ep[f"recovery{round(th * 100)}"] = r["iterations"] + 1 if hit is None else hit
                ep[f"reached{round(th * 100)}"] = hit is not None


def per_scenario(rows: list[dict], metric: str) -> dict[str, dict[str, float]]:
    """{thuật toán: {kịch bản: trung bình qua các mốc SAU sự cố}}. Mốc ban đầu không tính."""
    out: dict = defaultdict(dict)
    for r in rows:
        eps = r["epochs"][1:] or r["epochs"]
        out[r["algorithm"]][r["scenario"]] = st.fmean(float(e[metric]) for e in eps)
    return out


def compare(rows: list[dict], baseline: str, treatment: str, metric: str, lower_is_better: bool) -> dict:
    data = per_scenario(rows, metric)
    keys = sorted(set(data[baseline]) & set(data[treatment]))
    if not keys:
        raise ValueError(f"Không có kịch bản chung giữa {baseline} và {treatment}")
    a = [data[baseline][k] for k in keys]
    b = [data[treatment][k] for k in keys]
    diff = [y - x for x, y in zip(a, b)]
    p = 1.0 if all(abs(d) < 1e-12 for d in diff) else float(wilcoxon(a, b).pvalue)
    better = sum((d < -1e-12) if lower_is_better else (d > 1e-12) for d in diff)
    worse = sum((d > 1e-12) if lower_is_better else (d < -1e-12) for d in diff)
    return {
        "metric": metric, "n": len(keys), "baseline": baseline, "treatment": treatment,
        "baseline_mean": st.fmean(a), "baseline_sd": st.stdev(a) if len(a) > 1 else 0.0,
        "treatment_mean": st.fmean(b), "treatment_sd": st.stdev(b) if len(b) > 1 else 0.0,
        "wins": better, "losses": worse, "ties": len(keys) - better - worse, "p": p,
    }


def summary_table(rows: list[dict]) -> list[dict]:
    metrics = [m for m in ("hv", "recovery95", "recovery99", "spread", "min_unserved", "ms", "violations")]
    out = []
    data = {m: per_scenario([r for r in rows if r["epochs"][0].get(m) is not None], m) for m in metrics}
    for algo in dict.fromkeys(r["algorithm"] for r in rows):
        row: dict = {"algorithm": algo, "n": len(data["hv"][algo])}
        for m in metrics:
            vals = list(data[m].get(algo, {}).values())
            row[m] = [st.fmean(vals), st.stdev(vals) if len(vals) > 1 else 0.0] if vals else None
        out.append(row)
    return out
