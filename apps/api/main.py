"""API chỉ đọc. Mọi dữ liệu lấy từ thư mục artifact; API không gọi thuật toán."""
from __future__ import annotations

import gzip
import json
import os
import re
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, Response

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = Path(os.environ.get("RESCUE_ARTIFACTS", ROOT / "artifacts"))
GRAPHS = Path(os.environ.get("RESCUE_GRAPHS", ROOT / "data" / "graphs"))
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")

app = FastAPI(title="Rescue Routing API", version="1.0.0")
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(CORSMiddleware, allow_origins=os.environ.get("RESCUE_CORS", "http://localhost:3000").split(","),
                   allow_methods=["GET"])


def _read_gz(directory: Path, name: str) -> Response:
    if not SAFE_ID.match(name):
        raise HTTPException(400, "Mã không hợp lệ")
    path = directory / f"{name}.json.gz"
    if not path.is_file():
        raise HTTPException(404, f"Không tìm thấy {name}")
    return Response(gzip.decompress(path.read_bytes()), media_type="application/json")


def _read_json(path: Path, missing):
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else missing


@app.get("/api/runs")
def list_runs() -> list[dict]:
    return _read_json(ARTIFACTS / "runs" / "index.json", [])


@app.get("/api/runs/{run_id}")
def get_run(run_id: str) -> Response:
    return _read_gz(ARTIFACTS / "runs", run_id)


@app.get("/api/graphs/{graph_id}")
def get_graph(graph_id: str) -> Response:
    return _read_gz(GRAPHS, graph_id)


@app.get("/api/report")
def get_report() -> dict:
    return _read_json(ARTIFACTS / "report" / "report.json", {})


@app.get("/api/uav")
def get_uav() -> dict:
    return _read_json(ARTIFACTS / "uav" / "observations.json", {})


@app.get("/api/field")
def get_field() -> dict:
    return _read_json(ARTIFACTS / "field" / "summary.json", {})


@app.get("/api/uav/evaluation")
def get_uav_evaluation() -> dict:
    return _read_json(ARTIFACTS / "uav" / "evaluation.json", {})


@app.get("/api/uav/images/{name}")
def get_uav_image(name: str) -> FileResponse:
    path = ARTIFACTS / "uav" / "images" / name
    if not SAFE_ID.match(name) or not path.is_file():
        raise HTTPException(404, "Không tìm thấy ảnh")
    return FileResponse(path)
