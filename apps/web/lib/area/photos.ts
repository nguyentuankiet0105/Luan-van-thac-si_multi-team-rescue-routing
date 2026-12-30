import exifr from "exifr";
import type { UavDetection } from "../types";
import { groundWidth, liveWidthPx } from "../width";
import { type Live, MIN_ROAD, detect } from "../yolo";
import type { PhotoInput } from "./types";

const KEEP = 1280; // cạnh dài của bản lưu
export interface Read { input: PhotoInput; src: string; oblique: boolean }

/** Đọc vị trí ghi trong ảnh, chạy YOLO, và thu nhỏ ảnh để lưu. Tất cả diễn ra trên máy người dùng. */
export async function readPhoto(f: File, name: string, conf: number): Promise<Read> {
  const tags = ((await exifr.parse(f, { gps: true, xmp: true, tiff: true, exif: true, mergeOutput: true }).catch(() => undefined)) ?? {}) as Record<string, unknown>;
  const n = (k: string) => { const v = parseFloat(String(tags[k])); return Number.isFinite(v) ? v : undefined; };
  const lat = n("latitude"), lon = n("longitude"), gps = lat != null && lon != null && (lat !== 0 || lon !== 0); // UAV chưa bắt được GPS ghi 0, 0
  const live = await detect(f, conf), k = Math.min(1, KEEP / Math.max(live.width, live.height)), w = Math.round(live.width * k), h = Math.round(live.height * k);
  const bitmap = await createImageBitmap(f, { resizeWidth: w, resizeHeight: h, resizeQuality: "medium" }), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d")!.drawImage(bitmap, 0, 0); bitmap.close();
  const alt = n("RelativeAltitude"), pitch = n("GimbalPitchDegree");
  // Chỉ đo bề rộng đường khi ảnh ghi độ cao bay và chụp gần thẳng xuống. Tiêu cự quy đổi 35 mm tính theo đường chéo khung hình.
  const oblique = pitch != null && pitch > -60, f35 = n("FocalLengthIn35mmFormat"), angle = f35 ? (Math.atan((21.63 * w) / Math.hypot(w, h) / f35) * 360) / Math.PI : 66;
  const px = alt && alt > 3 && !oblique && live.road.seen >= MIN_ROAD ? liveWidthPx(live) : null, wide = px ? Math.round(((px * groundWidth(alt!, angle)) / live.maskWidth) * 10) / 10 : null;
  return {
    src: c.toDataURL("image/jpeg", 0.82), oblique,
    input: {
      file: name, width: w, height: h, seen: live.road.seen, blocked: live.road.seen >= MIN_ROAD ? Math.round(live.road.blocked * 100) / 100 : null, road_width_m: wide, detections: shapes(live, w / live.maskWidth, h / live.maskHeight, k),
      ...(gps ? { lat, lon, heading: ((n("GimbalYawDegree") ?? n("FlightYawDegree") ?? 0) + 360) % 360, ...(alt && alt > 3 ? { altitude: alt } : {}) } : {}),
    },
  };
}

/** Đổi mặt nạ điểm ảnh thành các vòng bao, cùng khuôn với kết quả YOLO đã lưu. */
export function shapes(live: Pick<Live, "mask" | "maskWidth" | "maskHeight" | "detections">, sx: number, sy: number, k: number): Omit<UavDetection, "lat" | "lon">[] {
  const { mask, maskWidth: W, maskHeight: H } = live, next = new Map<number, Map<number, number[]>>(), at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : mask[y * W + x]), key = (x: number, y: number) => y * (W + 1) + x;
  const edge = (id: number, a: number, b: number) => { const m = next.get(id) ?? next.set(id, new Map()).get(id)!; m.set(a, [...(m.get(a) ?? []), b]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const id = at(x, y); if (!id) continue;
    if (at(x, y - 1) !== id) edge(id, key(x, y), key(x + 1, y)); if (at(x + 1, y) !== id) edge(id, key(x + 1, y), key(x + 1, y + 1));
    if (at(x, y + 1) !== id) edge(id, key(x + 1, y + 1), key(x, y + 1)); if (at(x - 1, y) !== id) edge(id, key(x, y + 1), key(x, y));
  }
  return live.detections.map((d, i) => {
    const m = next.get(i + 1), outline: number[][] = [];
    while (m?.size) {
      const start = m.keys().next().value!, ring: [number, number][] = []; let p = start;
      do { ring.push([p % (W + 1), Math.floor(p / (W + 1))]); const to = m.get(p)!, q = to.pop()!; if (!to.length) m.delete(p); p = q; } while (p !== start && m.has(p));
      if (ring.length < 12) continue; // vụn vài điểm ảnh
      const far = Math.floor(ring.length / 2), flat = [...thin(ring.slice(0, far + 1)), ...thin([...ring.slice(far), ring[0]]).slice(1, -1)];
      if (flat.length > 2) outline.push(flat.flatMap(([x, y]) => [Math.round(x * sx), Math.round(y * sy)]));
    }
    return { cls: d.cls, conf: Math.round(d.conf * 1000) / 1000, bbox: d.bbox.map((v) => Math.round(v * k)) as UavDetection["bbox"], outline };
  });
}
/** Douglas–Peucker, bỏ các bậc thang của điểm ảnh. */
function thin(p: [number, number][], eps = 1.4): [number, number][] {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo: [number, number][] = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!, dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy); let best = eps, at = -1;
    for (let i = a + 1; i < b; i++) { const d = l ? Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if (d > best) { best = d; at = i; } }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
