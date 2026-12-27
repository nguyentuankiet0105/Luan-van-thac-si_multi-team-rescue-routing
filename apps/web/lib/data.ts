"use client";
import { useEffect, useState } from "react";
import type { Epoch, Leg, Plan, Run } from "./types";

const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Đổi đường dẫn API thành file tĩnh khi web được xuất không kèm máy chủ. */
export function dataUrl(path: string): string {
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

export const ALGO: Record<string, string> = {
  mmas_warm: "Khởi động ấm", mmas_plain: "MMAS chuẩn", mmas_cold: "Xóa pheromone (γ = 1)",
  mmas_noreset: "Giữ pheromone (γ = 0)", mmas_eta: "η-strategy", mmas_binary: "Reset nhị phân", nsga2: "NSGA-II",
  scalarized: "Dijkstra chi phí gộp",
};
export const INTENSITY: Record<string, string> = { low: "Nhẹ", medium: "Vừa", high: "Nặng" };
export const HAZARD: Record<string, string> = {
  flood_m: "Ngập", debris: "Đất đá", obstruction: "Vật cản", bridge_damage: "Hư hại cầu",
};
export const STATE: Record<string, string> = {
  AVAILABLE: "Đi được", CONDITIONAL: "Đi được có điều kiện", BLOCKED: "Bị chặn",
};
export const BRANCH: Record<string, string> = {
  scratch: "Chạy từ đầu", recompute_f: "Kế hoạch cũ còn nguyên, chỉ định giá lại",
  repair_in_place: "Cắt phần không còn đi được", repair_from_archive: "Lấy phương án dự phòng trong tập cũ",
  greedy_rebuild: "Dựng lại bằng tham lam",
};
export const TEAM_COLORS = ["#257de0", "#6a4ce2", "#00917a", "#c2468a", "#8a5a00", "#0a6e8a"];

export const num = (x: number, d = 1) =>
  x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
export const hazardText = (h: Record<string, number>) =>
  Object.entries(h).map(([k, v]) => `${HAZARD[k]} ${k === "flood_m" ? `${num(v, 2)} m` : `${Math.round(v * 100)}%`}`).join(", ");

export interface Stop { site: number; leg: Leg; arrive: number; leave: number }
export interface TeamPlan { stops: Stop[]; time: number; fuel: number; risk: number; people: number }

/** Dựng lịch trình từng đội từ một phương án và các chặng đã lưu trong artifact. */
export function schedule(run: Run, epoch: Epoch, plan: Plan): TeamPlan[] {
  const K = run.teams.length;
  return plan.routes.map((route, k) => {
    let prev = k, t = 0, fuel = 0, risk = 0, people = 0;
    const stops = route.map((s) => {
      const leg = epoch.legs[`${run.teams[k].vehicle}:${prev}:${K + s}`];
      const arrive = t + leg.t;
      t = arrive + run.sites[s].service;
      fuel += leg.f; risk += leg.r; people += run.sites[s].people;
      prev = K + s;
      return { site: s, leg, arrive, leave: t };
    });
    return { stops, time: t, fuel, risk, people };
  });
}
