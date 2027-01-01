"""Dòng lệnh của lõi nghiên cứu: python -m research_core.experiments.cli <lệnh> --help"""
from __future__ import annotations

import argparse
import json
import platform
import time
from dataclasses import asdict
from pathlib import Path

from research_core.hazard.generator import ScenarioSpec, generate

from . import stats, studies
from .artifact import build_artifact, save_artifact
from .config import load_suites
from .runner import PRESETS, SuiteConfig, get_graph, run_suite

ROOT = Path(__file__).resolve().parents[2]
METRICS = {"hv": False, "recovery95": True, "recovery99": True, "spread": False, "min_unserved": True}


def _load(runs: str, suite: str) -> list[dict]:
    path = Path(runs) / f"{suite}.jsonl"
    rows = [json.loads(x) for x in path.read_text(encoding="utf-8").splitlines()]
    stats.add_recovery(rows)
    return rows


def cmd_suite(a) -> None:
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for cfg in load_suites(a.config):
        if a.only and cfg.name not in a.only:
            continue
        t0 = time.time()
        rows = run_suite(cfg, a.workers)
        (out / f"{cfg.name}.jsonl").write_text("".join(json.dumps(r) + "\n" for r in rows), encoding="utf-8")
        meta = {"config": asdict(cfg), "python": platform.python_version(), "seconds": round(time.time() - t0, 1)}
        (out / f"{cfg.name}.meta.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"{cfg.name}: {len(rows)} lượt chạy, {meta['seconds']} s", flush=True)


def _print_compare(c: dict) -> None:
    print(f"{c['metric']:13} n={c['n']}  {c['baseline']}={c['baseline_mean']:.4f}±{c['baseline_sd']:.4f}  "
          f"{c['treatment']}={c['treatment_mean']:.4f}±{c['treatment_sd']:.4f}  "
          f"thắng/hòa/thua={c['wins']}/{c['ties']}/{c['losses']}  p={c['p']:.4g}")


def cmd_wilcoxon(a) -> None:
    rows = _load(a.runs, a.suite)
    for m in a.metric or METRICS:
        _print_compare(stats.compare(rows, a.baseline, a.treatment, m, METRICS[m]))


def cmd_recovery(a) -> None:
    rows = _load(a.runs, a.suite)
    for m in ("recovery95", "recovery99"):
        _print_compare(stats.compare(rows, a.baseline, a.treatment, m, True))


def cmd_summary(a) -> None:
    for r in stats.summary_table(_load(a.runs, a.suite)):
        cells = [f"{k}={v[0]:.4g}±{v[1]:.2g}" for k, v in r.items() if isinstance(v, list)]
        print(f"{r['algorithm']:14}", *cells)


def cmd_studies(a) -> None:
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    def dump(name, data):
        (out / f"study-{name}.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
        print("đã ghi", name, flush=True)

    base = ScenarioSpec("danang-medium", time_budget_min=70)
    if "oracle" in a.which:
        dump("oracle", studies.oracle_benchmark(
            [ScenarioSpec(g) for g in ("danang-small", "danang-medium", "danang-large")], a.scenarios // 3))
    if "exact" in a.which:
        spec = ScenarioSpec("danang-medium", vehicles=("pickup",), time_budget_min=100, n_events=0)
        dump("exact", studies.exact_gap(spec, (6, 8, 10, 12, 14), a.scenarios, 60, a.workers))
    if "sensitivity" in a.which:
        dump("sensitivity", studies.sensitivity(base, a.scenarios, 60, a.workers))
    if "vehicles" in a.which:
        dump("vehicles", studies.vehicle_routes(base, range(a.scenarios)))


def cmd_field(a) -> None:
    """Thực nghiệm cho các chế độ diễn tập thực địa, không thuộc bộ n = 30 của luận văn."""
    from .field_studies import ALL, run_study

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for name in a.which or ALL:
        t0 = time.time()
        got = run_study(name, a.scenarios, a.workers)
        (out / f"{name}.json").write_text(json.dumps(got, ensure_ascii=False), encoding="utf-8")
        short = out / "summary.json"  # bản gọn cho web, không kèm từng kịch bản
        kept = json.loads(short.read_text(encoding="utf-8")) if short.exists() else {}
        kept[name] = {k: v for k, v in got.items() if k != "rows"}
        short.write_text(json.dumps(kept, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"\n{name}: {a.scenarios} kịch bản, {time.time() - t0:.0f} s, so với \"{got['baseline']}\"")
        for cond, cells in got["conditions"].items():
            text = [f"{m}={c['mean']:.1f}" + (f" ({c['diff']:+.1f}, p={c['p_holm']:.3g})" if "diff" in c else "")
                    for m, c in cells.items()]
            print(f"  {cond:44}", "  ".join(text), flush=True)


def cmd_plan(a) -> None:
    """Lập kế hoạch cho một kịch bản và xuất artifact cho web."""
    graph = get_graph(a.graph)
    spec = ScenarioSpec(a.graph, a.sites, tuple(a.vehicles), a.intensity, a.events, a.event_gap,
                        a.time_budget, a.reopen, a.incidents)
    sc = generate(graph, spec, a.seed)
    if a.uav:
        from research_core.uav.pipeline import merge_observations

        sc = merge_observations(sc, graph, json.loads(Path(a.uav).read_text(encoding="utf-8")))
    cfg = SuiteConfig("plan", spec, iterations=a.iterations, algo_seed=a.algo_seed)
    art = build_artifact(a.id or sc.id, a.title or sc.id, cfg, sc, graph, tuple(a.algorithms), a.note)
    print("đã ghi", save_artifact(art, Path(a.out)))


def cmd_uav(a) -> None:
    """Nhận diện trên ảnh UAV rồi gắn kết quả vào mạng đường."""
    from research_core.uav.detector import YoloDetector
    from research_core.uav.pipeline import observe, simulate_poses

    graph = get_graph(a.graph)
    images = sorted(p for p in Path(a.images).iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    if not images:
        raise SystemExit(f"Không có ảnh trong {a.images}")
    sc = generate(graph, ScenarioSpec(a.graph, a.sites, n_events=a.events, incidents=a.incidents), a.seed)
    poses = simulate_poses(graph, sc, len(images), a.seed, a.altitude)
    obs = observe(graph, images[: len(poses)], poses, YoloDetector(a.weights, a.road_conf), a.t_sim)
    truth = Path(a.images) / "truth.json"  # nhãn người gán, chỉ để đối chiếu, không đi vào kế hoạch
    if truth.is_file():
        for name, x in json.loads(truth.read_text(encoding="utf-8")).items():
            for i in obs["images"]:
                if i["file"] == name:
                    i["truth"] = x
    obs |= {"model": Path(a.weights).stem, "source": a.source}
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(obs, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    n = sum(len(i["detections"]) for i in obs["images"])
    print(f"{len(obs['images'])} ảnh, {n} phát hiện, {len(obs['debris'])} đoạn đường có đất đá → {out}")


def cmd_report(a) -> None:
    from .report import build_report

    build_report(Path(a.runs), Path(a.out))


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="rescue")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("suite", help="chạy bộ thực nghiệm từ file YAML")
    p.add_argument("--config", default="thesis.yaml")
    p.add_argument("--out", default="runs")
    p.add_argument("--only", nargs="*", help="chỉ chạy các suite này")
    p.add_argument("--workers", type=int, default=4)
    p.set_defaults(fn=cmd_suite)

    for name, fn, h in (("wilcoxon", cmd_wilcoxon, "kiểm định ghép cặp"),
                        ("recovery", cmd_recovery, "số vòng lặp hồi phục")):
        p = sub.add_parser(name, help=h)
        p.add_argument("--runs", default="runs")
        p.add_argument("--suite", default="main")
        p.add_argument("--baseline", default="mmas_plain")
        p.add_argument("--treatment", default="mmas_warm")
        if name == "wilcoxon":
            p.add_argument("--metric", nargs="*", choices=list(METRICS))
        p.set_defaults(fn=fn)

    p = sub.add_parser("summary", help="bảng trung bình ± độ lệch chuẩn")
    p.add_argument("--runs", default="runs")
    p.add_argument("--suite", default="main")
    p.set_defaults(fn=cmd_summary)

    p = sub.add_parser("studies", help="thí nghiệm oracle, nghiệm chính xác, độ nhạy, ba phương tiện")
    p.add_argument("which", nargs="*", default=["oracle", "exact", "sensitivity", "vehicles"])
    p.add_argument("--out", default="runs")
    p.add_argument("--scenarios", type=int, default=30)
    p.add_argument("--workers", type=int, default=4)
    p.set_defaults(fn=cmd_studies)

    p = sub.add_parser("field", help="thực nghiệm diễn tập thực địa: UAV, ưu tiên, bất ngờ, xin thêm xe")
    p.add_argument("which", nargs="*", help="bỏ trống là chạy hết")
    p.add_argument("--out", default=str(ROOT / "artifacts" / "field"))
    p.add_argument("--scenarios", type=int, default=60)
    p.add_argument("--workers", type=int, default=4)
    p.set_defaults(fn=cmd_field)

    p = sub.add_parser("plan", help="lập kế hoạch cho một kịch bản, xuất artifact cho web")
    p.add_argument("--graph", default="danang-medium")
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--algo-seed", type=int, default=1)
    p.add_argument("--sites", type=int, default=24)
    p.add_argument("--vehicles", nargs="+", default=["heavy", "pickup", "motorbike", "boat"])
    p.add_argument("--intensity", choices=["low", "medium", "high"], default="medium")
    p.add_argument("--events", type=int, default=4)
    p.add_argument("--event-gap", type=float, default=12, help="số phút giữa hai sự cố")
    p.add_argument("--time-budget", type=float, default=70)
    p.add_argument("--iterations", type=int, default=60)
    p.add_argument("--reopen", action="store_true")
    p.add_argument("--incidents", type=int, default=0,
                   help="số sự cố mỗi loại: cây đổ, sập công trình, cháy, rò điện")
    p.add_argument("--uav", help="file observations.json do tầng UAV sinh ra")
    p.add_argument("--algorithms", nargs="+", choices=[x for x in PRESETS if x.startswith("mmas")],
                   default=["mmas_warm", "mmas_plain"])
    p.add_argument("--id")
    p.add_argument("--title")
    p.add_argument("--note", default="")
    p.add_argument("--out", default=str(ROOT / "artifacts" / "runs"))
    p.set_defaults(fn=cmd_plan)

    p = sub.add_parser("uav", help="nhận diện YOLO trên ảnh UAV, xuất observations.json (extra [uav])")
    p.add_argument("--images", default=str(ROOT / "artifacts" / "uav" / "images"))
    p.add_argument("--graph", default="danang-hamnghi")
    p.add_argument("--seed", type=int, default=11, help="seed của kịch bản mà ảnh được đặt vào")
    p.add_argument("--sites", type=int, default=16, help="số điểm nạn nhân của kịch bản đó")
    p.add_argument("--events", type=int, default=2)
    p.add_argument("--incidents", type=int, default=3)
    p.add_argument("--weights", default=str(ROOT / "models" / "rescuenet-yolov8n-seg.pt"))
    p.add_argument("--road-conf", type=float, default=0.1, help="ngưỡng tin cậy của hai lớp mặt đường")
    p.add_argument("--source", default="Ảnh và nhãn: RescueNet (Rahnemoonfar, Chowdhury, Murphy, 2023), CC0.")
    p.add_argument("--altitude", type=float, default=55,
                   help="độ cao bay; RescueNet không công bố, 55 m là ước lượng từ chiều dài ô tô trong ảnh")
    p.add_argument("--t-sim", type=float, default=0)
    p.add_argument("--out", default=str(ROOT / "artifacts" / "uav" / "observations.json"))
    p.set_defaults(fn=cmd_uav)

    p = sub.add_parser("report", help="tổng hợp bảng và hình từ thư mục runs")
    p.add_argument("--runs", default="runs")
    p.add_argument("--out", default=str(ROOT / "artifacts" / "report"))
    p.set_defaults(fn=cmd_report)

    a = ap.parse_args(argv)
    a.fn(a)


if __name__ == "__main__":
    main()
