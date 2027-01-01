import type { SceneData } from "./scene3d/types";
import type { Graph } from "./types";

export interface Shelter { site: number; lat: number; lon: number; height: number; guess: boolean; minutes: number }
const TALL = 90, NEAR = 45, STROLL = 50; // dm (chừng ba tầng); mét từ đường tới nhà; mét mỗi phút khi lội ra khỏi đường

/** Nhà cao gần nhất mà từ mỗi điểm vẫn đi bộ tới được. `reach` là các nút đường đi bộ tới được, do hệ chuyên gia xét. */
export function findShelters(scene: SceneData, graph: Graph, reach: Record<string, [number, number][]>): Shelter[] {
  const { origin: [ox, oy], k: [kx, ky] } = scene.meta;
  const tall = scene.buildings.filter((b) => b[0] >= TALL).map(([h, guess, , , , ring]) => {
    let x = 0, y = 0; for (let i = 0; i < ring.length; i += 2) { x += ring[i]; y += ring[i + 1]; }
    return { x: x / ring.length / 5, y: y / ring.length / 5, height: h / 10, guess: !!guess }; // mét, tính từ gốc cảnh
  });
  const out: Shelter[] = [];
  for (const [site, nodes] of Object.entries(reach)) {
    let best: Shelter | null = null;
    for (const [n, m] of nodes) {
      if (best && m >= best.minutes) break; // danh sách đã xếp theo thời gian
      const [lat, lon] = graph.nodes[n], x = (lon - ox) * kx, y = (lat - oy) * ky;
      for (const b of tall) {
        const d = Math.hypot(b.x - x, b.y - y), minutes = m + d / STROLL;
        if (d <= NEAR && (!best || minutes < best.minutes)) best = { site: +site, lat: oy + b.y / ky, lon: ox + b.x / kx, height: b.height, guess: b.guess, minutes };
      }
    }
    if (best) out.push(best);
  }
  return out;
}
