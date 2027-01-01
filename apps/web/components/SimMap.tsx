"use client";
import type { Marker, Polyline } from "leaflet";
import { useEffect, useMemo, type RefObject } from "react";
import { HAZARD, TEAM_COLORS, hazardText, waiting } from "@/lib/data";
import { advice, hubsOf, walkOf, walkerAt } from "@/lib/hubs";
import { type Pt, type Track, poseAt, roadStatus, routePaths } from "@/lib/sim";
import type { Epoch, Graph, Run } from "@/lib/types";
import { homeSvg, vehicleSvg } from "@/lib/vehicles";
import { useBaseMap } from "./useBaseMap";

interface Props {
  graph: Graph;
  run: Run;
  epoch: Epoch;
  phase: "event" | "search" | "drive";
  tracks: Track[]; // hành trình của phương án đang chọn (hoặc kế hoạch cũ khi đang báo sự cố)
  best?: number[][]; // nghiệm tốt nhất tại vòng đang chiếu
  tried?: number[][][]; // các nghiệm đàn kiến vừa thử
  places: string[]; // tên đường tại từng điểm
  frozen: number; // khi không ở pha xe chạy: phút mà các xe đứng yên
  team: number | null;
  minute: RefObject<number>;
  frame: RefObject<(() => void) | null>; // vòng lặp hoạt ảnh gọi hàm này mỗi khung hình
  onEdge: (id: number) => void;
  onTeam: (k: number) => void;
}

const ROAD = { closed: { color: "#d13438", weight: 3.5, opacity: 0.9 }, limited: { color: "#e8a13a", weight: 2, opacity: 0.5 } } as const;

export default function SimMap(p: Props) {
  const { graph, run, epoch, phase, tracks, best, tried, places, frozen, team, minute, frame, onEdge, onTeam } = p;
  const bounds = useMemo(() => {
    const pts = [...run.sites, ...run.teams].map((s) => graph.nodes[s.node]);
    const lat = pts.map((n) => n[0]), lon = pts.map((n) => n[1]);
    return [[Math.min(...lat), Math.min(...lon)], [Math.max(...lat), Math.max(...lon)]] as [Pt, Pt];
  }, [graph, run]);
  const { box, ctx } = useBaseMap(graph, bounds);

  // Tình trạng đường: theo góc nhìn của đội đang chọn, hoặc của mọi phương tiện.
  useEffect(() => {
    if (!ctx) return;
    const { L, canvas, svg, roads } = ctx;
    roads.clearLayers();
    const vehicle = team == null ? undefined : run.teams[team].vehicle;
    const fresh: Pt[][] = [], changed = new Set(phase === "event" ? epoch.changed_edges : []);
    for (const [id, info] of Object.entries(epoch.edges)) {
      const s = roadStatus(info, vehicle);
      if (!s) continue;
      const edge = graph.edges[+id];
      if (changed.has(+id)) fresh.push(edge.geom);
      L.polyline(edge.geom, { renderer: canvas, ...ROAD[s] })
        .bindTooltip(`${edge.name || "Đường không tên"}: ${hazardText(info.h).toLowerCase() || "không phù hợp với xe"}`, { sticky: true })
        .on("click", () => onEdge(+id)).addTo(roads);
    }
    // Sự cố đô thị: một dấu ở giữa đoạn đường.
    for (const [id, info] of Object.entries(epoch.edges)) for (const k of ["tree", "collapse", "fire", "electric"]) if ((info.h[k] ?? 0) >= 0.5) {
      const g = graph.edges[+id].geom;
      L.marker(g[g.length >> 1], { icon: L.divIcon({ className: `hazard h-${k}`, html: HAZARD[k], iconSize: undefined }), keyboard: false }).on("click", () => onEdge(+id)).addTo(roads);
    }
    if (fresh.length) L.polyline(fresh, { renderer: svg, color: "#d13438", weight: 10, className: "pulse", interactive: false }).addTo(roads);
  }, [ctx, graph, run, epoch, phase, team, onEdge]);

  // Quá trình tìm: nghiệm đang thử là nét mảnh, nghiệm tốt nhất là nét đậm.
  useEffect(() => {
    if (!ctx || phase !== "search") return;
    const { L, map, svg } = ctx;
    const group = L.layerGroup().addTo(map);
    const draw = (routes: number[][], style: object) =>
      routePaths(run, graph, epoch, routes).forEach((path, k) =>
        path.length && L.polyline(path, { renderer: svg, color: TEAM_COLORS[k], interactive: false, ...style }).addTo(group));
    tried?.forEach((r) => draw(r, { weight: 2, opacity: 0.45, dashArray: "2 6" }));
    if (best) draw(best, { weight: 4.5, opacity: 0.85 });
    return () => { group.remove(); };
  }, [ctx, graph, run, epoch, phase, best, tried]);

  // Điểm cần cứu, căn cứ, tuyến và xe. Chỉ vị trí xe và phần đường đã đi được cập nhật theo khung hình.
  useEffect(() => {
    if (!ctx) return;
    const { L, map, svg } = ctx;
    const group = L.layerGroup().addTo(map);
    const drive = phase === "drive";
    const dim = (k: number) => team != null && team !== k;
    const owner = new Map<number, [number, number]>();
    const busy = new Set(epoch.teams.map((t) => t.serving)); // đang cứu dở thì chưa đánh dấu xong
    for (const [s, k] of Object.entries(epoch.done)) if (!busy.has(+s)) owner.set(+s, [k, -1]);
    const takes = new Map<number, [number, number][]>(); // điểm -> [phút, số người được đón đi]
    if (drive) tracks.forEach((tr, k) => tr.stops.forEach((s) => {
      if (s.handover != null) takes.set(s.handover, [...(takes.get(s.handover) ?? []), [s.leave, s.took]]);
      if (s.site == null) return;
      owner.set(s.site, [k, s.leave]);
      takes.set(s.site, [...(takes.get(s.site) ?? []), [s.leave, s.took]]);
    }));
    const wait = waiting(epoch);

    const done: Polyline[] = [];
    if (phase !== "search")
      tracks.forEach((tr, k) => {
        L.polyline(tr.path, { renderer: svg, color: TEAM_COLORS[k], weight: 5, opacity: dim(k) ? 0.08 : drive ? 0.28 : 0.45, interactive: false }).addTo(group);
        if (drive) done[k] = L.polyline([], { renderer: svg, color: TEAM_COLORS[k], weight: 5, opacity: dim(k) ? 0.12 : 1, interactive: false }).addTo(group);
      });

    // Điểm tập kết và lối đi bộ tới đó.
    const hubs = hubsOf(run, epoch), slots = new Map<number, number>();
    for (const h of hubs) L.marker([graph.nodes[h.node][0], graph.nodes[h.node][1]], { icon: L.divIcon({ className: "hub", html: h.name, iconSize: [24, 24] }), keyboard: false, zIndexOffset: 500 })
      .bindTooltip(h.water ? `Điểm tập kết ${h.name}: xuồng trả người ở đây, xe đường bộ chở tiếp về căn cứ` : `Điểm tập kết ${h.name}: người ở gần đi bộ tới đây chờ xe`).addTo(group);

    const pins: { el: HTMLElement; mk: Marker; walk?: ReturnType<typeof walkOf>; hub: boolean; people: number; takes: [number, number][] }[] = [];
    run.sites.forEach((s, i) => {
      const o = owner.get(i), g = epoch.guides?.[i], node = g?.node ?? s.node, n = graph.nodes[node], hub = s.source === "handover", walk = g?.p?.length && wait[i] ? walkOf(graph, run, epoch, i) : undefined;
      if (walk) L.polyline(walk.path, { renderer: svg, color: "#0b7a4a", weight: 3.5, dashArray: "1 7", lineCap: "round", interactive: false }).addTo(group);
      // Các nhóm cùng chờ một chỗ xếp quanh bảng chữ cái của điểm tập kết.
      const meet = hub || hubs.some((h) => h.node === node), nth = meet ? slots.get(node) ?? 0 : 0; if (meet && wait[i] + (takes.get(i)?.length ?? 0)) slots.set(node, nth + 1);
      const mk = L.marker([n[0], n[1]], {
        icon: L.divIcon({ className: `site${drive && !o ? " site-left" : ""}`, html: String(wait[i]), iconSize: [22, 22], iconAnchor: meet ? [11 - 24 * Math.cos(nth * 1.05), 11 - 24 * Math.sin(nth * 1.05)] : undefined }), keyboard: false,
      }).bindTooltip(hub ? `Người xuồng đưa tới ${places[i]}, chờ xe chở về căn cứ` : `${places[i]}: ${s.people} người${o ? `, ${run.vehicles[run.teams[o[0]].vehicle].toLowerCase()} ${o[1] < 0 ? "đã cứu" : "phụ trách"}` : drive ? ", chưa có đội nào tới được" : ""}${wait[i] ? `. ${advice(run, epoch, i)}` : ""}`).addTo(group);
      const el = mk.getElement()!;
      if (o) {
        el.style.setProperty("--team", TEAM_COLORS[o[0]]);
        el.style.opacity = dim(o[0]) ? "0.25" : "1";
      }
      pins.push({ el, mk, walk, hub, people: wait[i], takes: takes.get(i) ?? [] });
    });

    const bases = run.stations;
    for (const n of bases)
      L.marker([graph.nodes[n][0], graph.nodes[n][1]], { icon: L.divIcon({ className: "base", html: homeSvg, iconSize: [26, 26] }), keyboard: false })
        .bindTooltip("Căn cứ").addTo(group);

    const cars: { mk: Marker; body: HTMLElement; art: HTMLElement; ring: HTMLElement; side: number; boat: boolean }[] = run.teams.map((t, k) => {
      const mates = run.teams.flatMap((x, i) => (epoch.teams[i].node === epoch.teams[k].node && !epoch.teams[i].move ? [i] : []));
      const n = graph.nodes[t.node];
      const mk = L.marker([n[0], n[1]], {
        icon: L.divIcon({
          className: "car", iconSize: [48, 48],
          html: `<div class="carbody" style="--team:${TEAM_COLORS[k]}"><div class="ring"></div><div class="art">${vehicleSvg(t.vehicle)}</div></div>`,
        }),
        zIndexOffset: 1000 + k, title: run.vehicles[t.vehicle],
      }).on("click", () => onTeam(k)).addTo(group);
      const el = mk.getElement()!;
      el.style.opacity = dim(k) ? "0.35" : "1";
      return {
        mk, body: el.querySelector(".carbody")!, art: el.querySelector(".art")!, ring: el.querySelector(".ring")!,
        boat: t.vehicle === "boat", side: Math.max(mates.indexOf(k), 0) - (mates.length - 1) / 2,
      };
    });

    let zooming = false;
    const draw = () => {
      if (zooming) return;
      const t = drive ? minute.current : frozen;
      cars.forEach((c, k) => {
        const pose = poseAt(tracks[k], t);
        c.mk.setLatLng(pose.at);
        // Các xe chung căn cứ đứng cạnh nhau, rồi nhập vào tuyến trong 300 m đầu.
        c.body.style.transform = `translateX(${c.side * 46 * Math.max(0, 1 - pose.metres / 300)}px)`;
        const look = c.boat && !pose.afloat ? "towed" : ""; if ((c.art.dataset.look ?? "") !== look) { c.art.dataset.look = look; c.art.innerHTML = vehicleSvg(look || run.teams[k].vehicle); }
        c.art.style.transform = pose.left ? "scaleX(-1)" : "";
        const serving = drive && pose.seg && ["serve", "drop", "launch"].includes(pose.seg.kind) ? (t - pose.seg.t0) / (pose.seg.t1 - pose.seg.t0) : -1;
        c.ring.style.setProperty("--p", `${Math.max(serving, 0) * 360}deg`);
        c.body.classList.toggle("serving", serving >= 0);
        done[k]?.setLatLngs(pose.done);
      });
      for (const s of pins) {
        const left = s.takes.reduce((n, [at, took]) => (t >= at ? n - took : n), s.people), text = left ? String(left) : "✓";
        if (s.hub) s.el.style.display = left > 0 ? "" : "none";
        if (s.walk) s.mk.setLatLng(walkerAt(s.walk, drive ? t : 0));
        if (s.el.textContent !== text) {
          s.el.classList.toggle("site-done", !left);
          s.el.textContent = text;
        }
      }
    };
    const zs = () => { zooming = true; }, ze = () => { zooming = false; draw(); };
    map.on("zoomstart", zs).on("zoomend", ze);
    frame.current = draw;
    draw();
    return () => { frame.current = null; map.off("zoomstart", zs).off("zoomend", ze); group.remove(); };
  }, [ctx, graph, run, epoch, phase, tracks, places, frozen, team, minute, frame, onTeam]);

  return (
    <div className="mapwrap">
      <div ref={box} className="map" role="application" aria-label="Bản đồ các đội cứu hộ" />
      <ul className="maplegend">
        <li><i className="k-road" style={{ background: ROAD.closed.color }} />Đường bị chặn</li>
        {team == null && <li><i className="k-road" style={{ background: ROAD.limited.color }} />Chỉ một số xe qua được</li>}
        <li><i className="k-site">3</i>Điểm chờ cứu, số người</li>
        {epoch.hubs && <li><i className="k-site k-hub">A</i>Điểm tập kết chờ xe</li>}
      </ul>
    </div>
  );
}
