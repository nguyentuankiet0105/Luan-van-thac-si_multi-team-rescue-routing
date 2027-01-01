// Gói mã Python của lõi cùng Pyodide vào public/py, để trình duyệt tự dựng địa bàn mới mà không cần máy chủ.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
const root = new URL("../../../", import.meta.url), web = new URL("../", import.meta.url), out = new URL("public/py/", web);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) cpSync(new URL(`node_modules/pyodide/${f}`, web), new URL(f, out));
const wheels = readdirSync(new URL("vendor/py/", web)).filter((f) => f.endsWith(".whl"));
for (const f of wheels) cpSync(new URL(`vendor/py/${f}`, web), new URL(f, out));
const files = Object.fromEntries(readdirSync(new URL("research_core/", root), { recursive: true }).map((f) => `research_core/${f.replaceAll("\\", "/")}`)
  .concat("scripts/area.py", "scripts/build_scene3d.py", "scripts/satellite.py").filter((f) => /\.(py|yaml)$/.test(f)).sort().map((f) => [f, readFileSync(new URL(f, root), "utf8")]));
writeFileSync(new URL("core.json", out), JSON.stringify({ wheels, files }));
