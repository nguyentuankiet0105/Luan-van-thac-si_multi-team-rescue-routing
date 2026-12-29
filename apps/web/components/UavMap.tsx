"use client";
import { useEffect, useMemo } from "react";
import type { Graph, UavImage } from "@/lib/types";
import type { Pt } from "@/lib/sim";
import { verdict } from "@/lib/yolo";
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
      // Ảnh chụp gần nhau thì xếp nhãn cạnh nhau thay vì đè lên nhau.
      const near = images.slice(0, i).filter((o) => Math.hypot(o.pose.lat - img.pose.lat, o.pose.lon - img.pose.lon) < 0.0015).length;
      L.polygon(img.footprint, { color: verdict(img.blocked).state === "BLOCKED" ? "#b3261e" : "#1b64be", weight: 2, fillOpacity: 0.15 }).on("click", () => onPick(i)).addTo(group);
      L.marker([img.pose.lat, img.pose.lon], {
        icon: L.divIcon({ className: `shot${verdict(img.blocked).state === "BLOCKED" ? " shot-bad" : ""}${i === selected ? " shot-on" : ""}`, html: String(i + 1), iconSize: [28, 28], iconAnchor: [14 - near * 31, 14] }),
        zIndexOffset: i === selected ? 500 : 0,
      }).on("click", () => onPick(i)).addTo(group);
    });
    return () => { group.remove(); };
  }, [ctx, images, selected, onPick]);
  return <div className="mapwrap"><div ref={box} className="map" role="application" aria-label="Vị trí chụp ảnh UAV" /></div>;
}
