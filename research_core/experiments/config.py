"""Đọc cấu hình thí nghiệm từ YAML."""
from __future__ import annotations

from pathlib import Path

import yaml

from research_core.hazard.generator import ScenarioSpec

from .runner import SuiteConfig

CONFIG_DIR = Path(__file__).with_name("configs")


def load_suites(path: str | Path) -> list[SuiteConfig]:
    """Một file có `defaults` và danh sách `suites`; mỗi suite ghi đè lên defaults."""
    p = Path(path)
    if not p.exists():
        p = CONFIG_DIR / p.name
    doc = yaml.safe_load(p.read_text(encoding="utf-8"))
    base = doc.get("defaults", {})
    out = []
    for s in doc["suites"]:
        d = {**base, **s}
        sc = {**base.get("scenario", {}), **s.get("scenario", {})}
        if "vehicles" in sc:
            sc["vehicles"] = tuple(sc["vehicles"])
        d["scenario"] = ScenarioSpec(**sc)
        for k in ("presets",):
            if k in d:
                d[k] = tuple(d[k])
        out.append(SuiteConfig(**d))
    if len({s.name for s in out}) != len(out):
        raise ValueError("Tên suite bị trùng")
    return out
