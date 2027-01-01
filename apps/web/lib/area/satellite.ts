import { type Box, type Row, get, readParquet } from "./overture";

/* Dấu nhà và chiều cao nhà Google trích từ ảnh vệ tinh rồi mở công khai (Open Buildings, CC BY 4.0), đọc thẳng từ kho gốc.
   Cùng cách làm với fetch_google và fetch_raster trong scripts/satellite.py; phần đối chiếu và gộp nằm ở Python. */
const VIDA = "https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/", DIR = "vida/google-microsoft-osm-open-buildings/geoparquet/by_country_s2/";
const GCS = "https://storage.googleapis.com/download/storage/v1/b/open-buildings-temporal-data/o/", YEAR = 2023;
/** Lưới 1 m: `presence` là xác suất có nhà × 200, `height` là nửa mét. Hàng đầu là phía bắc, gốc tây bắc ở (x0, y0) UTM. */
export interface Raster { w: number; h: number; x0: number; y0: number; step: 1; zone: number; presence: Uint8Array<ArrayBuffer>; height: Uint8Array<ArrayBuffer> }
type OnBytes = (n: number) => void;

/** Mã ô S2 mức 30 chứa điểm này. */
export function s2Cell(lat: number, lon: number): bigint {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180, p = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)], [x, y, z] = p;
  const axis = [0, 1, 2].reduce((m, i) => (Math.abs(p[i]) > Math.abs(p[m]) ? i : m), 0), face = axis + (p[axis] < 0 ? 3 : 0);
  const [u, v] = [[y / x, z / x], [-x / y, z / y], [-x / z, -y / z], [z / x, y / x], [z / y, -x / y], [-y / z, -x / z]][face];
  const ij = (w: number) => Math.min(2 ** 30 - 1, Math.max(0, Math.floor((w >= 0 ? 0.5 * Math.sqrt(1 + 3 * w) : 1 - 0.5 * Math.sqrt(1 - 3 * w)) * 2 ** 30)));
  const i = ij(u), j = ij(v), order = [[0, 1, 3, 2], [0, 3, 1, 2], [3, 2, 0, 1], [3, 1, 2, 0]]; let turn = face & 1, out = BigInt(face);
  for (let s = 29; s >= 0; s--) { const at = order[turn][2 * ((i >> s) & 1) + ((j >> s) & 1)]; out = (out << 2n) | BigInt(at); turn ^= [1, 0, 0, 3][at]; }
  return (out << 1n) | 1n;
}

/** Kinh vĩ độ sang UTM, mét (chuỗi Krüger). */
export function utm(lon: number, lat: number, zone: number): [number, number] {
  const f = 1 / 298.257223563, n = f / (2 - f), A = (6378137 / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64), e = (2 * Math.sqrt(n)) / (1 + n);
  const al = [n / 2 - (2 * n ** 2) / 3 + (5 * n ** 3) / 16, (13 * n ** 2) / 48 - (3 * n ** 3) / 5, (61 * n ** 3) / 240], phi = (lat * Math.PI) / 180, lam = ((lon - (zone * 6 - 183)) * Math.PI) / 180;
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi))), xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let x = eta, y = xi; al.forEach((a, i) => { const j = 2 * (i + 1); x += a * Math.cos(j * xi) * Math.sinh(j * eta); y += a * Math.sin(j * xi) * Math.cosh(j * eta); });
  return [500000 + 0.9996 * A * x, 0.9996 * A * y + (lat < 0 ? 1e7 : 0)];
}

/** Dấu nhà Google trong vùng. Ngoài `frame` chỉ giữ nhà lớn, vì ở đó cảnh chỉ dựng khối đơn giản. */
export async function fetchGoogle(box: Box, frame: Box, onBytes: OnBytes): Promise<Row[]> {
  const keys: string[] = []; let token = "";
  do {
    const page = await (await get(`${VIDA}?list-type=2&prefix=${DIR}${token && `&continuation-token=${encodeURIComponent(token)}`}`)).text();
    keys.push(...Array.from(page.matchAll(/<Key>([^<]+\.parquet)<\/Key>/g), (m) => m[1])); token = page.match(/<NextContinuationToken>([^<]+)</)?.[1] ?? "";
  } while (token);
  const [w, s, e, n] = box, spots = [s, (s + n) / 2, n].flatMap((a) => [w, (w + e) / 2, e].map((b) => s2Cell(a, b)));
  const files = keys.filter((k) => {
    const name = k.slice(k.lastIndexOf("/") + 1, -8); if (!/^-?\d+$/.test(name)) return false;
    const cell = BigInt.asUintN(64, BigInt(name)), half = cell & -cell; return spots.some((p) => (p > cell ? p - cell : cell - p) < half);
  });
  const m2 = 111320 * Math.cos((s * Math.PI) / 180) * 110650;
  const keep = ({ bf_source, bbox: b }: Row) => bf_source === "google" && ((b.xmax - b.xmin) * (b.ymax - b.ymin) * m2 > 60 || (b.xmax > frame[0] && b.xmin < frame[2] && b.ymax > frame[1] && b.ymin < frame[3]));
  const rows = await Promise.all(files.map((k) => readParquet(VIDA + k.split("/").map(encodeURIComponent).join("/"), { columns: ["geometry", "bf_source", "bbox"], keep }, box, onBytes)));
  return rows.flat().map((r) => ({ geometry: r.geometry }) as Row);
}

interface Source { uris: string[]; affineTransform: { scaleX: number; translateX: number; scaleY: number; translateY: number }; dimensions: { width: number; height: number } }
const inflate = async (b: ArrayBuffer) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());

/** Một file GeoTIFF của bộ này: bản thu nhỏ một nửa (1 m một ô), đọc từng mảnh. Chỉ hiểu đúng kiểu file mà bộ này dùng. */
async function openTiff(url: string, width: number, onBytes: OnBytes) {
  const range = async (a: number, b: number) => { const x = await (await get(url, { headers: { Range: `bytes=${a}-${b - 1}` } })).arrayBuffer(); onBytes(x.byteLength); return x; };
  const head = new DataView(await range(0, 131072)); if (head.getUint32(0) !== 0x49492a00) throw new Error("TIFF lạ");
  for (let at = head.getUint32(4, true); at; ) {
    const n = head.getUint16(at, true), tag = new Map<number, [type: number, count: number, value: number]>();
    for (let i = 0; i < n; i++) { const p = at + 2 + i * 12, type = head.getUint16(p + 2, true); tag.set(head.getUint16(p, true), [type, head.getUint32(p + 4, true), type === 3 ? head.getUint16(p + 8, true) : head.getUint32(p + 8, true)]); }
    const v = (t: number) => tag.get(t)?.[2];
    if (v(256) === width) {
      if (v(259) !== 8 || v(317) !== 3 || v(284) !== 2) throw new Error("TIFF lạ");
      const size = v(322)!, cols = Math.ceil(width / size), rows = Math.ceil(v(257)! / size), [, count, where] = tag.get(324)!, long = v(325)!;
      const table = long + count * 4 <= head.byteLength && where + count * 4 <= head.byteLength ? { d: head, o: 0 } : { d: new DataView(await range(Math.min(where, long), Math.max(where, long) + count * 4)), o: Math.min(where, long) };
      return { size, cols, rows, tile: async (band: number, r: number, c: number) => {
        const k = band * rows * cols + r * cols + c, a = table.d.getUint32(where - table.o + k * 4, true), len = table.d.getUint32(long - table.o + k * 4, true); if (!len) return null;
        const b = await inflate(await range(a, a + len)), out = new Float32Array(size * size), bytes = new DataView(new ArrayBuffer(4)), line = size * 4;
        for (let y = 0; y < size; y++) { // bộ dự đoán số thực: cộng dồn theo byte, bốn mặt phẳng byte từ cao xuống thấp
          const o = y * line; for (let x = 1; x < line; x++) b[o + x] += b[o + x - 1];
          for (let x = 0; x < size; x++) { for (let q = 0; q < 4; q++) bytes.setUint8(q, b[o + q * size + x]); out[y * size + x] = bytes.getFloat32(0); }
        }
        return out;
      } };
    }
    at = head.getUint32(at + 2 + n * 12, true);
  }
  throw new Error("TIFF không có bản thu nhỏ");
}

/** Lưới có nhà và chiều cao quanh một điểm. null nếu nơi này không có dữ liệu. */
export async function fetchRaster(lat: number, lon: number, reach: number, onBytes: OnBytes): Promise<Raster | null> {
  const zone = Math.floor((lon + 180) / 6) + 1, top = (s2Cell(lat, lon) >> 56n).toString(16).padStart(2, "0"), file = (name: string) => `${GCS}${encodeURIComponent(name)}?alt=media`;
  const r = await fetch(file(`v1/manifests/${top}_EPSG_${(lat >= 0 ? 32600 : 32700) + zone}_${YEAR}_06_30.json`)); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const man = (await r.json()) as { uriPrefix: string; tilesets: { sources: Source[] }[] }, [cx, cy] = utm(lon, lat, zone).map(Math.round), n = Math.round(reach) * 2, x0 = cx - n / 2, y0 = cy + n / 2;
  const out: Raster = { w: n, h: n, x0, y0, step: 1, zone, presence: new Uint8Array(n * n), height: new Uint8Array(n * n) }, jobs: (() => Promise<void>)[] = [];
  for (const { uris, affineTransform: a, dimensions: d } of man.tilesets.flatMap((t) => t.sources)) {
    const W = Math.round(d.width * a.scaleX), H = Math.round(-d.height * a.scaleY), dx = x0 - a.translateX, dy = a.translateY - y0; // góc tây bắc của vùng, tính trong file
    if (dx >= W || dy >= H || dx + n <= 0 || dy + n <= 0) continue;
    const tiff = await openTiff(file((man.uriPrefix + uris[0]).replace(/^gs:\/\/[^/]+\//, "")), W, onBytes), S = tiff.size;
    for (let r = Math.max(0, Math.floor(dy / S)); r < Math.min(tiff.rows, Math.ceil((dy + n) / S)); r++) for (let c = Math.max(0, Math.floor(dx / S)); c < Math.min(tiff.cols, Math.ceil((dx + n) / S)); c++)
      for (const [band, into, scale, most] of [[2, out.presence, 200, 200], [1, out.height, 2, 255]] as const) jobs.push(async () => {
        const px = await tiff.tile(band, r, c); if (!px) return;
        for (let y = Math.max(0, dy - r * S); y < Math.min(S, dy + n - r * S); y++) for (let x = Math.max(0, dx - c * S); x < Math.min(S, dx + n - c * S); x++) {
          const v = px[y * S + x], k = (r * S + y - dy) * n + c * S + x - dx; if (v > 0) into[k] = Math.max(into[k], Math.min(most, Math.round(v * scale)));
        }
      });
  }
  if (!jobs.length) return null;
  await Promise.all(Array.from({ length: 8 }, async () => { for (let j; (j = jobs.pop()); ) await j(); }));
  return out;
}
