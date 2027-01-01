import { meeting } from "./hubs";
import type { Drop, Graph, Note, Run } from "./types";

/** Lựa chọn cho một lần diễn tập, xem FieldOptions trong research_core/experiments/field.py. */
export interface FieldOptions {
  info: "full" | "uav" | "none"; uavs: number; find: "known" | "camera" | "phone"; urgent: boolean; supply: boolean; robust: boolean;
  extra: string[]; mine?: number[][]; rethink?: boolean;
}
export const START: FieldOptions = { info: "full", uavs: 3, find: "known", urgent: false, supply: false, robust: false, extra: [] };

export interface Metrics {
  people: number; saved: number; home: number; wait: number; worst: number; late: number; due: number; in_time: number;
  surprises: number; replans: number; drive: number; wait_2: number | null;
}
/** Việc của một đội: loại, từ phút, tới phút, mã cạnh có chiều, điểm, số người, nút tới. */
export type Move = [kind: "go" | "tow" | "serve" | "drop" | "launch", t0: number, t1: number, code: number, site: number, count: number, node: number];
type Score = { saved: number; tail: number; wait: number };
export interface Field {
  run: Run; metrics: Metrics; crews: Move[][]; notes: Note[]; seen: Record<string, number>; sweep: number; known: (number | null)[]; drops: Drop[];
  robust: { changed: boolean; plain: Score; robust: Score } | null; routes: number[][];
}
/** Tình hình các điểm trước khi diễn tập: mức cấp cứu, và các nút đường mà từ đó đi bộ tới được. */
export interface Brief { sites: { urgency: number; deadline: number | null }[]; shelters: Record<string, [node: number, minutes: number][]> }
export type Pt = [number, number];

const gap = (a: Pt, b: Pt) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180));
/** Điểm nằm ở tỉ lệ `f` chiều dài của đường gấp khúc. */
export function along(pts: Pt[], f: number): Pt {
  const len = pts.slice(1).map((p, i) => gap(pts[i], p)); let d = f * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const k = len[i] ? Math.min(1, d / len[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= len[i]; }
  return pts[0];
}
export const shape = (graph: Graph, code: number): Pt[] => { const g = graph.edges[Math.abs(code) - 1].geom; return code > 0 ? g : [...g].reverse(); };

export interface Pose { at: Pt; left: boolean; load: number; doing: "go" | "serve" | "idle"; site?: number; afloat: boolean }
/** Đội đang ở đâu, chở bao nhiêu người ở phút t. */
export function crewAt(graph: Graph, start: number, log: Move[], t: number): Pose {
  let node = start, load = 0, left = false, afloat = false;
  for (const [kind, t0, t1, code, site, count, to] of log) {
    if (t0 > t) break;
    if (kind === "go" || kind === "tow") {
      const pts = shape(graph, code); left = pts[pts.length - 1][1] < pts[0][1];
      if (t < t1) return { at: along(pts, (t - t0) / (t1 - t0)), left, load, doing: "go", afloat };
      node = to; continue;
    }
    if (kind === "serve") load += count; else if (kind === "drop") load -= count;
    if (t < t1) { const n = graph.nodes[node]; return { at: [n[0], n[1]], left, load, doing: "serve", site: site < 0 ? undefined : site, afloat }; }
    if (kind === "launch") afloat = code > 0;
  }
  const n = graph.nodes[node]; return { at: [n[0], n[1]], left, load, doing: "idle", afloat };
}
/** Số người còn chờ ở mỗi điểm ở phút t. */
export function leftAt(f: Field, t: number): number[] {
  const left = f.run.sites.map((s) => (s.source === "handover" ? 0 : s.people));
  for (const log of f.crews) for (const [kind, t0, , , site, count] of log) if (t0 <= t && site >= 0 && (kind === "serve" || kind === "drop")) left[site] += kind === "serve" ? -count : count;
  return left;
}
export const lastMinute = (f: Field) => Math.max(1, ...f.crews.map((c) => c.at(-1)?.[2] ?? 0), ...f.drops.map((d) => d.t));

/** Dòng nhật ký dễ đọc của sở chỉ huy. */
export function story(f: Field, graph: Graph, places: string[]): { t: number; text: string; tone: "bad" | "good" | "info" }[] {
  const { run } = f, team = (k: number) => `${run.vehicles[run.teams[k].vehicle]} (đội ${k + 1})`, street = (e: number) => graph.edges[e].name || "một đường chưa có tên";
  const met = run.epochs.map((e) => meeting(run, e, places)), at = (site: number, t: number) => met[Math.max(0, run.epochs.findLastIndex((e) => e.t <= t + 1e-6))][site];
  const out: { t: number; text: string; tone: "bad" | "good" | "info" }[] = [];
  f.notes.forEach((n, i) => {
    if (n.kind === "event" && n.t > 0) out.push({ t: n.t, text: `Tình hình ngoài đường thay đổi ở ${n.edges} đoạn.`, tone: "bad" });
    if (n.kind === "surprise") out.push({ t: n.t, text: `${team(n.team!)} tới ${street(n.edge!)} mới thấy đường bị chặn, phải tìm lối khác.`, tone: "bad" });
    if (n.kind === "found" && f.notes.find((x, j) => j > i && x.kind === "found")?.t.toFixed(0) !== n.t.toFixed(0)) out.push({ t: n.t, text: `Đã biết vị trí ${n.sites} điểm có người.`, tone: "info" });
    if (n.kind === "handover") out.push({ t: n.t, text: `${team(n.team!)} đưa ${n.people} người tới ${places[n.site!] ?? "điểm tập kết"}, chờ xe đường bộ chở về trạm.`, tone: "good" });
  });
  f.crews.forEach((log, k) => { for (const [kind, t0, , code, site, count] of log) {
    if (kind === "serve") out.push({ t: t0, text: `${team(k)} đón ${count} người ở ${at(site, t0)}.`, tone: "good" });
    if (kind === "launch") out.push({ t: t0, text: code > 0 ? `${team(k)} được hạ xuống nước.` : `${team(k)} được đưa lên xe kéo để đi đường khô.`, tone: "info" });
    if (kind === "drop" && site < 0) out.push({ t: t0, text: `${team(k)} đưa ${count} người về trạm.`, tone: "good" });
  } });
  for (const d of f.drops) out.push({ t: d.t, text: `UAV thả thuốc và nước ở ${places[d.site]}, nơi còn phải chờ thêm ${Math.round(d.until - d.t)} phút.`, tone: "info" });
  return out.sort((a, b) => a.t - b.t);
}

const KEEP = "field-replay";
/** Chuyển lần diễn tập sang trang 3D để phát lại. Trả về false nếu trình duyệt không còn chỗ. */
export function handTo3D(f: Field): boolean { try { sessionStorage.setItem(KEEP, JSON.stringify(f.run)); return true; } catch { return false; } }
export function takeReplay(): Run | null { try { return JSON.parse(sessionStorage.getItem(KEEP) ?? "null") as Run | null; } catch { return null; } }
