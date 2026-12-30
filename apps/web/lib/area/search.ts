import type { LatLon } from "./types";

export interface Found extends LatLon { name: string; detail: string }
/** Hiểu "16.46, 107.59" và liên kết Google Maps có tọa độ. */
export function readCoords(q: string): LatLon | null {
  const m = q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? q.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return null; const lat = +m[1], lon = +m[2]; return Math.abs(lat) < 80 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
/** Tìm địa danh qua Nominatim của OpenStreetMap. Chỉ gọi khi người dùng bấm Tìm, đúng quy định sử dụng của dịch vụ. */
export async function search(q: string): Promise<Found[]> {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "6", "accept-language": "vi" })}`); if (!r.ok) throw new Error(String(r.status));
  return ((await r.json()) as { lat: string; lon: string; name: string; display_name: string }[]).map((x) => ({ lat: +x.lat, lon: +x.lon, name: x.name || x.display_name.split(",")[0], detail: x.display_name }))
    .filter((x, i, all) => all.findIndex((y) => y.detail === x.detail) === i); // cùng một địa chỉ thì chỉ hiện một lần
}
