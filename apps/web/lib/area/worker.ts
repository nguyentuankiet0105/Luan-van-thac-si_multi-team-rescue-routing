/* Tải và giải nén dữ liệu bản đồ ở luồng riêng để trang không bị khựng. */
import { type Row, fetchRows, fetchTiles } from "./overture";
import { fetchGoogle, fetchRaster } from "./satellite";
import type { AskData, GotData, Reply } from "./types";

const hex = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
const plain = (r: Row) => { let s = ""; for (const b of r.geometry) s += hex[b]; return { ...r, geometry: s }; };

self.onmessage = async ({ data: { lat, lon, size } }: MessageEvent<AskData>) => {
  const kx = Math.cos((lat * Math.PI) / 180) * 111320, ky = 110650, ring = (m: number): [number, number, number, number] => [lon - m / kx, lat - m / ky, lon + m / kx, lat + m / ky];
  const say = (r: Reply<GotData>, move: Transferable[] = []) => self.postMessage(r, { transfer: move }); let mb = 0;
  try {
    // 2400 và 1300 m là FAR và RING trong scripts/build_scene3d.py
    const on = (n: number) => { mb += n / 1e6; say({ step: "data", mb }); }, sky = <T>(p: Promise<T>, none: T) => p.catch((e) => { console.warn("Không tải được dữ liệu vệ tinh", e); return none; }); // thiếu thì vẫn dựng được bằng bản đồ
    const [{ release, rows }, tiles, google, raster] = await Promise.all([fetchRows(ring(2400), ring(1350), on), fetchTiles(ring(size / 2 + 200)), sky(fetchGoogle(ring(1300), ring(size / 2 + 50), on), []), sky(fetchRaster(lat, lon, 1350, on), null)]);
    rows.google = google;
    const text = new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k, l]) => [k, l.map(plain)])), (_, v) => (typeof v === "bigint" ? Number(v) : v)));
    say({ done: { release, rows: text, tiles, raster } }, [text.buffer]);
  } catch (e) { console.error(e); say({ error: String(e), known: false }); }
};
