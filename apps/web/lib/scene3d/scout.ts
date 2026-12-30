/** Quét ưu tiên: chọn nơi bay kế tiếp cho UAV theo giá trị của thông tin thu được.
 * Chỉ dùng những gì đã biết lúc đó: bản đồ đường, trạm, phần đã quét. Không đọc trước tình trạng thật của chỗ chưa quét. */
export interface Road { u: number; v: number; len: number; /** Điểm giữa đoạn. */ x: number; z: number }
export interface Known {
  roads: Road[]; nodes: { x: number; z: number }[]; stations: number[];
  seenRoad(id: number): boolean; seenNode(n: number): boolean; /** Đoạn đã quét và thấy không xe đường bộ nào qua được. */ shut(id: number): boolean;
  /** Số người đã tìm thấy ở nút này. */ people(n: number): number;
}
const FOUND = 3, BLIND = 3; // một người đã thấy nặng bằng 3 nút chưa biết; quét một nút mới đáng 3 đơn vị

/** Điểm bay kế tiếp cho từng UAV, hoặc null khi không còn gì đáng quét. taken: nơi các UAV khác đang bay tới. */
export function scout(k: Known, uavs: { x: number; z: number }[], radius: number, taken: { x: number; z: number }[] = []): ({ x: number; z: number } | null)[] {
  const N = k.nodes.length, dist = new Array<number>(N).fill(Infinity), via = new Array<number>(N).fill(-1), done = new Array<boolean>(N).fill(false), order: number[] = [], out: [number, number][][] = k.nodes.map(() => []);
  k.roads.forEach((r, id) => { if (!k.seenRoad(id) || !k.shut(id)) { out[r.u].push([r.v, id]); out[r.v].push([r.u, id]); } });
  k.stations.forEach((s) => { dist[s] = 0; });
  // Đường ngắn nhất từ trạm, coi chỗ chưa quét là đi được.
  for (;;) {
    let n = -1; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < (n < 0 ? Infinity : dist[n])) n = i;
    if (n < 0) break;
    done[n] = true; order.push(n);
    for (const [m, id] of out[n]) if (dist[n] + k.roads[id].len < dist[m]) { dist[m] = dist[n] + k.roads[id].len; via[m] = id; }
  }
  // Mỗi đoạn gánh bao nhiêu người (đã thấy hoặc có thể có) ở phía sau nó.
  const load = k.nodes.map((_, n) => k.people(n) * FOUND + (k.seenNode(n) ? 0 : 1)), worth = new Array<number>(k.roads.length).fill(0);
  for (const n of order.reverse()) if (via[n] >= 0) { const r = k.roads[via[n]]; worth[via[n]] = load[n]; load[r.u === n ? r.v : r.u] += load[n]; }
  const goals = [...k.roads.flatMap((r, id) => (k.seenRoad(id) ? [] : [{ x: r.x, z: r.z, w: Math.sqrt(worth[id]) }])), ...k.nodes.flatMap((p, n) => (k.seenNode(n) ? [] : [{ ...p, w: BLIND }]))];
  const reach = (radius * 0.95) ** 2; for (const t of taken) for (const g of goals) if ((g.x - t.x) ** 2 + (g.z - t.z) ** 2 < reach) g.w = 0;
  return uavs.map((from) => {
    let best = 0, to: { x: number; z: number } | null = null;
    for (const c of goals) if (c.w > 0) {
      let gain = 0; for (const g of goals) if ((g.x - c.x) ** 2 + (g.z - c.z) ** 2 < reach) gain += g.w;
      const score = gain / (Math.hypot(c.x - from.x, c.z - from.z) + radius) ** 1.6; if (score > best) { best = score; to = c; }
    }
    if (to) { const { x, z } = to; for (const g of goals) if ((g.x - x) ** 2 + (g.z - z) ** 2 < reach) g.w = 0; return { x, z }; } // UAV sau không giành chỗ này
    return null;
  });
}
