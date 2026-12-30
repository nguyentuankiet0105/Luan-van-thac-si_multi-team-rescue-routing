// So quét ưu tiên với cách chia luống của đội UAV (artifact ham-nghi) khi có 1 đến 6 UAV cùng bay. Chỉ tính phần bay cao, không tính phần bay thấp trong kiệt.
// Chạy: python scripts/scout/scenarios.py && node scripts/scout/fleet.mjs 2000 2040
// wait = quãng bay của mỗi UAV (m) mà một người phải chờ, tính trung bình, tới khi đã được thấy và có tuyến đường bộ đã quét, thông tới trạm.
import fs from "node:fs"; import zlib from "node:zlib"; import { scout } from "../../apps/web/lib/scene3d/scout.ts";
const read = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL(`../../${p}`, import.meta.url))));
const G = read("data/graphs/danang-hamnghi.json.gz"), run0 = read("artifacts/runs/ham-nghi.json.gz"), S = JSON.parse(fs.readFileSync("/tmp/scout-scenarios.json"));
const O = [108.2105, 16.0635], K = [106973.58, 110650], W = [-745, -690, 745, 695], R = 125, C = 6, STEP = 10, END = 30000;
const xy = ([lat, lon]) => ({ x: (lon - O[0]) * K[0], z: -(lat - O[1]) * K[1] }), nodes = G.nodes.map(xy);
const roads = G.edges.map((e) => { const g = e.geom.map(xy), d = [0]; for (let i = 1; i < g.length; i++) d.push(d[i - 1] + Math.hypot(g[i].x - g[i - 1].x, g[i].z - g[i - 1].z)); const h = d.at(-1) / 2; let i = 1; while (i < g.length - 1 && d[i] < h) i++; const t = (h - d[i - 1]) / (d[i] - d[i - 1] || 1); return { u: e.u, v: e.v, len: e.len, x: g[i - 1].x + (g[i].x - g[i - 1].x) * t, z: g[i - 1].z + (g[i].z - g[i - 1].z) * t }; });
const adj = G.nodes.map(() => []); roads.forEach((r, i) => { adj[r.u].push([r.v, i]); adj[r.v].push([r.u, i]); });
const nx = Math.ceil((W[2] - W[0]) / C), nz = Math.ceil((W[3] - W[1]) / C), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function fly(smart, n, s, shut) {
  const hit = new Uint8Array(nx * nz), ban = shut.map((l) => new Set(l)), ppl = new Map(s.sites); let seen = 0, full = NaN, wait = 0, last = NaN;
  const at = (q) => { const i = Math.floor((q.x - W[0]) / C), j = Math.floor((q.z - W[1]) / C); return i < 0 || j < 0 || i >= nx || j >= nz ? 1 : hit[j * nx + i]; };
  const base = nodes[s.stations[0]], uavs = Array.from({ length: n }, (_, i) => ({ x: base.x, z: base.z, path: [], lanes: smart ? [] : run0.fleet.fleets[n - 1].uavs[i].sweep.map((l) => l.map(xy)) }));
  const reach = (known) => { const all = new Set(); for (const b of ban) { const m = new Set(s.stations), t = [...s.stations]; while (t.length) for (const [q, id] of adj[t.pop()]) if (!b.has(id) && !m.has(q) && (!known || at(roads[id]))) { m.add(q); t.push(q); } m.forEach((x) => all.add(x)); } return all; };
  const truth = reach(false), sites = s.sites.filter(([q]) => truth.has(q)), need = sites.reduce((a, b) => a + b[1], 0);
  const known = { roads, nodes, stations: s.stations, seenRoad: (i) => !!at(roads[i]), seenNode: (i) => !!at(nodes[i]), shut: (i) => ban.every((b) => b.has(i)), people: (i) => (at(nodes[i]) ? ppl.get(i) ?? 0 : 0) };
  const gap = (p) => { let b = 1e12, o; for (let x = W[0] + 12; x < W[2]; x += 24) for (let z = W[1] + 12; z < W[3]; z += 24) if (!at({ x, z })) { const d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < b) { b = d; o = { x, z }; } } return o; };
  for (let flown = 0; flown < END; flown += STEP) {
    for (const p of uavs) { const cx = (p.x - W[0]) / C, cz = (p.z - W[1]) / C, q = R / C; for (let j = Math.max(0, Math.floor(cz - q)); j <= Math.min(nz - 1, cz + q); j++) for (let i = Math.max(0, Math.floor(cx - q)); i <= Math.min(nx - 1, cx + q); i++) if (!hit[j * nx + i] && (i - cx) ** 2 + (j - cz) ** 2 < q * q) { hit[j * nx + i] = 1; seen++; } }
    if (flown % 50 === 0 && !(last >= 0)) { const k = reach(true), ok = sites.reduce((a, [q, m]) => a + (at(nodes[q]) && k.has(q) ? m : 0), 0); wait += 50 * (1 - ok / need); if (ok === need) last = flown; }
    if (seen / (nx * nz) > 0.96) { full = flown; break; }
    uavs.forEach((p, i) => {
      if (!p.path.length) {
        const goal = smart ? scout(known, [p], 120, uavs.flatMap((o, k) => (k !== i && o.path.length ? [o.path.at(-1)] : [])))[0] : null, lane = p.lanes.shift();
        if (goal) p.path = [goal]; else if (lane) p.path = far(p, lane[1]) < far(p, lane[0]) ? lane.reverse() : lane; else { const g = gap(p); if (g) p.path = [g]; }
      }
      const to = p.path[0]; if (!to) return; const l = far(p, to) || 1, m = Math.min(STEP, l); p.x += ((to.x - p.x) / l) * m; p.z += ((to.z - p.z) / l) * m; if (l <= STEP) p.path.shift();
    });
  }
  return { wait, full };
}
const [lo, hi] = process.argv.slice(2).map(Number), mean = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length), list = S.filter((s) => s.seed >= lo && s.seed < hi);
for (const n of [1, 2, 3, 4, 6]) {
  const [a, b] = [false, true].map((m) => list.map((s) => fly(m, n, s, s.shut[0])));
  const col = (k) => `${k} ${mean(a.map((x) => x[k]))} -> ${mean(b.map((x) => x[k]))}`;
  console.log(`${n} UAV:`, ["wait", "full"].map(col).join(", "), "| wait tốt hơn", b.filter((x, i) => x.wait < a[i].wait).length, "/", list.length);
}
