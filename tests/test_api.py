import importlib

import pytest

pytest.importorskip("fastapi")
from fastapi.testclient import TestClient  # noqa: E402

from research_core.experiments.artifact import build_artifact, save_artifact  # noqa: E402
from research_core.experiments.runner import SuiteConfig  # noqa: E402


@pytest.fixture
def client(tmp_path, monkeypatch, graph, scenario, spec):
    art = build_artifact("demo", "Demo", SuiteConfig("t", spec, iterations=2), scenario, graph, ("mmas_warm",))
    save_artifact(art, tmp_path / "runs")
    graph.save(tmp_path / "graphs")
    monkeypatch.setenv("RESCUE_ARTIFACTS", str(tmp_path))
    monkeypatch.setenv("RESCUE_GRAPHS", str(tmp_path / "graphs"))
    import apps.api.main as main

    return TestClient(importlib.reload(main).app)


def test_read_endpoints(client, graph):
    assert client.get("/api/runs").json()[0]["id"] == "demo"
    run = client.get("/api/runs/demo").json()
    assert run["schema"] == 4 and 1 <= len(run["epochs"]) <= 4
    assert len(client.get(f"/api/graphs/{graph.id}").json()["nodes"]) == len(graph.nodes)
    assert client.get("/api/report").json() == {} == client.get("/api/uav").json()


def test_missing_and_unsafe(client):
    assert client.get("/api/runs/khong-co").status_code == 404
    assert client.get("/api/runs/..%2Findex").status_code in (400, 404)
    assert client.get("/api/uav/images/..%2F..%2Fpyproject.toml").status_code == 404


def test_api_is_read_only(client):
    assert all(set(m) == {"get"} for m in client.get("/openapi.json").json()["paths"].values())
