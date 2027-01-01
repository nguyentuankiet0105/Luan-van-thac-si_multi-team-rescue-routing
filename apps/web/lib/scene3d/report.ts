import type * as THREE from "three";
import { num } from "../data";
import { type Spec, fit, fitText, largest, specs, streetOf, surveyed } from "../passages";
import { roadStatus } from "../sim";
import type { EdgeInfo, EdgeState, Epoch, Graph, Run } from "../types";
import type { Critical } from "./critical";
import { KINDS, type Kind, type Spot } from "./disasters";

/** Nơi người xem bấm vào: điểm có người, sự cố, đoạn đường, hoặc một địa danh. */
export type Target = { kind: "site"; i: number } | { kind: "spot"; s: Spot } | { kind: "road"; id: number } | { kind: "base"; i: number; name: string; node: number } | { kind: "place"; name: string } | { kind: "hub"; node: number; name: string; water: boolean };
export interface Access { vehicles: string[]; state: EdgeState; why: string }
export interface Report {
  title: string; place: string; tone: string; level: "danger" | "warn" | "ok"; verdict: string;
  alerts: string[]; status?: string; team?: number; roads: Access[]; roadsOf: string;
  specs?: Spec[]; suits?: string; // thông số lối đi, và loại xe vào được khi không có sự cố
  shot?: number; // ảnh UAV thật chụp đoạn đường này
}
export interface Around { at: THREE.Vector3; waiting: number; spots: Spot[]; edges: { id: number; gap: number }[]; roof?: boolean; status?: string; team?: number; critical?: Critical; advice?: string }

const RANK: EdgeState[] = ["AVAILABLE", "CONDITIONAL", "BLOCKED"], NEAR = 90;
// Dữ kiện trung gian và luật phụ, không phải lý do chính để kể với người xem.
const MINOR = new Set(["Nước vượt khả năng lội", "Nước sâu nhưng còn lội được", "Nước nông", "Đủ nước cho xuồng", "Nước xiết trên đoạn dốc"]);
const STOP = /quá cao|cấm qua|chặn đường|chắn đường|lấp đường|vượt khả năng|quá dốc|quá hẹp|không chịu|Không đủ nước/; // luật cấm hẳn
const DRY = "Không đủ nước cho xuồng";

/** Xe này qua đoạn đường được không, và vì sao. Đoạn không có trong mốc là đường khô ráo, thông thoáng. */
function pass(run: Run, id: number, info: EdgeInfo | undefined, v: string): { state: EdgeState; why: string } {
  if (!info) { if (v === "boat") return { state: "BLOCKED", why: DRY }; const f = fit(run, id, v); return { state: f.state, why: f.why && f.guess ? `${f.why} (theo số giả định)` : f.why }; }
  const state = info.s[v] ?? "AVAILABLE", names = (info.why[v] ?? []).map((r) => r.name).filter((n) => !MINOR.has(n));
  const main = state === "BLOCKED" ? names.filter((n) => STOP.test(n)) : names.filter((n) => state === "AVAILABLE" || !["Lội nước nông", "Xuồng di chuyển trên nước"].includes(n));
  return { state, why: (main.length ? main : names).at(-1) ?? "" };
}
const group = (run: Run, of: (v: string) => { state: EdgeState; why: string }): Access[] => {
  const out: Access[] = [];
  for (const v of [...new Set(run.teams.map((t) => t.vehicle))]) { const { state, why } = of(v), same = out.find((a) => a.state === state && a.why === why); if (same) same.vehicles.push(run.vehicles[v]); else out.push({ vehicles: [run.vehicles[v]], state, why }); }
  return out.sort((a, b) => RANK.indexOf(b.state) - RANK.indexOf(a.state));
};

/** Hiện trạng và cảnh báo quanh một nơi, rút từ tình trạng đường và luật của mốc hiện tại. */
export function report(run: Run, graph: Graph, epoch: Epoch, t: Target, a: Around): Report {
  const deep = (id: number) => epoch.edges[id]?.h.flood_m ?? 0, metres = (x: number) => `${Math.max(10, Math.round(x / 10) * 10)} m`;
  const access = (by: number[]) => group(run, (v) => by.map((id) => pass(run, id, epoch.edges[id], v)).reduce((x, y) => (RANK.indexOf(y.state) < RANK.indexOf(x.state) ? y : x)));
  const around = (node: number) => graph.edges.flatMap((e, id) => (e.u === node || e.v === node ? [id] : []));
  const alerts: string[] = [], own = t.kind === "spot" ? t.s.edge : t.kind === "road" ? t.id : -1;
  let title = "", place = "", tone = "#7fdcee", roads: Access[] = [], roadsOf = "Đoạn đường này";
  if (own >= 0) { place = streetOf(graph, own); roads = group(run, (v) => pass(run, own, epoch.edges[own], v)); }
  if (t.kind === "spot") {
    const k = t.s.kind, wet = deep(own) > 0; title = KINDS[k].name; tone = KINDS[k].color;
    alerts.push({
      tree: "Cây nằm chắn ngang mặt đường.", collapse: "Gạch đá tràn ra lòng đường. Không vào sát phần còn đứng, có thể sập tiếp.",
      fire: "Lửa và khói lan ra mặt đường. Giữ khoảng cách, không đi vào vùng khói.",
      electric: wet ? "Dây điện đứt rơi xuống nước. Không ai được lội vào cho tới khi cắt điện." : "Dây điện đứt nằm trên đường. Không lại gần, không chạm vào dây.",
    }[k]);
    if (wet) alerts.push(`Nước ngập ${num(deep(own))} m.`);
  } else if (t.kind === "road") {
    const h = epoch.edges[own]?.h ?? {}; title = (h.flood_m ?? 0) > 0.05 ? `Ngập ${num(h.flood_m)} m` : (h.debris ?? 0) > 0.1 ? "Đất đá trên đường" : (h.obstruction ?? 0) > 0.1 ? "Vật cản trên đường" : (h.fire ?? 0) > 0.1 ? "Khói từ đám cháy" : graph.edges[own].cls === "service" ? "Kiệt hẻm" : "Đoạn đường";
    tone = (h.flood_m ?? 0) > 0.05 ? "#1d7dff" : "#ff5d52";
    if ((h.flood_m ?? 0) > 0.05) alerts.push(h.flood_m >= 1 ? "Nước sâu quá thắt lưng, không lội bộ." : h.flood_m >= 0.4 ? "Nước ngang đùi, đi bộ và xe máy đều nguy hiểm." : "Nước nông, đi chậm.");
    if (h.debris > 0.1 && title !== "Đất đá trên đường") alerts.push("Có đất đá trên mặt đường.");
    if (h.obstruction > 0.1 && title !== "Vật cản trên đường") alerts.push("Có vật cản trên mặt đường.");
  } else if (t.kind === "site") {
    const s = run.sites[t.i], by = around(epoch.guides?.[t.i]?.node ?? s.node); title = `${s.people} người chờ cứu`; tone = "#ff8a1f";
    place = streetOf(graph, by.find((id) => graph.edges[id].name) ?? by[0]); roadsOf = "Đường vào nơi chờ xe"; if (a.advice) alerts.push(a.advice);
    // Chỉ cần một lối vào được là đội tới được, nên lấy lối dễ nhất của từng loại xe.
    roads = access(by);
    if (a.roof) alerts.push("Người kẹt đang ở trên mái nhà.");
  } else if (t.kind === "hub") {
    const by = around(t.node); title = `Điểm tập kết ${t.name}`; tone = "#1fc27a"; roadsOf = "Đường vào điểm tập kết"; roads = access(by); place = streetOf(graph, by.find((id) => graph.edges[id].name) ?? by[0]);
    alerts.push(t.water ? "Ở mép nước: xuồng trả người ở đây, xe đường bộ đón về trạm." : "Người ở các điểm gần đây đi bộ tới đây để chờ xe.");
  } else if (t.kind === "base") { title = t.name; tone = "#5fe3ff"; place = streetOf(graph, graph.edges.findIndex((e) => e.name && (e.u === t.node || e.v === t.node)));
  } else { title = t.name; place = "Địa danh trong khu vực"; }

  const life = a.critical?.lifelines.find((l) => l.id === own);
  if (life) alerts.unshift(`Đường huyết mạch: mất đoạn này thì ${life.people} người ở ${life.sites} điểm không còn xe đường bộ nào tới được.`);
  if (t.kind === "site" && a.critical?.cut[t.i]) alerts.unshift("Không còn đường bộ nào từ trạm vào điểm này, phải tiếp cận bằng xuồng, đi bộ hoặc chờ thông đường.");
  if (a.waiting && t.kind !== "site" && t.kind !== "hub") alerts.push(`${a.waiting} người đang chờ cứu trong vòng 100 m.`);
  const wet = Math.max(0, ...a.edges.filter((e) => e.gap < NEAR && e.id !== own).map((e) => deep(e.id)));
  if (wet > 0.05 && t.kind !== "road") alerts.push(`Đường xung quanh ngập tới ${num(wet)} m.`);
  const kinds = new Map<Kind, number>();
  for (const s of a.spots) if (!(t.kind === "spot" && t.s === s) && s.edge !== own) { const d = Math.hypot(s.at.x - a.at.x, s.at.z - a.at.z); if (d < 170) kinds.set(s.kind, Math.min(kinds.get(s.kind) ?? 1e9, d)); }
  for (const [k, d] of [...kinds].sort((x, y) => x[1] - y[1])) alerts.push(`${KINDS[k].name} cách khoảng ${metres(d)}.`);
  const shut = a.edges.filter((e) => e.gap < NEAR && epoch.edges[e.id] && roadStatus(epoch.edges[e.id]) === "closed").length;
  if (shut && t.kind !== "spot") alerts.push(`${shut} đoạn đường gần đây bị chặn hoàn toàn.`);

  const land = roads.filter((r) => r.why !== DRY); // xuồng không đi được trên đường khô là chuyện thường
  const all = land.length > 0 && land.every((r) => r.state === "BLOCKED"), some = land.some((r) => r.state !== "AVAILABLE");
  const level = t.kind === "spot" || all || [...kinds.values()].some((d) => d < 60) || (wet >= 1 && t.kind !== "hub") ? "danger" : some || (alerts.length && (t.kind !== "hub" || t.water)) ? "warn" : "ok";
  return { title, place, tone, level, verdict: { danger: "Nguy hiểm", warn: "Cần chú ý", ok: "Chưa thấy nguy hiểm" }[level], alerts, status: a.status, team: a.team, roads, roadsOf, ...(own >= 0 && surveyed(graph, own) ? { specs: specs(graph, own), suits: fitText(largest(run, own)) } : {}) };
}
