/* Chạy lõi Python của đề tài ngay trong trình duyệt (Pyodide): dựng cảnh, mạng đường, hệ chuyên gia và đàn kiến.
   Cùng mã với bản chạy trên máy, không viết lại bằng JavaScript. Pyodide đòi worker dạng module, mà bộ đóng gói của
   Next tạo worker kiểu cũ, nên file này để nguyên trong public. */
import { loadPyodide } from "../py/pyodide.mjs";

const base = new URL("../py/", import.meta.url).href;
let ready;
async function open() {
  const [py, core] = await Promise.all([loadPyodide({ indexURL: base }), fetch(`${base}core.json`).then((r) => r.json())]);
  await py.loadPackage(core.wheels.map((w) => base + w), { messageCallback: () => {} });
  for (const [f, text] of Object.entries(core.files)) { const at = `/home/pyodide/${f}`; py.FS.mkdirTree(at.slice(0, at.lastIndexOf("/"))); py.FS.writeFile(at, text); }
  py.runPython(`
import json
from scripts import area

def serve(kind, args, rows, tiles, raster):
    a = json.loads(args)
    try:
        if kind == "place":
            with open("/tmp/rows.json", "wb") as f:
                f.write(rows.to_bytes())
            dem = area.GivenTiles({k: bytes(v) for k, v in tiles.to_py().items()})
            out = area.make_place(area.read_rows("/tmp/rows.json"), a["lat"], a["lon"], a["size"], a["name"], a["release"], a["id"], dem, raster.to_py() if raster else None)
        elif kind == "field":
            out = area.make_field(a["graph"], a["run"], a["options"])
        else:
            out = area.make_plan(a["graph"], a["options"], a["photos"], a["name"])
        return json.dumps({"done": out}, ensure_ascii=False)
    except area.AreaError as e:
        return json.dumps({"error": str(e), "known": True})
`);
  return py;
}
const python = () => (ready ??= open().catch((e) => { ready = undefined; throw e; }));

self.onmessage = async ({ data }) => {
  try {
    const py = await python(); if (data.do === "warm") return;
    self.postMessage({ step: data.do });
    self.postMessage(JSON.parse(py.globals.get("serve")(data.do, JSON.stringify(data.args), data.rows, data.tiles, data.raster)));
  } catch (e) { console.error(e); if (data.do !== "warm") self.postMessage({ error: String(e?.message ?? e), known: false }); }
};
