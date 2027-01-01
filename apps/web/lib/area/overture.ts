import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";

/* Đọc thẳng dữ liệu mở Overture Maps (OpenStreetMap, Microsoft, Google, Meta) trên S3 công khai, không qua máy chủ trung gian.
   Mỗi lớp là nhiều file GeoParquet xếp theo vị trí; manifest cho biết file nào phủ vùng nào, nên chỉ phải tải vài khối. */
const CATALOG = "https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/stac/", DATA = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/";
export type Box = [w: number, s: number, e: number, n: number];
interface Layer { type?: string; columns: string[]; keep?: (r: Row) => boolean; /** Sửa từng dòng trước khi gửi cho Python. */ fix?: (r: Row) => Row }
export type Row = Record<string, unknown> & { bbox: { xmin: number; xmax: number; ymin: number; ymax: number }; geometry: Uint8Array };

// Tên lớp khớp LAYERS trong scripts/build_scene3d.py. Python cần thêm cột nào thì thêm vào đây.
const LAYERS: Record<string, Layer> = {
  segment: { type: "segment", columns: ["id", "geometry", "bbox", "subtype", "class", "names", "connectors", "road_flags", "width_rules", "level_rules"], keep: (r) => r.subtype === "road" },
  building: { type: "building", columns: ["id", "geometry", "bbox", "names", "height", "num_floors", "sources"], fix: ({ sources, ...r }) => ({ ...r, dataset: (sources as { dataset: string }[] | null)?.[0]?.dataset ?? null }) as Row },
  water: { type: "water", columns: ["id", "geometry", "bbox", "names", "class"] },
  use: { type: "land_use", columns: ["id", "geometry", "bbox", "class"], keep: (r) => ["grass", "park", "pitch"].includes(r.class as string) },
  place: { type: "place", columns: ["id", "geometry", "bbox", "names", "confidence", "operating_status", "basic_category"] },
};
const meets = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export async function get(url: string, init?: RequestInit): Promise<Response> {
  for (let k = 0; ; k++) {
    try { const r = await fetch(url, init); if (r.ok) return r; if (r.status < 500 || k > 1) throw new Error(`HTTP ${r.status}`); } catch (e) { if (k > 1) throw e; }
    await new Promise((ok) => setTimeout(ok, 600 * (k + 1)));
  }
}

/** Các dòng của một file GeoParquet nằm trong vùng, chỉ tải những khối phủ vùng đó. */
export async function readParquet(url: string, layer: Layer, box: Box, onBytes: (n: number) => void): Promise<Row[]> {
  const byteLength = Number((await get(url, { method: "HEAD" })).headers.get("content-length"));
  const file = { byteLength, slice: async (a: number, b = byteLength) => { const x = await (await get(url, { headers: { Range: `bytes=${a}-${b - 1}` } })).arrayBuffer(); onBytes(x.byteLength); return x; } };
  const metadata = await parquetMetadataAsync(file, { geoparquet: false }), out: Row[] = []; let from = 0;
  const jobs = metadata.row_groups.flatMap((g) => {
    const rowStart = from; from += Number(g.num_rows);
    const edge = (k: string, side: "min_value" | "max_value") => Number(g.columns.find((c) => c.meta_data?.path_in_schema.join(".") === `bbox.${k}`)?.meta_data?.statistics?.[side] ?? (side === "min_value" ? -1e9 : 1e9));
    return meets([edge("xmin", "min_value"), edge("ymin", "min_value"), edge("xmax", "max_value"), edge("ymax", "max_value")], box) ? [{ rowStart, rowEnd: from }] : [];
  });
  for (const span of jobs) {
    const rows = (await parquetReadObjects({ file, metadata, compressors, columns: layer.columns, utf8: false, ...span })) as Row[];
    for (const r of rows) if (meets([r.bbox.xmin, r.bbox.ymin, r.bbox.xmax, r.bbox.ymax], box) && (!layer.keep || layer.keep(r))) out.push(layer.fix ? layer.fix(r) : r);
  }
  return out;
}

/** Mọi dòng của năm lớp nằm trong vùng này. `onBytes` báo số byte đã tải. */
export async function fetchRows(box: Box, near: Box, onBytes: (n: number) => void): Promise<{ release: string; rows: Record<string, Row[]> }> {
  const release = ((await (await get(`${CATALOG}catalog.json`)).json()) as { latest: string }).latest;
  const manifest = (await (await get(`${CATALOG}${release}/manifest.geojson`)).json()) as { features: { bbox: Box; properties: { ovt_type: string; rel_path: string } }[] };
  const rows = Object.fromEntries(await Promise.all(Object.entries(LAYERS).map(async ([name, layer]) => {
    const area = name === "building" || name === "place" ? near : box; // nhà và cửa hàng ở xa không được dựng
    const files = manifest.features.filter((f) => f.properties.ovt_type === layer.type && meets(f.bbox, area));
    return [name, (await Promise.all(files.map((f) => readParquet(DATA + f.properties.rel_path, layer, area, onBytes)))).flat()];
  })));
  return { release, rows };
}

/** Mảnh độ cao AWS Terrain Tiles phủ vùng này, điểm ảnh thô RGBA theo khóa "x/y". */
export async function fetchTiles(box: Box, zoom = 13): Promise<Record<string, Uint8Array>> {
  const n = 2 ** zoom, col = (lon: number) => Math.floor(((lon + 180) / 360) * n), row = (lat: number) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
  const jobs: Promise<[string, Uint8Array]>[] = [];
  for (let x = col(box[0]); x <= col(box[2]); x++) for (let y = row(box[3]); y <= row(box[1]); y++) jobs.push((async () => {
    const blob = await (await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`)).blob();
    // Màu là số đo độ cao nên không được để trình duyệt chỉnh màu.
    const img = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }), g = new OffscreenCanvas(256, 256).getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0); return [`${x}/${y}`, new Uint8Array(g.getImageData(0, 0, 256, 256).data.buffer)];
  })());
  return Object.fromEntries(await Promise.all(jobs));
}
