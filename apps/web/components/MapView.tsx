"use client";
import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LMap, Renderer } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { TEAM_COLORS, schedule, hazardText } from "@/lib/data";
import type { Epoch, Graph, Plan, Run, UavImage } from "@/lib/types";

type LeafletModule = typeof import("leaflet");
interface Props {
  graph: Graph;
  run?: Run;
  epoch?: Epoch;
  plan?: Plan;
  vehicle?: string; // tô trạng thái cạnh theo góc nhìn của phương tiện này; bỏ trống = nặng nhất trong các đội
  team?: number | null; // chỉ vẽ một đội
  changedOnly?: boolean;
  uav?: UavImage[];
  onEdge?: (id: number) => void;
  onUav?: (index: number) => void;
}

const STATE_STYLE = {
  BLOCKED: { color: "#dc3c3d", weight: 3, opacity: 0.9 },
  CONDITIONAL: { color: "#e09a00", weight: 3, opacity: 0.9 },
  AVAILABLE: { color: "#8fb3d9", weight: 2.5, opacity: 0.9 },
} as const;
const ORDER = ["AVAILABLE", "CONDITIONAL", "BLOCKED"] as const;

export default function MapView(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [ctx, setCtx] = useState<{ L: LeafletModule; map: LMap; canvas: Renderer; layer: LayerGroup } | null>(null);
  const [tiles, setTiles] = useState(true);
  const { graph, run, epoch, plan, vehicle, team, changedOnly, uav, onEdge, onUav } = p;

  // Bản đồ nền và mạng đường: chỉ dựng lại khi đổi đồ thị.
  useEffect(() => {
    let map: LMap | undefined;
    let live = true;
    import("leaflet").then((m) => {
      if (!live || !box.current) return;
      const L = (m.default ?? m) as LeafletModule;
      map = L.map(box.current, { zoomControl: true, preferCanvas: true, zoomSnap: 0.25 });
      const lats = graph.nodes.map((n) => n[0]), lons = graph.nodes.map((n) => n[1]);
      map.fitBounds([[Math.min(...lats), Math.min(...lons)], [Math.max(...lats), Math.max(...lons)]]);
      const base = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, opacity: 0.45, attribution: "© OpenStreetMap contributors, Overture Maps",
      });
      base.on("tileerror", () => live && setTiles(false));
      base.addTo(map);
      const canvas = L.canvas({ padding: 0.4 });
      const big = new Set(["motorway", "trunk", "primary", "secondary"]);
      for (const major of [false, true])
        L.polyline(graph.edges.filter((e) => big.has(e.cls) === major).map((e) => e.geom), {
          renderer: canvas, color: major ? "#8d949c" : "#b9bec4", weight: major ? 2 : 1, interactive: false,
        }).addTo(map);
      setCtx({ L, map, canvas, layer: L.layerGroup().addTo(map) });
    });
    return () => { live = false; map?.remove(); setCtx(null); };
  }, [graph]);

  useEffect(() => {
    if (!ctx) return;
    const { L, canvas, layer } = ctx;
    layer.clearLayers();
    if (epoch) {
      const only = changedOnly ? new Set(epoch.changed_edges) : null;
      for (const [id, info] of Object.entries(epoch.edges)) {
        if (only && !only.has(+id)) continue;
        const states = vehicle ? [info.s[vehicle]] : Object.values(info.s);
        const s = ORDER[Math.max(...states.map((x) => ORDER.indexOf(x)))];
        L.polyline(graph.edges[+id].geom, { renderer: canvas, ...STATE_STYLE[s] })
          .bindTooltip(hazardText(info.h) || "Không có nguy cơ", { sticky: true })
          .on("click", () => onEdge?.(+id)).addTo(layer);
      }
    }
    uav?.forEach((img, i) => {
      L.polygon(img.footprint, { color: "#191919", weight: 1.5, fillOpacity: 0.12 })
        .bindTooltip(`Ảnh ${i + 1}: ${img.detections.length} phát hiện`).on("click", () => onUav?.(i)).addTo(layer);
      L.marker(img.footprint[0], { icon: L.divIcon({ className: "pin pin-uav", html: String(i + 1), iconSize: [22, 22] }) })
        .on("click", () => onUav?.(i)).addTo(layer);
    });
    if (run && epoch) {
      const order = new Map<number, [number, number]>();
      if (plan)
        schedule(run, epoch, plan).forEach((tp, k) => {
          if (team != null && team !== k) return;
          const pts = tp.stops.flatMap((s) => s.leg.p.flatMap((c) => {
            const g = graph.edges[Math.abs(c) - 1].geom;
            return c > 0 ? g : [...g].reverse();
          }));
          tp.stops.forEach((s, i) => order.set(s.site, [k, i + 1]));
          if (!pts.length) return;
          L.polyline(pts, { renderer: canvas, color: "#fff", weight: 7, opacity: 0.9, interactive: false }).addTo(layer);
          L.polyline(pts, { renderer: canvas, color: TEAM_COLORS[k], weight: 4 })
            .bindTooltip(`Đội ${run.teams[k].id}: ${run.vehicles[run.teams[k].vehicle]}`, { sticky: true }).addTo(layer);
        });
      run.sites.forEach((s, i) => {
        const o = order.get(i);
        const pos = graph.nodes[s.node];
        L.marker([pos[0], pos[1]], {
          icon: L.divIcon({
            className: `pin ${o ? "pin-stop" : "pin-site"}`, html: o ? String(o[1]) : "", iconSize: o ? [20, 20] : [12, 12],
          }),
        }).bindTooltip(`${s.id}: ${s.people} người${o ? `, đội ${run.teams[o[0]].id} đến thứ ${o[1]}` : ", chưa có đội"}`)
          .on("add", (e) => { if (o) (e.target.getElement() as HTMLElement).style.background = TEAM_COLORS[o[0]]; })
          .addTo(layer);
      });
      const byNode = new Map<number, number[]>();
      run.teams.forEach((t, k) => byNode.set(t.node, [...(byNode.get(t.node) ?? []), k]));
      for (const [n, ks] of byNode)
        L.marker([graph.nodes[n][0], graph.nodes[n][1]], {
          icon: L.divIcon({ className: "pin pin-base", html: ks.map((k) => run.teams[k].id).join(" "), iconSize: [22 * ks.length + 8, 20] }),
          zIndexOffset: 500,
        }).bindTooltip(`Căn cứ: ${ks.map((k) => run.vehicles[run.teams[k].vehicle]).join(", ")}`).addTo(layer);
    }
  }, [ctx, graph, run, epoch, plan, vehicle, team, changedOnly, uav, onEdge, onUav]);

  return (
    <div className="mapwrap">
      <div ref={box} className="map" role="application" aria-label="Bản đồ mạng đường và tuyến cứu hộ" />
      {!tiles && <div className="mapnote">Không tải được nền OpenStreetMap; đang hiện mạng đường của hệ thống.</div>}
      {epoch && (
        <ul className="maplegend">
          <li><i style={{ background: "#dc3c3d" }} />Bị chặn</li>
          <li><i style={{ background: "#e09a00" }} />Có điều kiện</li>
          <li><i style={{ background: "#8fb3d9" }} />Có nguy cơ, vẫn đi được</li>
        </ul>
      )}
    </div>
  );
}
