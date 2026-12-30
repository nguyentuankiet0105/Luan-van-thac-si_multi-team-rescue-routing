import { num } from "./data";
import type { EdgeState, Graph, Run } from "./types";

/** Số này từ đâu ra: đo trên bản đồ dấu nhà, ước lượng, giả định, hoặc đo ngoài thực địa. */
export type Origin = "map" | "estimate" | "assumed" | "field";
export const ORIGIN: Record<Origin, string> = { map: "đo trên bản đồ", estimate: "ước lượng", assumed: "giả định", field: "đo thực địa" };
export interface Spec { name: string; value: string; origin: Origin }

/** Các loại xe từ lớn tới nhỏ. Màu theo loại lớn nhất vào được. */
export const SIZES = [
  { id: "heavy", name: "Xe hạng nặng", short: "xe hạng nặng", color: "#35d07f" }, { id: "pickup", name: "Bán tải", short: "bán tải", color: "#ffd23a" },
  { id: "motorbike", name: "Xe máy", short: "xe máy", color: "#ff8a1f" }, { id: "foot", name: "Đi bộ", short: "đi bộ", color: "#ff5d6c" },
] as const;
const HEAD = /phía trên/; // các luật dựa vào khoảng trống phía trên, là số giả định

export const surveyed = (graph: Graph, id: number) => graph.edges[id].clearance_m != null;
export function fit(run: Run, id: number, vehicle: string): { state: EdgeState; why: string; guess: boolean } {
  const x = run.access?.[id]?.[vehicle]; if (!x) return { state: "AVAILABLE", why: "", guess: false };
  const hard = x.why.filter((w) => !HEAD.test(w)), why = hard[0] ?? x.why[0] ?? ""; return { state: x.s, why, guess: !hard.length };
}
/** Loại xe lớn nhất vào được khi không có sự cố; 4 là không loại nào. */
export function largest(run: Run, id: number): number { const k = SIZES.findIndex((v) => fit(run, id, v.id).state !== "BLOCKED"); return k < 0 ? SIZES.length : k; }
export const tone = (k: number) => SIZES[k]?.color ?? "#c43a4b";
export const fitText = (k: number) => (k === 0 ? "Mọi loại xe" : k === 3 ? "Chỉ đi bộ" : k > 3 ? "Không loại nào" : `Từ ${SIZES[k].short} trở xuống`);

export function specs(graph: Graph, id: number): Spec[] {
  const e = graph.edges[id], out: Spec[] = [];
  if (e.wall_m != null) out.push({ name: "Hẹp nhất giữa hai dãy nhà", value: `${num(e.wall_m)} m`, origin: "map" });
  else if (e.clearance_m != null) out.push({ name: "Hẹp nhất giữa hai dãy nhà", value: "không đo được", origin: "map" });
  out.push({ name: "Lòng đường xe đi được", value: `${num(e.width)} m`, origin: e.width_source === "map" ? "estimate" : "assumed" });
  if (e.clearance_m != null) out.push({ name: "Khoảng trống phía trên", value: `${num(e.clearance_m)} m`, origin: e.clearance_source === "measured" ? "field" : "assumed" });
  return out;
}
export function streetOf(graph: Graph, id: number): string {
  const e = graph.edges[id];
  // Bản đồ gốc gắn tên phố cho cả vài nhánh rất hẹp đi vào giữa dãy nhà; nói rõ để không nhầm với phố lớn.
  if (e.name) return e.name.startsWith("Đường ") && e.wall_m != null && e.wall_m < 5 ? `Nhánh hẹp ở ${e.name.replace(/^Đường /, "đường ")}` : e.name;
  const n = graph.edges.find((x) => x.name && (x.u === e.u || x.v === e.u || x.u === e.v || x.v === e.v));
  return `${e.cls === "service" ? "Kiệt" : "Đường"} chưa có tên${n ? `, gần ${n.name.replace(/^Đường /, "đường ")}` : ""}`;
}
export interface Row { id: number; name: string; len: number; wall?: number; width: number; clear?: number; size: number }
/** Hồ sơ mọi đoạn cần bay thấp để xem kỹ. */
export const table = (run: Run, graph: Graph): Row[] => (run.fleet?.edges ?? []).map((id) => {
  const e = graph.edges[id]; return { id, name: streetOf(graph, id), len: e.len, wall: e.wall_m, width: e.width, clear: e.clearance_m, size: largest(run, id) };
});
export function csv(run: Run, graph: Graph, rows: Row[]): string {
  const cell = (x: string | number | undefined) => { const s = String(x ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ["ma_doan", "ten", "dai_m", "ho_giua_hai_day_nha_m", "long_duong_m", "nguon_long_duong", "khoang_trong_phia_tren_m", "nguon_khoang_trong", ...SIZES.map((v) => v.id), "vi_do", "kinh_do"];
  const say = { AVAILABLE: "di duoc", CONDITIONAL: "di cham", BLOCKED: "khong" };
  return "\ufeff" + [head, ...rows.map((r) => {
    const e = graph.edges[r.id], p = e.geom[e.geom.length >> 1];
    return [r.id, r.name, r.len, r.wall, r.width, e.width_source === "map" ? "uoc luong tu khoang cach nha" : "gia dinh theo cap duong", r.clear, e.clearance_source === "measured" ? "do thuc dia" : "gia dinh", ...SIZES.map((v) => say[fit(run, r.id, v.id).state]), ...p];
  })].map((r) => r.map(cell).join(",")).join("\r\n");
}
