import type { SceneData } from "../scene3d/types";
import type { Raster } from "./satellite";
import type { Graph, Observations, Run, UavDetection } from "../types";

export type LatLon = { lat: number; lon: number };
/** Loại tình trạng đường người dùng tự báo; `level` là mét nước với `flood_m`, còn lại là mức 0 đến 1. */
export const REPORTS = { flood_m: "Ngập", debris: "Đất đá", obstruction: "Vật cản", tree: "Cây đổ", collapse: "Nhà sập", fire: "Cháy", electric: "Rò điện" } as const;
export type ReportKind = keyof typeof REPORTS;
export type Mark =
  | (LatLon & { type: "site"; people: number; urgency?: 0 | 1 | 2; note?: string }) // `note` chỉ là lời tóm tắt tình trạng, không có tên hay số điện thoại
  | (LatLon & { type: "station" })
  | (LatLon & { type: "report"; kind: ReportKind; level: number });

/** Lựa chọn khi lập kế hoạch, xem make_scenario trong scripts/area.py. */
export interface Options {
  seed: number; intensity: "low" | "medium" | "high"; n_sites: number; events: number; gap: number; incidents: number; minutes: number;
  vehicles: string[]; simulate: boolean;
}
/** Ảnh đã qua YOLO. Không có `lat` nghĩa là ảnh không ghi GPS. */
export interface PhotoInput {
  file: string; width: number; height: number; seen: number; blocked: number | null; road_width_m?: number | null;
  detections: (Omit<UavDetection, "lat" | "lon">)[]; lat?: number; lon?: number; altitude?: number; heading?: number;
}
export interface Place { scene: SceneData; graph: Graph }
export interface Planned { run: Run; uav: (Observations & { outside?: string[] }) | null }
/** Một địa bàn trọn vẹn, cũng là khuôn của file chia sẻ. Ảnh gốc của người dùng nằm trong `photos` dạng data URL. */
export interface AreaFile extends Place, Planned {
  schema: 1; id: string; name: string; center: [lat: number, lon: number]; size: number; saved: number;
  options: Options; marks: Mark[]; inputs: PhotoInput[]; photos: Record<string, string>;
}
export const DEFAULTS: Options = { seed: 11, intensity: "medium", n_sites: 16, events: 2, gap: 15, incidents: 2, minutes: 65, vehicles: ["heavy", "pickup", "motorbike", "boat"], simulate: true };

export type Step = "data" | "python" | "place" | "plan" | "field";
export interface AskData { lat: number; lon: number; size: number }
export interface GotData { release: string; rows: Uint8Array<ArrayBuffer>; tiles: Record<string, Uint8Array>; raster: Raster | null }
export type Reply<T> = { step: Step; mb?: number } | { done: T } | { error: string; known: boolean };
