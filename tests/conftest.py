import numpy as np
import pytest

from research_core.experiments.runner import build_instances
from research_core.hazard.generator import ScenarioSpec, generate
from research_core.objectives.instance import TaskInstance
from research_core.roadgraph.synthetic import synthetic_graph


@pytest.fixture(scope="session")
def graph():
    return synthetic_graph(9, 9, 3)


@pytest.fixture(scope="session")
def spec(graph):
    return ScenarioSpec(graph.id, n_sites=12, time_budget_min=60, n_events=3)


@pytest.fixture(scope="session")
def scenario(graph, spec):
    return generate(graph, spec, 5)


@pytest.fixture(scope="session")
def instances(graph, scenario):
    return build_instances(graph, scenario)[0]


@pytest.fixture
def rng():
    return np.random.default_rng(0)


@pytest.fixture
def toy():
    """Một đội, ba điểm trên trục thẳng 0-1-2-3; chi phí bằng khoảng cách."""
    d = [[abs(i - j) * 10.0 for j in range(4)] for i in range(4)]
    r = [[abs(i - j) * 0.1 for j in range(4)] for i in range(4)]
    return TaskInstance(("pickup",), {"pickup": d}, {"pickup": r}, {"pickup": d}, [1.0] * 3, [33.0], [1000.0])
