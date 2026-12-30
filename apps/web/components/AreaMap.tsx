"use client";
import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { type LatLon, type Mark, REPORTS } from "@/lib/area/types";
import type { Graph, UavImage } from "@/lib/types";

type Leaflet = typeof import("leaflet");
const TONE = { site: "#d9480f", station: "#0a6e8a", report: "#b3261e" };

/** Bản đồ chọn khu và đặt dữ liệu. Bấm vào bản đồ gọi `onPick`; bấm vào ký hiệu đã đặt gọi `onDrop`. */
export default function AreaMap({ lat, lon, size, graph, marks, photos, onPick, onDrop }: {
  lat: number; lon: number; size: number; graph?: Graph; marks: Mark[]; photos: UavImage[]; onPick: (p: LatLon) => void; onDrop: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null), [ctx, setCtx] = useState<{ L: Leaflet; map: LMap; area: LayerGroup; roads: LayerGroup; pins: LayerGroup } | null>(null), [bare, setBare] = useState(false);
  const on = useRef({ onPick, onDrop }); on.current = { onPick, onDrop };
  useEffect(() => {
    let map: LMap | undefined, live = true;
    void import("leaflet").then((m) => {
      if (!live || !box.current) return;
      const L = (m.default ?? m) as Leaflet; map = L.map(box.current, { zoomControl: false, zoomSnap: 0.25 }).setView([lat, lon], 15);
      L.control.zoom({ position: "topright", zoomInTitle: "Phóng to", zoomOutTitle: "Thu nhỏ" }).addTo(map); map.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "basetiles", attribution: "© OpenStreetMap contributors, Overture Maps" }).once("tileerror", () => live && setBare(true)).addTo(map);
      map.on("click", (e) => on.current.onPick({ lat: e.latlng.lat, lon: e.latlng.wrap().lng }));
      const layer = () => L.layerGroup().addTo(map!); setCtx({ L, map, area: layer(), roads: layer(), pins: layer() });
    });
    return () => { live = false; map?.remove(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ctx) return; const { L, map, area } = ctx, dy = size / 2 / 110650, dx = size / 2 / (Math.cos((lat * Math.PI) / 180) * 111320);
    const b = L.latLngBounds([lat - dy, lon - dx], [lat + dy, lon + dx]);
    area.clearLayers(); L.rectangle(b, { color: "#1b64be", weight: 2.5, fillOpacity: graph ? 0 : 0.08, dashArray: "7 5", interactive: false }).addTo(area);
    if (!map.getBounds().pad(-0.05).contains(b) || graph) map.fitBounds(b, { padding: [24, 24] });
  }, [ctx, lat, lon, size, graph]);
  useEffect(() => {
    if (!ctx) return; ctx.roads.clearLayers(); if (!graph) return; const big = new Set(["motorway", "trunk", "primary", "secondary", "tertiary"]);
    for (const e of graph.edges) ctx.L.polyline(e.geom, { color: "#3f6fae", weight: big.has(e.cls) ? 4 : 2, opacity: 0.55, interactive: false }).addTo(ctx.roads);
  }, [ctx, graph]);
  useEffect(() => {
    if (!ctx) return; const { L, pins } = ctx; pins.clearLayers();
    for (const p of photos) L.polygon(p.footprint, { color: "#6a4ce2", weight: 2, fillOpacity: 0.2, interactive: false }).addTo(pins);
    marks.forEach((m, i) => {
      const text = m.type === "site" ? String(m.people) : m.type === "station" ? "T" : "!", name = m.type === "site" ? `${m.people} người chờ cứu${m.urgency ? `, ${["", "cần sớm", "nguy kịch"][m.urgency]}` : ""}${m.note ? ` (${m.note})` : ""}` : m.type === "station" ? "Trạm" : `${REPORTS[m.kind]}${m.kind === "flood_m" ? ` ${m.level.toLocaleString("vi-VN")} m` : ""}`;
      L.marker([m.lat, m.lon], { title: `${name}. Bấm để xóa`, alt: name, icon: L.divIcon({ className: "", iconSize: [28, 28], html: `<span class="areapin${m.type === "site" && m.urgency ? ` pin-u${m.urgency}` : ""}" style="--tone:${TONE[m.type]}">${text}</span>` }) }).on("click", () => on.current.onDrop(i)).addTo(pins);
    });
  }, [ctx, marks, photos]);
  return <div className="mapwrap areamap"><div className="map" ref={box} />{bare && !graph && <p className="mapnote">Không tải được nền bản đồ. Vẫn chọn được khu bằng ô tìm kiếm hoặc tọa độ.</p>}</div>;
}
