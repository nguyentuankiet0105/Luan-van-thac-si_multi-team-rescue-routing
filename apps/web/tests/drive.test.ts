import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import type { Graph, Run } from "../lib/types.ts";
import type { SceneData } from "../lib/scene3d/types.ts";

registerHooks({ resolve: (s, c, next) => { try { return next(s, c); } catch (e) { if (s.startsWith(".") && !s.endsWith(".ts")) return next(`${s}.ts`, c); throw e; } } });
const { buildTracks } = await import("../lib/sim.ts"), { BODY, Planner, SLOW, boardSecs, paceOf, norm } = await import("../lib/scene3d/drive.ts");
const root = new URL("../../../", import.meta.url), json = (p: string) => JSON.parse((p.endsWith(".gz") ? gunzipSync(readFileSync(new URL(p, root))) : readFileSync(new URL(p, root))).toString());
const run = json("artifacts/runs/ham-nghi.json.gz") as Run, graph = json(`data/graphs/${run.graph}.json.gz`) as Graph, scene = json("apps/web/public/scene3d/ham-nghi.json") as SceneData;

const { origin: [ox, oy], k: [kx, ky], window: [x0, , , top] } = scene.meta, vec = ([a, b]: number[]): [number, number] => [(b - ox) * kx, -(a - oy) * ky];
const W = Math.ceil((scene.meta.window[2] - x0) / 2), H = Math.ceil((top - scene.meta.window[1]) / 2), grid = new Uint8Array(W * H).fill(1);
/** Tô một vùng lên lưới 2 m theo luật chẵn lẻ, như canvas trong ScanField. */
function fill(rings: number[][], v: number) {
  const ys = rings[0].filter((_, i) => i % 2).map((y) => (top - y / 10) / 2);
  for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= Math.min(H - 1, Math.max(...ys)); j++) {
    const cut: number[] = []; for (const r of rings) for (let i = 0; i < r.length; i += 2) { const q = (i + 2) % r.length, ya = (top - r[i + 1] / 10) / 2, yb = (top - r[q + 1] / 10) / 2; if (ya > j + 0.5 !== yb > j + 0.5) cut.push(((r[i] + ((r[q] - r[i]) * (j + 0.5 - ya)) / (yb - ya)) / 10 - x0) / 2); }
    cut.sort((a, b) => a - b); for (let c = 0; c + 1 < cut.length; c += 2) for (let i = Math.max(0, Math.ceil(cut[c] - 0.5)); i <= Math.min(W - 1, cut[c + 1] - 0.5); i++) grid[j * W + i] = v;
  }
}
scene.water.forEach((p) => fill(p, 2)); scene.road.forEach((p) => fill(p, 0)); scene.buildings.forEach((b) => fill([b[5]], 2));
const ground = (x: number, z: number) => { const i = Math.floor((x - x0) / 2), j = Math.floor((z + top) / 2); return (i < 0 || j < 0 || i >= W || j >= H ? 1 : grid[j * W + i]) as 0 | 1 | 2; };
const planner = new Planner({ ground, roads: graph.edges.map((e) => ({ u: e.u, v: e.v, width: e.width, pts: e.geom.map(vec) })) });
const last: { x: number; z: number; yaw: number }[] = [];
const all = run.epochs.flatMap((e, i) => { const next = run.epochs[i + 1], cut = next ? next.t - e.t : 1e9; return buildTracks(run, graph, e, e.algorithms[run.algorithms[0]].plans[0]).map((track, k) => {
  const v = run.teams[k].vehicle, was = last[k], m = planner.plan(track, vec(track.path[0]), v, (id, x) => paceOf(run, graph, e, id, x), cut, was); last[k] = m.at(cut);
  return { i, k, v, cut, track, m, was };
}); });

test("hệ số chậm của từng luật khớp với rules.yaml", () => {
  const text = readFileSync(new URL("research_core/expert/rules.yaml", root), "utf8"), found: Record<string, number> = {};
  for (const b of text.split(/\n {2}- id: /).slice(1)) { const f = /speed: ([\d.]+)/.exec(b); if (f && +f[1] < 1) found[b.slice(0, 3)] = +f[1]; }
  assert.deepEqual(found, SLOW);
});
test("chặng của thuật toán dài hơn chạy đều một chút, vì có tăng giảm tốc và vào cua", () => {
  for (const e of run.epochs) for (const [key, leg] of Object.entries(e.legs)) { const v = key.split(":")[0]; if (v === "boat") continue; const t = leg.p.reduce((n, c) => n + (graph.edges[Math.abs(c) - 1].len * 0.06) / paceOf(run, graph, e, Math.abs(c) - 1, v).kmh, 0); assert.ok(leg.t > t - 0.02 && leg.t < t + 0.15 + 0.25 * leg.p.length, `${key}: ${t} so với ${leg.t}`); }
});
test("khổ xe và giờ lên xuống khớp với lõi", () => {
  const text = readFileSync(new URL("research_core/roadgraph/motion.py", root), "utf8"), near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.08, `${what}: ${a} và ${b}`);
  for (const [, name, args] of text.matchAll(/VehicleType\.(\w+): Body\(([^)]*)\)/g)) {
    const b = BODY[name.toLowerCase()], [len, wide, base, reach, back, crawl, accel, brake, grip] = args.split(",").map(Number);
    near(b.len, len * 1.25, `${name} dài`); near(b.wide, wide * 1.25, `${name} rộng`); near(b.base, base * 1.25, `${name} trục`); near(b.reach, reach * 1.25, `${name} bán kính`);
    assert.deepEqual([b.back, b.crawl, b.accel, b.brake, b.grip], [back, crawl, accel, brake, grip]);
  }
  const [, one, each] = /BOARD_S, EACH_S = ([\d.]+), ([\d.]+)/.exec(text)!; assert.equal(boardSecs(3), +one + 3 * +each);
});
test("lịch của thuật toán có đủ giờ cho lùi, quay đầu và lên xuống xe", () => {
  const lack = run.teams.map((_, k) => all.filter((x) => x.k === k).reduce((n, x) => n + x.m.short, 0)); assert.ok(Math.max(...lack) < 3, `thiếu ${lack.map((x) => x.toFixed(1))} phút`);
});
/** In mọi chỗ sai rồi mới báo, để thấy hết trong một lần chạy. */
const none = (bad: string[]) => assert.equal(bad.length, 0, `${bad.length} chỗ: ${bad.slice(0, 12).join("; ")}`);
test("giờ không lùi, xe không nhảy chỗ và không xoay tại chỗ", () => {
  const bad: string[] = [];
  for (const { i, k, v, m } of all) for (let q = 1; q < m.list.length; q++) {
    const a = m.list[q - 1], b = m.list[q], ds = Math.hypot(b.x - a.x, b.z - a.z), at = `mốc ${i} đội ${k} (${v}) phút ${b.t.toFixed(2)}`; if (b.t < a.t - 1e-9) bad.push(`${at}: giờ lùi`); if (ds >= 4) bad.push(`${at}: nhảy ${ds.toFixed(1)} m`);
    if (a.t > 0 && v !== "boat" && Math.abs(norm(b.yaw - a.yaw)) > 0.5) bad.push(`${at}: xoay ${norm(b.yaw - a.yaw).toFixed(2)} rad trong ${ds.toFixed(2)} m, ${a.mode} ${a.gear} -> ${b.mode} ${b.gear}`);
  }
  none(bad);
});
test("tới mọi điểm dừng đúng giờ của thuật toán", () => {
  for (const { track, m, k, i } of all) track.stops.forEach((s) => { if (!s.leg.p.length) return; const c = s.leg.p.at(-1)!, e = graph.edges[Math.abs(c) - 1], [x, z] = vec(graph.nodes[c > 0 ? e.v : e.u]), p = m.at(s.arrive); assert.ok(Math.hypot(p.x - x, p.z - z) < 4, `mốc ${i} đội ${k}: cách ${Math.hypot(p.x - x, p.z - z).toFixed(1)} m`); });
});
test("sang mốc mới xe đi tiếp từ đúng chỗ đang đứng", () => {
  for (const { i, k, v, was, m } of all) if (was) { const d = Math.hypot(was.x - m.list[0].x, was.z - m.list[0].z); assert.ok(d < 3, `mốc ${i} đội ${k} (${v}) lệch ${d.toFixed(1)} m`); }
});
test("xe hạng nặng không quay vòng trong kiệt hẹp", () => {
  for (const { v, m } of all) if (v === "heavy") for (const t of m.turns) if (t.kind === "arcs") { const p = m.at((t.t0 + t.t1) / 2); assert.ok(graph.edges[p.edge].width >= 6, `quay tại chỗ trên đường rộng ${graph.edges[p.edge].width} m`); }
});
test("kịch bản và mạng đường khác vẫn lập được chuyển động", () => {
  for (const id of ["truc-chinh-mo-lai", "thanh-pho-nang"]) {
    const r = json(`artifacts/runs/${id}.json.gz`) as Run, g = json(`data/graphs/${r.graph}.json.gz`) as Graph, to = ([a, b]: number[]): [number, number] => [(b - g.nodes[0][1]) * kx, -(a - g.nodes[0][0]) * ky];
    const p = new Planner({ ground: () => 0, roads: g.edges.map((e) => ({ u: e.u, v: e.v, width: e.width, pts: e.geom.map(to) })) });
    for (const e of r.epochs) buildTracks(r, g, e, e.algorithms[r.algorithms[0]].plans[0]).forEach((tr, k) => { const m = p.plan(tr, to(tr.path[0]), r.teams[k].vehicle, (i, v) => paceOf(r, g, e, i, v), 1e9, undefined, 0, () => 9); assert.ok(m.list.every((s) => [s.x, s.z, s.yaw, s.t, s.v].every(Number.isFinite))); assert.ok(m.end >= tr.time); });
  }
});
/** Quãng lùi liên tục dài nhất, mét. */
function longest(m: (typeof all)[number]["m"]) { let best = 0, now = 0; m.list.forEach((s, i) => { now = i && s.gear < 0 ? now + s.s - m.list[i - 1].s : 0; best = Math.max(best, now); }); return best; }
if (process.env.SHOW) for (const { i, k, v, m } of all) console.log(i, k, v, "điểm", m.list.length, "quay", m.turns.filter((t) => t.kind === "arcs").length, "+ nhánh", m.turns.filter((t) => t.kind === "side").length, "lùi", m.backed.toFixed(0), "m, thiếu", m.short.toFixed(2), "phút, rate max", Math.max(...m.list.map((s) => s.rate)).toFixed(1), "lùi liền dài nhất", longest(m).toFixed(0), "kmh max", (Math.max(...m.list.map((s) => s.v)) * 3.6).toFixed(0), m.boards.length);
