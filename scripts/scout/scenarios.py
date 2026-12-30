"""Sinh kịch bản để đo cách quét ưu tiên. Seed 1000-1014 dùng để chỉnh tham số, 2000-2039 chỉ dùng để đo."""
import json
from pathlib import Path

from research_core.domain.models import EdgeState
from research_core.experiments.runner import get_graph
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.roadgraph.passability import PassabilityLayer

g = get_graph("danang-hamnghi")
out = []
for seed in [*range(1000, 1015), *range(2000, 2040)]:
    spec = ScenarioSpec(g.id, n_sites=16, n_events=2, event_gap_min=15, time_budget_min=65, incidents=3)
    sc = generate(g, spec, seed)
    layer = PassabilityLayer(g, sorted({t.vehicle for t in sc.teams}))
    land = [v for v in layer.vehicles if v.value != "boat"]
    steps = []
    for ev in sc.events:
        layer.apply(ev.changes)
        steps.append([[e for e in range(len(g.edges)) if layer.state[v][e] == EdgeState.BLOCKED] for v in land])
    out.append({"seed": seed, "stations": list(sc.stations), "sites": [[s.node, s.people] for s in sc.sites],
                "shut": [steps[0], steps[-1]]})
Path("/tmp/scout-scenarios.json").write_text(json.dumps(out))
