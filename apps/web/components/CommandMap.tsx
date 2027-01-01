"use client";
import type { LayerGroup, Marker, Polyline } from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { TEAM_COLORS, hubName } from "@/lib/data";
import { advice, hubsOf, walkOf, walkerAt } from "@/lib/hubs";
import { type Field, crewAt, leftAt, shape } from "@/lib/field";
import type { Shelter } from "@/lib/shelter";
import type { Graph, Run } from "@/lib/types";
import { homeSvg, vehicleSvg } from "@/lib/vehicles";
import { useBaseMap } from "./useBaseMap";

export const URGENT = ["Chờ được", "Cần sớm", "Nguy kịch"];
const LOOK = {
  shut: { color: "#d13438", weight: 4, opacity: 0.9, dashArray: "" }, // chỉ huy đã biết là bị chặn
  secret: { color: "#8b3fc2", weight: 4, opacity: 0.8, dashArray: "3 6" }, // bị chặn thật nhưng chưa ai báo
  dark: { color: "#7c8790", weight: 3, opacity: 0.35, dashArray: "" }, // chưa ai nhìn thấy
} as const;

/** Bản đồ phòng chỉ huy. Chưa diễn tập thì hiện tình trạng lúc đầu và phần giao việc; diễn tập rồi thì hiện phút đang xem. */
export default function CommandMap({ graph, run, places, field, minute, routes, team, foggy, shelters, onSite }: {
  graph: Graph; run: Run; places: string[]; field: Field | null; minute: number; routes: number[][]; team: number; foggy: boolean; shelters: Shelter[]; onSite: (i: number) => void;
}) {
  const bounds = useMemo(() => {
    const pts = [...run.sites, ...run.teams].map((s) => graph.nodes[s.node]), lat = pts.map((n) => n[0]), lon = pts.map((n) => n[1]);
    return [[Math.min(...lat), Math.min(...lon)], [Math.max(...lat), Math.max(...lon)]] as [[number, number], [number, number]];
  }, [graph, run]);
  const { box, ctx } = useBaseMap(graph, bounds), pick = useRef(onSite); pick.current = onSite;
  const live = useRef<{ roads: Map<number, Polyline>; sites: { mk: Marker; el: HTMLElement }[]; cars: { mk: Marker; art: HTMLElement; load: HTMLElement; look: string }[]; trails: Polyline[] } | null>(null);
  const show = field?.run ?? run, epoch = Math.max(0, show.epochs.findLastIndex((e) => e.t <= minute + 1e-6)), now = show.epochs[epoch], whole = Math.floor(minute);

  // Những thứ chỉ dựng lại khi đổi kịch bản hoặc có kết quả mới.
  useEffect(() => {
    if (!ctx) return;
    const { L, map, svg } = ctx, group: LayerGroup = L.layerGroup().addTo(map);
    const trails = show.teams.map((_, k) => L.polyline([], { renderer: svg, color: TEAM_COLORS[k], weight: 5, opacity: 0.75, interactive: false }).addTo(group));
    for (const [i, n] of show.stations.entries()) L.marker([graph.nodes[n][0], graph.nodes[n][1]], { icon: L.divIcon({ className: "base", html: homeSvg, iconSize: [26, 26] }), keyboard: false }).bindTooltip(i ? "Trạm cứu hộ" : "Trạm chỉ huy").addTo(group);
    const sites = show.sites.map((s, i) => {
      const n = graph.nodes[s.node], hub = s.source === "handover";
      const mk = L.marker([n[0], n[1]], { icon: L.divIcon({ className: hub ? "site site-hub" : `site site-u${s.urgency ?? 0}`, html: "", iconSize: hub ? [30, 24] : [26, 26] }), title: hub ? "Điểm tập kết" : `${places[i]}, ${s.people} người`, alt: `Điểm ${i + 1}` })
        .bindTooltip(hub ? `Điểm tập kết ${hubName(show, s.node)}: xuồng trả người ở đây, xe đường bộ chở tiếp về trạm` : `${places[i]}: ${s.people} người. ${URGENT[s.urgency ?? 0]}${s.deadline ? `, nên đón trước phút ${s.deadline}` : ""}`).addTo(group);
      if (!hub) mk.on("click", () => pick.current(i)); return { mk, el: mk.getElement()! };
    });
    const cars = show.teams.map((t, k) => {
      const n = graph.nodes[t.node], mk = L.marker([n[0], n[1]], { icon: L.divIcon({ className: "car", iconSize: [40, 40], html: `<div class="carbody small" style="--team:${TEAM_COLORS[k]}"><div class="art">${vehicleSvg(t.vehicle)}</div><b class="aboard"></b></div>` }), zIndexOffset: 1000 + k, interactive: false, keyboard: false }).addTo(group), el = mk.getElement()!;
      return { mk, art: el.querySelector<HTMLElement>(".art")!, load: el.querySelector<HTMLElement>(".aboard")!, look: t.vehicle };
    });
    live.current = { roads: new Map(), sites, cars, trails };
    return () => { live.current = null; group.remove(); };
  }, [ctx, graph, show, places]);

  // Tình trạng đường và những gì chỉ huy đã biết: đổi theo phút.
  useEffect(() => {
    if (!ctx) return; const { L, canvas, roads } = ctx; roads.clearLayers();
    graph.edges.forEach((e, id) => {
      const info = now.edges[id], known = !field || field.seen[id] != null && field.seen[id] <= minute, land = info && Object.entries(info.s).filter(([v]) => v !== "boat"), shut = !!land?.length && land.every(([, s]) => s === "BLOCKED");
      const look = shut ? (foggy && !known ? LOOK.secret : LOOK.shut) : foggy && !known ? LOOK.dark : null;
      if (look) L.polyline(e.geom, { renderer: canvas, ...look, interactive: false }).addTo(roads);
    });
  }, [ctx, graph, now, field, foggy, whole]); // eslint-disable-line react-hooks/exhaustive-deps

  // Xe, số người chờ, vệt đường đã đi.
  useEffect(() => {
    const l = live.current; if (!ctx || !l) return;
    const left = field ? leftAt(field, minute) : show.sites.map((s) => (s.source === "handover" ? 0 : s.people));
    l.sites.forEach(({ el }, i) => {
      const s = show.sites[i], hub = s.source === "handover", seen = hub || !field || (field.known[i] ?? 1e9) <= minute, k = field ? -1 : routes.findIndex((r) => r.includes(i)), order = k < 0 ? 0 : routes[k].indexOf(i) + 1;
      const text = !seen ? "?" : left[i] ? `${hub ? `${hubName(show, s.node)}: ` : ""}${left[i]}` : hub ? hubName(show, s.node) : "✓"; if (el.dataset.text !== text + order) { el.dataset.text = text + order; el.textContent = text; if (order) { const b = document.createElement("i"); b.textContent = String(order); el.append(b); } }
      el.classList.toggle("site-done", !left[i] && !hub); el.classList.toggle("site-unseen", !seen); el.style.display = hub && !left[i] && !field?.notes.some((n) => n.site === i && n.t <= minute) ? "none" : "";
      const g = field && now.guides?.[i]; if (g && left[i] && !hub) l.sites[i].mk.setLatLng(walkerAt(walkOf(graph, show, now, i), minute - now.t));
      el.style.setProperty("--team", k < 0 ? "" : TEAM_COLORS[k]);
      const drop = field?.drops.some((d) => d.site === i && d.t <= minute) ?? false; el.classList.toggle("site-fed", drop && !!left[i]);
    });
    l.cars.forEach((c, k) => {
      const t = show.teams[k], p = field ? crewAt(graph, t.node, field.crews[k], minute) : { at: graph.nodes[t.node].slice(0, 2) as [number, number], left: false, load: 0, doing: "idle", afloat: false };
      const mates = show.teams.flatMap((x, i) => (x.node === t.node ? [i] : [])), aside = p.doing === "idle" ? (mates.indexOf(k) - (mates.length - 1) / 2) * 30 : 0;
      c.mk.setLatLng(p.at); c.art.style.transform = p.left ? "scaleX(-1)" : ""; (c.art.parentElement!).style.transform = `translateX(${aside}px)`;
      const look = t.vehicle === "boat" && !p.afloat && p.doing !== "idle" ? "towed" : t.vehicle; if (c.look !== look) { c.look = look; c.art.innerHTML = vehicleSvg(look); }
      c.load.textContent = p.load ? String(p.load) : ""; c.load.hidden = !p.load;
      l.trails[k].setLatLngs(field ? trail(graph, field, k, minute) : []);
    });
  }, [ctx, graph, show, now, field, minute, routes, places]);

  // Điểm tập kết và lối đi bộ an toàn của mốc đang xem.
  useEffect(() => {
    if (!ctx || !field) return; const { L, map, svg } = ctx, g = L.layerGroup().addTo(map), left = leftAt(field, now.t);
    for (const h of hubsOf(show, now)) if (!h.water) L.marker([graph.nodes[h.node][0], graph.nodes[h.node][1]], { icon: L.divIcon({ className: "hub", html: h.name, iconSize: [24, 24], iconAnchor: [12, 34] }), keyboard: false }).bindTooltip(`Điểm tập kết ${h.name}: người ở gần đi bộ tới đây chờ xe`).addTo(g);
    now.guides?.forEach((x, i) => {
      if (!left[i]) return; live.current?.sites[i].mk.setTooltipContent(show.sites[i].source === "handover" ? advice(show, now, i) : `${places[i]}: ${show.sites[i].people} người. ${advice(show, now, i)}`);
      if (x.p?.length) L.polyline(walkOf(graph, show, now, i).path, { renderer: svg, color: "#0b7a4a", weight: 3.5, dashArray: "1 7", lineCap: "round", interactive: false }).addTo(g);
    });
    return () => { g.remove(); };
  }, [ctx, graph, show, now, field, places]);

  // Phần giao việc trước khi chạy: đường thẳng nối thứ tự các điểm của từng đội.
  useEffect(() => {
    if (!ctx || field) return; const { L, map, svg } = ctx, g = L.layerGroup().addTo(map);
    routes.forEach((r, k) => { if (r.length && show.teams[k]) L.polyline([show.teams[k].node, ...r.map((s) => show.sites[s].node)].map((n) => [graph.nodes[n][0], graph.nodes[n][1]] as [number, number]), { renderer: svg, color: TEAM_COLORS[k], weight: k === team ? 4 : 2.5, opacity: k === team ? 0.9 : 0.5, dashArray: "7 6", interactive: false }).addTo(g); });
    return () => { g.remove(); };
  }, [ctx, graph, show, field, routes, team]);
  useEffect(() => {
    if (!ctx || !shelters.length) return; const { L, map, svg } = ctx, g = L.layerGroup().addTo(map);
    for (const s of shelters) { const n = graph.nodes[show.sites[s.site].node];
      L.polyline([[n[0], n[1]], [s.lat, s.lon]], { renderer: svg, color: "#0a6e8a", weight: 2, dashArray: "2 5", interactive: false }).addTo(g);
      L.marker([s.lat, s.lon], { icon: L.divIcon({ className: "tower", html: `${Math.round(s.height)} m`, iconSize: [38, 20], iconAnchor: [-12, 30] }), keyboard: false }).addTo(g); }
    return () => { g.remove(); };
  }, [ctx, graph, show, shelters]);

  return (
    <div className="mapwrap"><div ref={box} className="map" role="application" aria-label="Bản đồ phòng chỉ huy" />
      <ul className="maplegend">
        <li><i className="k-road" style={{ background: LOOK.shut.color }} />Xe đường bộ không qua được</li>
        {foggy && <li><i className="k-road dashed" style={{ color: LOOK.secret.color }} />Bị chặn mà chưa ai báo</li>}
        {foggy && <li><i className="k-road" style={{ background: "#b6bec4" }} />Chưa ai nhìn thấy</li>}
        <li><i className="k-site k-hub">A</i>Điểm tập kết chờ xe</li>
        {URGENT.slice(1).map((t, i) => <li key={t}><i className={`k-site site-u${i + 1}`} />{t}</li>)}
      </ul></div>
  );
}

function trail(graph: Graph, f: Field, k: number, t: number): [number, number][] {
  const out: [number, number][] = [];
  for (const m of f.crews[k]) { if (m[1] > t) break; if (m[0] === "go" || m[0] === "tow") { if (m[2] <= t) out.push(...shape(graph, m[3])); else out.push(crewAt(graph, f.run.teams[k].node, f.crews[k], t).at); } }
  return out;
}
