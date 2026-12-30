/** Bề rộng con đường chính trong ảnh, đo từ mặt nạ YOLO. Làm giống research_core/uav/width.py. */
const MIN_AXIS = 8, MIN_HALF = 3, WINDOW = 4, CLOSE = 3;

/** Khoảng cách tới điểm gần nhất có `on` = 0 (Felzenszwalb và Huttenlocher). */
function distance(on: Uint8Array, w: number, h: number): Float64Array {
  const INF = 1e12, d = Float64Array.from(on, (v) => (v ? INF : 0)), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (at: number, step: number, len: number) => {
    for (let q = 0; q < len; q++) f[q] = d[at + q * step];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
      while (s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k])); }
      v[++k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, i = 0; q < len; q++) { while (z[i + 1] < q) i++; d[at + q * step] = (q - v[i]) ** 2 + f[v[i]]; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  return d.map(Math.sqrt);
}

/** Theo điểm ảnh của mặt nạ; null khi không thấy đủ mặt đường. */
export function roadWidthPx(road: Uint8Array, w: number, h: number): number | null {
  if (!road.includes(1) || !road.includes(0)) return null;
  const pad = CLOSE + 1, W = w + 2 * pad, H = h + 2 * pad, gap = distance(road.map((v) => 1 - v), w, h), near = new Uint8Array(W * H).fill(1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) near[(y + pad) * W + x + pad] = +(gap[y * w + x] <= CLOSE);
  if (!near.includes(0)) return null;
  const far = distance(near, W, H), closed = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) closed[y * w + x] = +(far[(y + pad) * W + x + pad] > CLOSE);
  if (!closed.includes(0) || !closed.includes(1)) return null;
  const half = distance(closed, w, h), found: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = half[y * w + x]; if (v < MIN_HALF || v >= Math.min(x + 1, w - x, y + 1, h - y)) continue; // sát mép ảnh thì không thấy hết đường
    let top = true;
    for (let j = Math.max(0, y - WINDOW); top && j <= Math.min(h - 1, y + WINDOW); j++) for (let i = Math.max(0, x - WINDOW); i <= Math.min(w - 1, x + WINDOW); i++) if (half[j * w + i] > v + 1e-6) { top = false; break; }
    if (top) found.push(2 * v - 1);
  }
  if (found.length < MIN_AXIS) return null;
  found.sort((a, b) => a - b); let left = found.reduce((s, v) => s + v * v, 0) / 2; // lối vào nhà hẹp hơn đường nên được tính nhẹ hơn
  for (const v of found) { left -= v * v; if (left <= 0) return v; }
  return found[found.length - 1];
}
/** Như trên, từ kết quả YOLO chạy trong trình duyệt. */
export const liveWidthPx = (l: { mask: ArrayLike<number>; maskWidth: number; maskHeight: number; detections: { cls: string }[] }) =>
  roadWidthPx(Uint8Array.from(l.mask, (id) => +(id > 0 && ["road_clear", "road_blocked", "vehicle"].includes(l.detections[id - 1].cls))), l.maskWidth, l.maskHeight);
/** Bề ngang mặt đất thấy trong ảnh, mét. */
export const groundWidth = (altitude: number, hfov: number) => 2 * altitude * Math.tan((hfov * Math.PI) / 360);
