import * as THREE from "three";
import { CELLS, type Style, asphalt, facade, halo, paving, rng } from "./textures";
import type { Rings, StreetData } from "./types";

const FLOOR = 3.4, BAY = 3.4, KERB = 0.15;
export const RIVER = -1.3; // mặt sông thấp hơn mặt đường, mét (giả định)

/** Vật liệu đổi theo ngày/đêm được gom lại đây. */
export interface City { group: THREE.Group; walls: THREE.Mesh[]; ownerOf: Map<THREE.Mesh, Uint16Array>; setNight(on: boolean): void }

export class Polyline {
  readonly at: number[] = [0];
  constructor(readonly pts: THREE.Vector3[]) {
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  get length() { return this.at[this.at.length - 1]; }
  /** Điểm ở quãng đường s, lệch sang phải `side` mét; trả về góc quay quanh trục đứng (0 = hướng +X). */
  pose(s: number, side: number, out: THREE.Vector3): number {
    s = Math.min(Math.max(s, 0), this.length);
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < s) i++;
    const a = this.pts[i - 1], b = this.pts[i], f = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1] || 1);
    const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    out.lerpVectors(a, b, f);
    out.x += Math.sin(yaw) * side; out.z += Math.cos(yaw) * side;
    return yaw;
  }
}

/** Làm mềm các khúc gãy của tim đường. */
export const smooth = (pts: [number, number][], step = 6) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x / 10, 0, -y / 10)), false, "centripetal");
  return new Polyline(c.getSpacedPoints(Math.round(c.getLength() / step)));
};

const path = (r: number[]) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[2 * i] / 10, r[2 * i + 1] / 10));

function flat(polys: Rings[], y: number, material: THREE.Material, uv = 1) {
  const shapes = polys.map(([outer, ...holes]) => { const s = new THREE.Shape(path(outer)); s.holes.push(...holes.map((h) => new THREE.Path(path(h)))); return s; });
  const g = new THREE.ShapeGeometry(shapes);
  g.rotateX(-Math.PI / 2);
  const t = g.attributes.uv;
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / uv, t.getY(i) / uv);
  const m = new THREE.Mesh(g, material);
  m.position.y = y; m.receiveShadow = true;
  return m;
}

class Builder {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; owner: number[] = [];
  quad(a: THREE.Vector2, b: THREE.Vector2, y0: number, y1: number, u0: number, u1: number, v0: number, v1: number, col: THREE.Color, id: number, foot = 1) {
    const l = a.distanceTo(b) || 1, nx = (b.y - a.y) / l, nz = (b.x - a.x) / l;
    for (const [q, y, u, v] of [[a, y0, u0, v0], [b, y0, u1, v0], [b, y1, u1, v1], [a, y0, u0, v0], [b, y1, u1, v1], [a, y1, u0, v1]] as [THREE.Vector2, number, number, number][]) {
      this.p.push(q.x, y, -q.y); this.n.push(nx, 0, nz); this.t.push(u, v);
      const k = y === y0 ? foot : 1; this.c.push(col.r * k, col.g * k, col.b * k);
    }
    this.owner.push(id, id);
  }
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

const PAINT = ["#f2ead8", "#efe0b9", "#e8d3a2", "#dfe6e2", "#cfdcd3", "#f4f2ec", "#e6c9ae", "#d9dfe6", "#f0dccb", "#e2d9c8", "#c9d6dd", "#eee6da"];
const ROOF = ["#a9a59c", "#b9b4a8", "#8f8d88", "#a4553f", "#97604b", "#6f8796", "#c2bdb1", "#9c9a94"];

function buildings(data: StreetData, group: THREE.Group) {
  const names: Style[] = ["house", "hotel", "office", "shop"];
  const tex = Object.fromEntries(names.map((s) => [s, facade(s)])) as Record<Style, ReturnType<typeof facade>>;
  const mats = Object.fromEntries(names.map((s) => [s, new THREE.MeshStandardMaterial({
    map: tex[s].map, emissiveMap: tex[s].glow, emissive: "#fff", emissiveIntensity: 0, vertexColors: true, side: THREE.DoubleSide,
    roughness: s === "office" ? 0.35 : 0.85, metalness: s === "office" ? 0.25 : 0,
  })])) as Record<Style, THREE.MeshStandardMaterial>;
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 });
  const b: Record<Style | "plain", Builder> = { house: new Builder(), hotel: new Builder(), office: new Builder(), shop: new Builder(), plain: new Builder() };
  const pink = data.names.indexOf("Nhà thờ Chính tòa Đà Nẵng") + 1;

  data.buildings.forEach(([h10, , name, ring], id) => {
    const R = rng(id * 7919 + 13), pts = path(ring), h = h10 / 10, church = name === pink && pink > 0;
    let area = 0;
    const len = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; area += (p.x * q.y - q.x * p.y) / 2; return p.distanceTo(q); });
    const small = area < 260, tall = h > 45;
    const style: Style = tall ? (R() < 0.35 ? "office" : "hotel") : small ? "house" : R() < 0.4 ? "office" : "hotel";
    const col = new THREE.Color(church ? "#eab0a4" : style === "office" ? "#dbe5ea" : PAINT[Math.floor(R() * PAINT.length)]);
    const floors = Math.max(1, Math.round(h / FLOOR)), short = Math.min(...len.filter((l) => l > 2.5), 1e9);
    const du = Math.floor(R() * CELLS), dv = Math.floor(R() * CELLS);
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], l = len[i];
      // Nhà ống: tường dài giáp nhà bên cạnh nên để trống, cửa nằm ở mặt ngắn.
      if (l < 1.8 || church || (small && l > short * 1.7)) b.plain.quad(p, q, 0, h, 0, 1, 0, 1, col, id, 0.72);
      else {
        const bays = Math.max(1, Math.round(l / BAY)), y1 = h / floors;
        b.shop.quad(p, q, 0, y1, du / CELLS, (du + bays) / CELLS, 0, 1, col, id, 0.8);
        if (floors > 1) b[style].quad(p, q, y1, h, du / CELLS, (du + bays) / CELLS, dv / CELLS, (dv + floors - 1) / CELLS, col, id);
      }
      b.plain.quad(p, q, h, h + (floors === 1 ? 0.15 : 0.8), 0, 1, 0, 1, col, id); // lan can mái
    });
    const roof = new THREE.Color(church ? "#b5533f" : tall || area > 700 ? "#a9aaa6" : ROOF[Math.floor(R() * ROOF.length)]);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) {
      for (const v of [i, j, k]) { b.plain.p.push(pts[v].x, h, -pts[v].y); b.plain.n.push(0, 1, 0); b.plain.t.push(0, 0); b.plain.c.push(roof.r, roof.g, roof.b); }
      b.plain.owner.push(id);
    }
  });
  const walls: THREE.Mesh[] = [], ownerOf = new Map<THREE.Mesh, Uint16Array>();
  for (const k of [...names, "plain"] as const) {
    const m = b[k].mesh(k === "plain" ? plain : mats[k]);
    group.add(m); walls.push(m); ownerOf.set(m, Uint16Array.from(b[k].owner));
  }
  return { walls, ownerOf, mats };
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, place: (i: number, o: THREE.Object3D) => void, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(i, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.castShadow = shadow;
  return m;
}

function greenery(data: StreetData, group: THREE.Group) {
  const R = rng(77), T = data.trees.map(([x, y]) => ({ x: x / 10, z: -y / 10, h: 4.4 + R() * 2.6, r: 1.7 + R() * 1.1, a: R() * 6 }));
  const leaf = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 1, flatShading: true });
  group.add(instanced(new THREE.CylinderGeometry(0.13, 0.2, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: "#6d5a47", roughness: 1 }), T.length,
    (i, o) => { o.position.set(T[i].x, KERB, T[i].z); o.scale.y = T[i].h - 1; }));
  const blob = new THREE.IcosahedronGeometry(1, 2), col = new THREE.Color();
  for (const [k, up] of [[1, 0], [0.72, 1]]) {
    const m = instanced(blob, leaf, T.length, (i, o) => {
      const t = T[i];
      o.position.set(t.x + (up ? Math.cos(t.a) * t.r * 0.5 : 0), t.h + up * t.r * 0.55, t.z + (up ? Math.sin(t.a) * t.r * 0.5 : 0));
      o.rotation.y = t.a; o.scale.set(t.r * k, t.r * k * 0.8, t.r * k);
    });
    T.forEach((t, i) => m.setColorAt(i, col.setHSL(0.26 + (t.a / 6) * 0.06, 0.42, 0.19 + ((t.r - 1.7) / 1.1) * 0.07 + up * 0.03)));
    m.receiveShadow = true;
    group.add(m);
  }
}

/** Cầu Rồng: mặt cầu theo tim OSM; thân rồng dài 568 m trên mặt sông, nhịp chính 200 m. Hình dáng giản lược. */
function dragonBridge(data: StreetData, group: THREE.Group) {
  const pts = data.bridges.rong.slice(0, -1).map(([x, y]) => [x / 10, -y / 10] as const);
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0], WEST = 8, LEN = 567;
  const deckY = (x: number) => 8.5 * THREE.MathUtils.smoothstep(x, x0, WEST + 95) * (1 - THREE.MathUtils.smoothstep(x, WEST + LEN - 70, x1));
  const zAt = (x: number) => { const i = Math.min(pts.length - 2, Math.max(0, Math.floor(((x - x0) / (x1 - x0)) * (pts.length - 1)))); const [a, b] = [pts[i], pts[i + 1]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
  const line = Array.from({ length: 120 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 119; return new THREE.Vector3(x, deckY(x), zAt(x)); });
  const grey = new THREE.MeshStandardMaterial({ color: "#c9ccce", roughness: 0.8 }), tar = new THREE.MeshStandardMaterial({ color: "#5d6063", roughness: 0.95 });
  const gold = new THREE.MeshStandardMaterial({ color: "#f0b41c", roughness: 0.42, metalness: 0.25, emissive: "#ff9d00", emissiveIntensity: 0 });
  group.add(deck(line, 37.5, 1.6, grey, 0), deck(line.map((p) => p.clone().setY(p.y + 0.06)), 34, 0.05, tar, 0));

  // Đường thân rồng: 72 + 128 + 200 + 128 m, uốn lên thành vòm rồi chìm xuống dưới mặt cầu tại trụ.
  const spans: [number, number, number][] = [[0, 45, 6], [45, 173, 15], [173, 373, 29], [373, 501, 15]];
  const body: THREE.Vector3[] = [new THREE.Vector3(WEST, deckY(WEST) + 17, zAt(WEST)), new THREE.Vector3(WEST + 12, deckY(WEST) + 13, zAt(WEST + 12))];
  for (const [a, b, up] of spans) for (let i = a === 0 ? 5 : 1; i <= 16; i++) {
    const x = WEST + a + ((b - a) * i) / 16; body.push(new THREE.Vector3(x, deckY(x) - 1.6 + up * Math.sin((Math.PI * i) / 16), zAt(x)));
  }
  for (const [d, up] of [[518, 5], [533, 11.5], [548, 16.5], [560, 18]]) body.push(new THREE.Vector3(WEST + d, deckY(WEST + d) + up, zAt(WEST + d)));
  const curve = new THREE.CatmullRomCurve3(body, false, "centripetal");
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const S = 420, frames = Array.from({ length: S + 1 }, (_, i) => curve.getPointAt(i / S));
  for (const [dy, dz] of [[1.5, 0], [0.45, 1.45], [0.45, -1.45], [-1.2, 0.9], [-1.2, -0.9]]) // năm ống thép bó lại
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frames.filter((_, i) => i % 4 === 0).map((p) => new THREE.Vector3(p.x, p.y + dy, p.z + dz))), S, 0.85, 8), gold);
  const fins = frames.filter((_, i) => i % 5 === 2);
  group.add(instanced(new THREE.ConeGeometry(0.9, 3, 4).translate(0, 1.5, 0), gold, fins.length, (i, o) => { o.position.copy(fins[i]); o.position.y += 2; o.scale.set(1.3, 1, 0.35); o.rotation.z = 0.5; }));
  const ropes = frames.filter((p, i) => i % 6 === 0 && p.x > WEST + 45 && p.x < WEST + 501 && p.y > deckY(p.x) + 4);
  group.add(instanced(new THREE.CylinderGeometry(0.09, 0.09, 1, 5).translate(0, 0.5, 0), grey, ropes.length, (i, o) => { const y = deckY(ropes[i].x); o.position.set(ropes[i].x, y, ropes[i].z); o.scale.y = ropes[i].y - y - 1; }, false));
  const pierX = [45, 173, 373, 501].map((d) => WEST + d);
  group.add(instanced(new THREE.BoxGeometry(6, 1, 26).translate(0, 0.5, 0), grey, 4, (i, o) => { o.position.set(pierX[i], -5, zAt(pierX[i])); o.scale.y = deckY(pierX[i]) + 3.6; }));

  // Đầu rồng ở bờ đông, nhìn ra biển
  const head = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.4 }), dark = new THREE.MeshStandardMaterial({ color: "#1a1a1a" });
  const part = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rz = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.castShadow = true; head.add(o); };
  part(new THREE.SphereGeometry(3.6, 16, 12).scale(1.25, 1, 0.95), gold, 0, 0, 0);
  part(new THREE.CylinderGeometry(1.5, 3, 7.5, 10).scale(0.75, 1, 1), gold, 6, 0.6, 0, -Math.PI / 2 + 0.1);
  part(new THREE.CylinderGeometry(0.9, 2, 6, 10).scale(0.45, 1, 1), gold, 5, -3, 0, -Math.PI / 2 - 0.3);
  part(new THREE.SphereGeometry(1.1, 10, 8), gold, 9.3, 1.9, 0);
  for (const s of [1, -1]) {
    part(new THREE.SphereGeometry(1.05, 14, 10), white, 2.7, 2.3, s * 2.3); part(new THREE.SphereGeometry(0.55, 10, 8), dark, 3.4, 2.5, s * 2.75);
    part(new THREE.ConeGeometry(0.75, 8, 7), gold, -4.6, 5.4, s * 2, 0.95); part(new THREE.ConeGeometry(0.45, 5, 6), gold, -4, 2.6, s * 3.6, 1.35);
    part(new THREE.ConeGeometry(0.3, 1.5, 5), white, 8.6, -1.1, s * 1.1, Math.PI);
    for (const k of [0, 1, 2]) part(new THREE.ConeGeometry(0.8, 5.5, 4).scale(1, 1, 0.35), gold, -4.2 - k * 0.6, -0.5 - k * 1.6, s * 2.6, 1.75 + k * 0.3);
  }
  const end = body[body.length - 1];
  head.position.set(end.x + 2.5, end.y + 0.8, end.z); group.add(head);
  const fan = new THREE.Shape([[0, 0], [-7, 5], [-5, 6.5], [-11, 12], [-3.5, 10], [-2, 16], [1.5, 8.5], [5, 11], [3, 3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const tail = add(new THREE.ExtrudeGeometry(fan, { depth: 0.8, bevelEnabled: false }), gold);
  tail.position.set(body[0].x + 1, body[0].y - 1.5, body[0].z - 0.4);
  const mid = line[0].clone().lerp(line[line.length - 1], 0.33);
  return { gold, deckLine: new Polyline(line.map((p) => p.clone().setY(p.y + 0.1))), label: new THREE.Vector3(mid.x, 46, zAt(mid.x)) };
}

/** Cầu Sông Hàn: cầu dây văng, trụ tháp giữa sông. Kích thước trụ là ước chừng. */
function hanBridge(data: StreetData, group: THREE.Group) {
  const raw = data.bridges.han.map(([x, y]) => new THREE.Vector3(x / 10, 0, -y / 10)), n = raw.length - 1;
  const street = 57, y = (x: number) => 6.6 * THREE.MathUtils.smoothstep(x, raw[0].x, street - 6) * (1 - 0.7 * THREE.MathUtils.smoothstep(x, 420, raw[n].x));
  raw.forEach((p) => { p.y = y(p.x); });
  const grey = new THREE.MeshStandardMaterial({ color: "#d5d8da", roughness: 0.7 }), tar = new THREE.MeshStandardMaterial({ color: "#5d6063", roughness: 0.95 });
  group.add(deck(raw, 12.9, 1, grey, 0), deck(raw.map((p) => p.clone().setY(p.y + 0.06)), 11, 0.05, tar, 0));
  const line = new Polyline(raw), c = new THREE.Vector3(), q = new THREE.Vector3(), segs: number[] = [];
  const s0 = 245, yaw = line.pose(s0, 0, c), top = c.y + 32;
  const pylon = new THREE.Group();
  for (const s of [1, -1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 44, 1.8), grey); leg.position.set(0, 14, s * 7.6); leg.castShadow = true; pylon.add(leg);
    for (let k = 1; k <= 7; k++) for (const dir of [1, -1]) { line.pose(s0 + dir * k * 8.5, s * 6.2, q); const o = c.clone().add(new THREE.Vector3(Math.sin(yaw) * s * 7.6, 0, Math.cos(yaw) * s * 7.6)); segs.push(o.x, top - (7 - k) * 1.8, o.z, q.x, q.y, q.z); }
  }
  for (const h of [30, 6]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(2, 1.8, 15), grey); bar.position.y = h; pylon.add(bar); }
  pylon.position.set(c.x, 0, c.z); pylon.rotation.y = yaw; group.add(pylon);
  const cable = new THREE.LineBasicMaterial({ color: "#eef1f3" });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(segs, 3)), cable));
  const piers = [95, 145, 195, 295, 345, 395, 445];
  group.add(instanced(new THREE.BoxGeometry(2.2, 1, 9).translate(0, 0.5, 0), grey, piers.length, (i, o) => { o.rotation.y = line.pose(piers[i], 0, o.position); const h = o.position.y; o.position.y = -5; o.scale.y = h + 4.2; }));
  return { cable, label: new THREE.Vector3(c.x, top + 8, c.z) };
}

function deck(line: THREE.Vector3[], width: number, thick: number, mat: THREE.Material, drop: number) {
  const pl = new Polyline(line), a = new THREE.Vector3(), rows: THREE.Vector3[][] = [];
  line.forEach((p, i) => rows.push([-1, 1].map((s) => { pl.pose(pl.at[i], (s * width) / 2, a); return new THREE.Vector3(a.x, p.y - drop, a.z); })));
  const p: number[] = [], face = (...v: THREE.Vector3[]) => { for (const k of [0, 1, 2, 0, 2, 3]) p.push(v[k].x, v[k].y, v[k].z); };
  const low = (v: THREE.Vector3) => v.clone().setY(v.y - thick);
  for (let i = 1; i < rows.length; i++) {
    const [l0, r0] = rows[i - 1], [l1, r1] = rows[i];
    face(l0, r0, r1, l1); face(r0, low(r0), low(r1), r1); face(l0, l1, low(l1), low(l0)); face(low(l0), low(l1), low(r1), low(r0));
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildCity(data: StreetData, street: Polyline) {
  const group = new THREE.Group();
  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });
  group.add(flat(data.ground, -0.12, std("#8f8b82")));
  group.add(flat(data.land, KERB, std("#bdb6a6")), flat(data.green, KERB, std("#83a35f")),
    flat(data.walk, KERB, std("#ffffff", { map: paving() }), 3.2), flat(data.road, 0, std("#ffffff", { map: asphalt() }), 12));
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), std("#4c5a55")); bed.position.y = -5; group.add(bed);

  // Bờ kè dọc mép sông
  const quay = new Builder(), stone = new THREE.Color("#b9b4a7");
  for (const rings of data.water) for (const r of rings) { const pts = path(r); pts.forEach((p, i) => quay.quad(p, pts[(i + 1) % pts.length], -5, KERB, 0, 1, 0, 1, stone, 0, 0.6)); }
  for (const rings of data.road) for (const r of rings) { const pts = path(r); pts.forEach((p, i) => quay.quad(p, pts[(i + 1) % pts.length], -0.3, KERB, 0, 1, 0, 1, stone, 0)); } // bó vỉa
  group.add(quay.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })));

  // Vạch kẻ làn
  const lanes: { s: number; side: number }[] = [];
  for (let s = 4; s < street.length; s += 9) for (const side of [-1.85, 1.85]) lanes.push({ s, side });
  const paint = new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const dash = instanced(new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2), paint, lanes.length, (i, o) => { o.rotation.y = street.pose(lanes[i].s, lanes[i].side, o.position); o.position.y = 0.02; }, false);
  dash.receiveShadow = true; group.add(dash);

  const b = buildings(data, group);
  greenery(data, group);

  // Bồn nước inox trên mái
  group.add(instanced(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10).rotateZ(Math.PI / 2).translate(0, 1.4, 0), new THREE.MeshStandardMaterial({ color: "#dfe4e8", metalness: 0.75, roughness: 0.3 }), data.tanks.length,
    (i, o) => { const [x, y, h] = data.tanks[i]; o.position.set(x / 10, h / 10, -y / 10); o.rotation.y = i; }));

  // Tháp chuông nhà thờ, hình giản lược
  const church = data.landmarks.find((l) => l.name === "Nhà thờ Chính tòa");
  if (church) {
    const pink = std("#eab0a4"), [x, y] = church.at, t = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 6), pink), spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 20, 4).rotateY(Math.PI / 4), pink);
    tower.position.y = 13; spire.position.y = 36; tower.castShadow = spire.castShadow = true;
    t.add(tower, spire); t.position.set(x / 10, 0, -y / 10); group.add(t);
  }

  const rong = dragonBridge(data, group), han = hanBridge(data, group);

  // Đèn đường: cột, bóng, quầng sáng và vệt sáng trên mặt đất
  const L = data.lamps.map(([x, y]) => [x / 10, -y / 10]), bulb = new THREE.MeshStandardMaterial({ color: "#e9ecee", emissive: "#ffd9a0", emissiveIntensity: 0 });
  group.add(instanced(new THREE.CylinderGeometry(0.06, 0.1, 7, 6).translate(0, 3.5, 0), std("#7d858b"), L.length, (i, o) => o.position.set(L[i][0], KERB, L[i][1])));
  group.add(instanced(new THREE.SphereGeometry(0.26, 8, 6), bulb, L.length, (i, o) => o.position.set(L[i][0], 7.2, L[i][1]), false));
  const soft = { map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const glow = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(L.flatMap(([x, z]) => [x, 7.2, z]), 3)), new THREE.PointsMaterial({ ...soft, size: 7 }));
  const pools = instanced(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...soft, opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), L.length, (i, o) => o.position.set(L[i][0], KERB + 0.04, L[i][1]), false);
  glow.frustumCulled = false; group.add(glow, pools);

  const setNight = (on: boolean) => {
    for (const m of Object.values(b.mats)) m.emissiveIntensity = on ? 0.95 : 0;
    rong.gold.emissiveIntensity = on ? 0.6 : 0;
    bulb.emissiveIntensity = on ? 3 : 0;
    han.cable.color.set(on ? "#7fc4ff" : "#eef1f3");
    glow.visible = pools.visible = on;
  };
  setNight(false);
  return { group, walls: b.walls, ownerOf: b.ownerOf, setNight, bridgeLine: rong.deckLine, labels: [{ name: "Cầu Rồng", at: rong.label }, { name: "Cầu Sông Hàn", at: han.label }] };
}
