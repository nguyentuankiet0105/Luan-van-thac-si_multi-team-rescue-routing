"use client";
import { useEffect, useState } from "react";
import type { Epoch, Graph, Plan, Run, Stop } from "./types";

export type { Stop };

const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Đổi đường dẫn API thành file tĩnh khi web được xuất không kèm máy chủ. */
export function dataUrl(path: string): string {
  if (path.startsWith("/scene3d/")) return BASE + path; // file có sẵn trong public, không qua API
  if (!STATIC) return path;
  const p = path.replace(/^\/api\//, "");
  return `${BASE}/data/${p === "runs" ? "runs/index" : p}${p.startsWith("uav/images/") ? "" : ".json"}`;
}

const cache = new Map<string, Promise<unknown>>();

function load(url: string): Promise<unknown> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(dataUrl(url)).then((r) => {
      if (!r.ok) throw new Error(r.status === 404 ? "Không tìm thấy dữ liệu" : `Máy chủ trả lỗi ${r.status}`);
      return r.json();
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export function useJson<T>(url: string | null): { data?: T; error?: string } {
  const [state, set] = useState<{ url?: string | null; data?: T; error?: string }>({});
  useEffect(() => {
    if (!url) return;
    let live = true;
    load(url).then(
      (d) => live && set({ url, data: d as T }),
      (e: Error) => live && set({ url, error: e.message }),
    );
    return () => { live = false; };
  }, [url]);
  return state.url === url ? state : {};
}

export const HAZARD: Record<string, string> = {
  flood_m: "Ngập", debris: "Đất đá", obstruction: "Vật cản", bridge_damage: "Hư hại cầu",
  tree: "Cây đổ", collapse: "Sập công trình", fire: "Cháy", electric: "Rò điện",
};
export const STATE: Record<string, string> = {
  AVAILABLE: "Đi được", CONDITIONAL: "Đi được nhưng chậm hoặc rủi ro hơn", BLOCKED: "Bị chặn",
};
/** Chữ cái của một điểm tập kết, giữ nguyên suốt lượt diễn tập. */
export const hubName = (run: Run, node: number) => run.epochs.flatMap((e) => e.hubs ?? []).find((h) => h.node === node)?.name ?? "";
/** Tên đường ở từng điểm, để người xem không phải tra mã điểm. */
export function placeNames(run: Run, graph: Graph): string[] {
  const at = new Map<number, string>();
  for (const e of graph.edges) if (e.name) for (const n of [e.u, e.v]) if (!at.has(n)) at.set(n, e.name);
  return run.sites.map((s) => (s.source === "handover" ? `điểm tập kết ${hubName(run, s.node)}` : at.get(s.node) ?? "đường chưa có tên"));
}
export const TEAM_COLORS = ["#257de0", "#6a4ce2", "#00917a", "#c2468a", "#8a5a00", "#0a6e8a"];

export const num = (x: number, d = 1) =>
  x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
export const hazardText = (h: Record<string, number>) =>
  Object.entries(h).map(([k, v]) => `${HAZARD[k]} ${k === "flood_m" ? `${num(v, 2)} m` : `${Math.round(v * 100)}%`}`).join(", ");

export interface TeamPlan { stops: Stop[]; time: number; load: number }

/** Dựng lịch trình từng đội từ các đỉnh ghé trong artifact. Hết chỗ thì đón được bao nhiêu hay bấy nhiêu. */
export function schedule(run: Run, epoch: Epoch, plan: Plan): TeamPlan[] {
  const K = run.teams.length, N = K + run.sites.length;
  if (plan.stops) return plan.stops.map((list, k) => {
    const start = epoch.teams[k], held = (start.load ?? 0), stops: Stop[] = [];
    if (start.serving != null) stops.push({ site: start.serving, leg: { p: [], t: 0, r: 0, f: 0 }, arrive: 0, leave: start.ready, took: start.boarding ?? 0, load: held });
    if (start.dropping) stops.push({ node: start.node, leg: { p: [], t: 0, r: 0, f: 0 }, arrive: 0, leave: start.ready, took: -start.dropping, load: held });
    stops.push(...list); return { stops, time: stops.at(-1)?.leave ?? start.ready, load: held - (start.boarding ?? 0) + (start.dropping ?? 0) };
  });
  return plan.visits.map((visits, k) => {
    const start = epoch.teams[k], left = [...epoch.left], stops: Stop[] = [], seen = new Set<number>();
    let prev = k, t = start.ready, load = start.load ?? 0;
    const initial = load - (start.boarding ?? 0);
    if (start.serving != null)
      stops.push({ site: start.serving, leg: { p: [], t: 0, r: 0, f: 0 }, arrive: Math.min(0, t - run.sites[start.serving].service), leave: t, took: start.boarding ?? 0, load });
    for (const j of visits) {
      const leg = epoch.legs[`${run.teams[k].vehicle}:${prev}:${j}`], arrive = t + leg.t;
      prev = j;
      if (j >= N) { t = arrive; stops.push({ leg, arrive, leave: t, took: -load, load: 0 }); load = 0; continue; }
      const site = j - K, again = seen.has(site), took = Math.min(left[site], run.teams[k].seats - load);
      // Sơ cứu chỉ làm một lần, ở lượt tới đầu tiên của điểm còn đủ người.
      t = arrive + (again || left[site] < run.sites[site].people ? 0 : run.sites[site].service);
      seen.add(site); left[site] -= took; load += took;
      stops.push({ site, leg, arrive, leave: t, took, load, again });
    }
    return { stops, time: t, load: initial };
  });
}

/** Số người còn chờ ở mỗi điểm đầu mốc, tính cả nhóm đang lên xe dở. */
export function waiting(epoch: Epoch): number[] {
  const left = [...epoch.left];
  for (const t of epoch.teams) if (t.serving != null) left[t.serving] += t.boarding ?? 0;
  return left;
}
