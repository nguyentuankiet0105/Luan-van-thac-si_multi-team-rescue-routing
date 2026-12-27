"use client";
import "leaflet/dist/leaflet.css";
import type { LatLngBoundsExpression, LayerGroup, Map as LMap, Renderer } from "leaflet";
import { useEffect, useRef, useState } from "react";
import type { Graph } from "@/lib/types";

type LeafletModule = typeof import("leaflet");
export interface MapCtx { L: LeafletModule; map: LMap; canvas: Renderer; svg: Renderer; roads: LayerGroup }

/** Bản đồ nền xám nhạt. Mạng đường riêng chỉ được vẽ khi không tải được nền, để bản đồ không bị chồng hai lớp đường. */
export function useBaseMap(graph: Graph, bounds: LatLngBoundsExpression) {
  const box = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<MapCtx | null>(null);
  const fit = useRef(bounds);
  fit.current = bounds;
  useEffect(() => {
    let map: LMap | undefined;
    let live = true;
    import("leaflet").then((m) => {
      if (!live || !box.current) return;
      const L = (m.default ?? m) as LeafletModule;
      map = L.map(box.current, { zoomSnap: 0.25, zoomControl: false });
      L.control.zoom({ position: "topright", zoomInTitle: "Phóng to", zoomOutTitle: "Thu nhỏ" }).addTo(map);
      map.attributionControl.setPrefix(false);
      map.fitBounds(fit.current, { paddingTopLeft: [36, 36], paddingBottomRight: [36, 64] });
      const canvas = L.canvas({ padding: 0.4, tolerance: 6 }), svg = L.svg({ padding: 0.6 });
      const base = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, className: "basetiles", attribution: "© OpenStreetMap contributors, Overture Maps",
      });
      base.once("tileerror", () => {
        if (!live || !map) return;
        const big = new Set(["motorway", "trunk", "primary", "secondary"]);
        for (const major of [false, true])
          L.polyline(graph.edges.filter((e) => big.has(e.cls) === major).map((e) => e.geom), {
            renderer: canvas, color: major ? "#c3c9cf" : "#d6dade", weight: major ? 2.5 : 1.2, interactive: false,
          }).addTo(map).bringToBack();
      });
      base.addTo(map);
      setCtx({ L, map, canvas, svg, roads: L.layerGroup().addTo(map) });
    });
    return () => { live = false; map?.remove(); setCtx(null); };
  }, [graph]);
  return { box, ctx };
}
