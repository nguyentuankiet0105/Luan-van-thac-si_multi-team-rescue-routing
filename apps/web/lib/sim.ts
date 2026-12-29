import { schedule, type Stop } from "./data";
import type { EdgeInfo, EdgeState, Epoch, Graph, Plan, Run } from "./types";

export type Pt = [number, number];
interface Seg { kind: "go" | "serve" | "home"; site?: number; again?: boolean; index: number; t0: number; t1: number; d0: number; d1: number }
/** `load` là số người trên xe lúc đầu mốc. Hành trình của một đội: đường đi, quãng đường cộng dồn và các đoạn thời gian chạy / cứu hộ. */
export interface Track { path: Pt[]; cum: number[]; segs: Seg[]; stops: Stop[]; time: number; load: number }

const metres = (a: Pt, b: Pt) =>
  Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180));

export function legPath(graph: Graph, codes: number[]): Pt[] {
  return codes.flatMap((c) => {
    const g = graph.edges[Math.abs(c) - 1].geom;
    return c > 0 ? g : [...g].reverse();
  });
}

/** Phần còn lại của một cạnh khi xe đã đi được tỉ lệ `at` chiều dài. */
function restOfEdge(pts: Pt[], at: number): Pt[] {
  const len = pts.slice(1).map((p, i) => metres(pts[i], p));
  let d = at * len.reduce((a, b) => a + b, 0), i = 0;
  while (i < len.length - 1 && d > len[i]) d -= len[i++];
  const f = len[i] ? Math.min(d / len[i], 1) : 1, a = pts[i], b = pts[i + 1];
  return [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], ...pts.slice(i + 1)];
}

export function buildTracks(run: Run, graph: Graph, epoch: Epoch, plan: Plan): Track[] {
  return schedule(run, epoch, plan).map((tp, k) => {
    const start = epoch.teams[k], n = graph.nodes[start.node];
    const rest = start.move ? restOfEdge(legPath(graph, [start.move[0]]), start.move[1]) : [[n[0], n[1]] as Pt];
    const path: Pt[] = [rest[0]], cum = [0], segs: Seg[] = [];
    const walk = (pts: Pt[]) => {
      for (const p of pts) {
        const step = metres(path[path.length - 1], p);
        if (step > 0) { path.push(p); cum.push(cum[cum.length - 1] + step); }
      }
      return cum[cum.length - 1];
    };
    if (start.move) segs.push({ kind: "go", site: tp.stops[0]?.site, index: 0, t0: 0, t1: start.ready, d0: 0, d1: walk(rest) });
    tp.stops.forEach((s, index) => {
      const d0 = cum[cum.length - 1], d1 = walk(legPath(graph, s.leg.p));
      if (s.leg.p.length) segs.push({ kind: s.site == null ? "home" : "go", site: s.site, again: s.again, index, t0: s.arrive - s.leg.t, t1: s.arrive, d0, d1 });
      if (s.leave > s.arrive) segs.push({ kind: "serve", site: s.site, index, t0: s.arrive, t1: s.leave, d0: d1, d1 });
    });
    return { path, cum, segs, stops: tp.stops, time: tp.time, load: tp.load };
  });
}

export interface Pose { at: Pt; done: Pt[]; metres: number; left: boolean; seg?: Seg; served: number; load: number; finished: boolean }

/** Vị trí của đội ở phút t, `served` là số lần dừng đã xong, `load` là số người trên xe. Trong một chặng, xe được coi là chạy đều. */
export function poseAt(tr: Track, t: number): Pose {
  const finished = t >= tr.time;
  const seg = finished ? undefined : tr.segs.find((s) => t < s.t1);
  const d = !tr.segs.length ? 0 : seg ? seg.d0 + (seg.d1 - seg.d0) * Math.max(0, (t - seg.t0) / (seg.t1 - seg.t0 || 1)) : tr.cum[tr.cum.length - 1];
  let lo = 0, hi = tr.cum.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (tr.cum[mid] < d) lo = mid + 1; else hi = mid; }
  const b = tr.path[lo], a = tr.path[Math.max(lo - 1, 0)];
  const f = lo ? (d - tr.cum[lo - 1]) / (tr.cum[lo] - tr.cum[lo - 1]) : 0;
  const at: Pt = lo ? [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] : b;
  const served = tr.stops.filter((s) => t >= s.leave).length;
  return {
    at, done: [...tr.path.slice(0, lo), at], metres: d, left: b[1] < a[1], seg, finished,
    served, load: served ? tr.stops[served - 1].load : tr.load,
  };
}

/** Đường đi của từng đội trong một nghiệm bất kỳ (kiểu `visits`), dùng khi chiếu lại quá trình tìm. */
export function routePaths(run: Run, graph: Graph, epoch: Epoch, routes: number[][]): Pt[][] {
  return routes.map((visits, k) => {
    let prev = k;
    return visits.flatMap((j) => {
      const leg = epoch.legs[`${run.teams[k].vehicle}:${prev}:${j}`];
      prev = j;
      return legPath(graph, leg.p);
    });
  });
}

/** Tình trạng rút gọn cho người xem: chặn hẳn, hoặc chỉ một số xe qua được. */
export function roadStatus(info: EdgeInfo, vehicle?: string): "closed" | "limited" | null {
  const s: EdgeState[] = vehicle ? [info.s[vehicle]] : Object.values(info.s);
  if (s.every((x) => x === "BLOCKED")) return "closed";
  return s.some((x) => x === "BLOCKED") ? "limited" : null;
}

/** Các lựa chọn dễ hiểu rút ra từ tập Pareto; `sites` là số điểm còn phải cứu. */
export function planOptions(plans: Plan[], sites: number): { name: string; plan: Plan }[] {
  const min = (f: (p: Plan) => number[], from = plans) =>
    from.reduce((a, b) => { const x = f(a), y = f(b); const i = x.findIndex((v, j) => v !== y[j]); return i >= 0 && y[i] < x[i] ? b : a; });
  const most = Math.min(...plans.map((p) => p.obj[2]));
  // "Nhanh" và "an toàn" chỉ có nghĩa khi vẫn phục vụ ít nhất 80% số điểm mà phương án đầy đủ làm được.
  const enough = plans.filter((p) => sites - p.obj[2] >= 0.8 * (sites - most));
  const all = [
    { name: "Cứu nhiều nhất", plan: plans[0] },
    { name: "Nhanh nhất", plan: min((p) => [p.obj[0]], enough) },
    { name: "An toàn nhất", plan: min((p) => [p.obj[1]], enough) },
  ];
  // Hai tiêu chí có thể dẫn tới cùng một phương án; chỉ giữ tên đầu tiên.
  return all.filter((o, i) => all.findIndex((x) => x.plan === o.plan) === i);
}

export interface Impact { closed: number; opened: number; teams: number[] }

/** Sự cố làm gì với đường và với phần tuyến các đội chưa đi. */
export function impactOf(run: Run, prev: Epoch, now: Epoch): Impact {
  let closed = 0, opened = 0;
  for (const id of now.changed_edges) {
    const blocked = (e: Epoch) => Object.values(e.edges[id]?.s ?? {}).filter((s) => s === "BLOCKED").length;
    const a = blocked(prev), b = blocked(now);
    if (b > a) closed++; else if (b < a) opened++;
  }
  const passed = now.t - prev.t;
  const teams = schedule(run, prev, prev.algorithms[run.algorithms[0]].plans[0]).flatMap((tp, k) =>
    tp.stops.some((s) => s.arrive > passed && s.leg.p.some((c) => now.edges[Math.abs(c) - 1]?.s[run.teams[k].vehicle] === "BLOCKED")) ? [k] : []);
  return { closed, opened, teams };
}
