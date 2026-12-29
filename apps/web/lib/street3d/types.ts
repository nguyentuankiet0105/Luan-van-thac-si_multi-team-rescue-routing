import type { EdgeState } from "../types";

type Ring = number[]; // x0, y0, x1, y1, … (dm)
export type Rings = Ring[]; // vòng ngoài, rồi các lỗ
type Pt = [number, number];

/** Do scripts/build_street3d.py tạo. Tọa độ tính bằng decimet, x hướng đông, y hướng bắc. */
export interface StreetData {
  meta: { street: string; length_m: number; buildings: number; known: number; width_m: number; attribution: string };
  street: Pt[];
  road: Rings[]; walk: Rings[]; green: Rings[]; land: Rings[]; ground: Rings[]; water: Rings[];
  names: string[];
  buildings: [height: number, estimated: 0 | 1, name: number, ring: Ring][];
  trees: Pt[]; lamps: Pt[]; tanks: [number, number, number][];
  bridges: { rong: Pt[]; han: Pt[] };
  landmarks: { name: string; at: [number, number, number] }[];
  flood: { step: number; vehicles: Record<string, { label: string; kmh: number; states: EdgeState[]; speed: number[] }> };
}
export interface Picked { name: string; height: number; estimated: boolean }
export type View = "overview" | "walk" | `car:${string}`;
