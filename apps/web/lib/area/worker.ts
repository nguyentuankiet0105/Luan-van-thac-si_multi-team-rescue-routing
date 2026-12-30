/* Tải và giải nén dữ liệu bản đồ ở luồng riêng để trang không bị khựng. */
import { type Row, fetchRows, fetchTiles } from "./overture";
import type { AskData, GotData, Reply } from "./types";

const hex = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
const plain = (r: Row) => { let s = ""; for (const b of r.geometry) s += hex[b]; return { ...r, geometry: s }; };

self.onmessage = async ({ data: { lat, lon, size } }: MessageEvent<AskData>) => {
  const kx = Math.cos((lat * Math.PI) / 180) * 111320, ky = 110650, ring = (m: number): [number, number, number, number] => [lon - m / kx, lat - m / ky, lon + m / kx, lat + m / ky];
  const say = (r: Reply<GotData>, move: Transferable[] = []) => self.postMessage(r, { transfer: move }); let mb = 0;
  try {
    // 2400 và 1300 m là FAR và RING trong scripts/build_scene3d.py
    const [{ release, rows }, tiles] = await Promise.all([fetchRows(ring(2400), ring(1350), (n) => { mb += n / 1e6; say({ step: "data", mb }); }), fetchTiles(ring(size / 2 + 200))]);
    const text = new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k, l]) => [k, l.map(plain)])), (_, v) => (typeof v === "bigint" ? Number(v) : v)));
    say({ done: { release, rows: text, tiles } }, [text.buffer]);
  } catch (e) { console.error(e); say({ error: String(e), known: false }); }
};
