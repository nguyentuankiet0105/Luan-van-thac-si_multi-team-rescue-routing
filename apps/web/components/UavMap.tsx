"use client";
import { useEffect, useMemo } from "react";
import type { Graph, UavImage } from "@/lib/types";
import type { Pt } from "@/lib/sim";
import { useBaseMap } from "./useBaseMap";

export default function UavMap({ graph, images, selected, onPick }: {
  graph: Graph; images: UavImage[]; selected: number; onPick: (i: number) => void;
}) {
  const bounds = useMemo(() => images.flatMap((i) => i.footprint) as Pt[], [images]);
  const { box, ctx } = useBaseMap(graph, bounds);
  useEffect(() => {
    if (!ctx) return;
    const { L, map } = ctx;
    const group = L.layerGroup().addTo(map);
    images.forEach((img, i) => {
      L.polygon(img.footprint, { color: "#1b64be", weight: 2, fillOpacity: 0.15 }).on("click", () => onPick(i)).addTo(group);
      L.marker([img.pose.lat, img.pose.lon], {
        icon: L.divIcon({ className: `shot${i === selected ? " shot-on" : ""}`, html: String(i + 1), iconSize: [28, 28] }),
        zIndexOffset: i === selected ? 500 : 0,
      }).on("click", () => onPick(i)).addTo(group);
    });
    return () => { group.remove(); };
  }, [ctx, images, selected, onPick]);
  return <div className="mapwrap"><div ref={box} className="map" role="application" aria-label="Vị trí chụp ảnh UAV" /></div>;
}
