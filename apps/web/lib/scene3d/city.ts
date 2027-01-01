import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { ScanField } from "./scan";
import { type Block, CELLS, FRONTS, FRONT_ROWS, SHOPS, SIGN_COLS, type Skin, asphalt, blockFront, concrete, halo, houseFront, lawn, leaves, paving, railing, rng, roofing, shopFront, sideWall, signSheet } from "./textures";
import type { Rings, SceneData } from "./types";

const FLOOR = 3.4, KERB = 0.15, CHUNK = 400;
export const LAKE = -1.1; // mặt hồ thấp hơn mặt đường, mét (giả định)

export class Polyline {
  readonly at: number[] = [0];
  constructor(readonly pts: THREE.Vector3[]) {
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  get length() { return this.at[this.at.length - 1]; }
  /** Điểm ở quãng đường s, lệch sang phải `side` mét; trả về góc quay quanh trục đứng (0 = hướng +X). */
  pose(s: number, side: number, out: THREE.Vector3): number {
    s = Math.min(Math.max(s, 0), this.length);
    let lo = 1, hi = this.at.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.at[mid] < s) lo = mid + 1; else hi = mid; }
    const a = this.pts[lo - 1], b = this.pts[lo], f = (s - this.at[lo - 1]) / (this.at[lo] - this.at[lo - 1] || 1);
    const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    out.lerpVectors(a, b, f);
    out.x += Math.sin(yaw) * side; out.z += Math.cos(yaw) * side;
    return yaw;
  }
}

const path = (r: number[]) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[2 * i] / 10, r[2 * i + 1] / 10));

function flat(polys: Rings[], y: number, material: THREE.Material, uv = 1) {
  const shapes = polys.map(([outer, ...holes]) => { const s = new THREE.Shape(path(outer)); s.holes.push(...holes.filter((h) => h.length >= 6).map((h) => new THREE.Path(path(h)))); return s; });
  const g = new THREE.ShapeGeometry(shapes);
  g.rotateX(-Math.PI / 2);
  const t = g.attributes.uv;
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / uv, t.getY(i) / uv);
  const m = new THREE.Mesh(g, material);
  m.position.y = y; m.receiveShadow = true;
  return m;
}

type V3 = [number, number, number];
class Builder {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; i: number[] = [];
  /** Tứ giác a, b (dưới) – c, d (trên), ngược chiều kim đồng hồ nhìn từ ngoài. */
  quad(a: V3, b: V3, c: V3, d: V3, uv: [number, number, number, number], col: THREE.Color, foot = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx = (nx / l) * 127; ny = (ny / l) * 127; nz = (nz / l) * 127;
    const k = this.p.length / 3, [u0, u1, v0, v1] = uv, R = col.r * 255, G = col.g * 255, B = col.b * 255;
    this.p.push(...a, ...b, ...c, ...d); this.n.push(nx, ny, nz, 0, nx, ny, nz, 0, nx, ny, nz, 0, nx, ny, nz, 0); this.t.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.c.push(R * foot, G * foot, B * foot, 255, R * foot, G * foot, B * foot, 255, R, G, B, 255, R, G, B, 255);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a: V3, b: V3, c: V3, col: THREE.Color, uv: [number, number, number, number] = [0, 0, 0, 0]) { this.quad(a, b, c, c, uv, col); }
  mesh(m: THREE.Material, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Int8BufferAttribute(this.n, 4, true));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute("color", new THREE.Uint8BufferAttribute(this.c, 4, true));
    g.setIndex(this.i.length && this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    return mesh;
  }
}

/** Hệ trục của một bức tường: u dọc tường, n hướng ra ngoài, y lên trên. */
class Wall {
  readonly l: number; readonly tx: number; readonly ty: number;
  constructor(readonly a: THREE.Vector2, b: THREE.Vector2) { this.l = a.distanceTo(b); this.tx = (b.x - a.x) / this.l; this.ty = (b.y - a.y) / this.l; }
  at(u: number, n: number, y: number): V3 { return [this.a.x + this.tx * u + this.ty * n, y, -(this.a.y + this.ty * u - this.tx * n)]; }
  face(b: Builder, u0: number, u1: number, n: number, y0: number, y1: number, uv: [number, number, number, number], c: THREE.Color, foot = 1) { b.quad(this.at(u0, n, y0), this.at(u1, n, y0), this.at(u1, n, y1), this.at(u0, n, y1), uv, c, foot); }
  /** Khối hộp gắn vào tường, bỏ mặt áp tường. */
  box(b: Builder, u0: number, u1: number, n0: number, n1: number, y0: number, y1: number, c: THREE.Color) {
    const o: [number, number, number, number] = [0, 0, 0, 0], P = (u: number, n: number, y: number) => this.at(u, n, y);
    b.quad(P(u0, n1, y0), P(u1, n1, y0), P(u1, n1, y1), P(u0, n1, y1), o, c);
    b.quad(P(u1, n1, y0), P(u1, n0, y0), P(u1, n0, y1), P(u1, n1, y1), o, c); b.quad(P(u0, n0, y0), P(u0, n1, y0), P(u0, n1, y1), P(u0, n0, y1), o, c);
    b.quad(P(u0, n1, y1), P(u1, n1, y1), P(u1, n0, y1), P(u0, n0, y1), o, c); b.quad(P(u0, n0, y0), P(u1, n0, y0), P(u1, n1, y0), P(u0, n1, y0), o, c);
  }
}

const PAINT = ["#f4ecd8", "#f3dfa6", "#ecd08c", "#dbe8e2", "#bcd6cb", "#fbf9f3", "#eebf9a", "#cfdbe8", "#f4d3c0", "#e5dac4", "#a9c8d6", "#f0e6d2", "#e3a98c", "#c8d8a8", "#ffffff", "#d9cfe2"];
const TILE = ["#b5533a", "#a34a35", "#8f4b3a", "#c06a45", "#6d5a52"], TIN = ["#7f97a8", "#a9563f", "#6f8f7c", "#b9bfc2", "#54789a", "#9a9f9f"];
const AWNING = ["#2f7d5b", "#c0453a", "#2c69a8", "#e08a2c", "#7a4a9c", "#d9d4c6"];
/** Biển hiệu minh họa cho nhà mặt phố không có dữ liệu tên. */
const GENERIC = ["TẠP HÓA", "PHỞ BÒ", "CƠM GÀ", "MÌ QUẢNG", "BÚN CHẢ CÁ", "CÀ PHÊ", "NHÀ THUỐC", "ĐIỆN THOẠI", "HỚT TÓC", "THỜI TRANG", "BÁNH MÌ", "PHOTOCOPY", "SỬA XE", "MẮT KÍNH", "TRÀ SỮA", "GIẶT ỦI", "ĐIỆN NƯỚC", "VĂN PHÒNG PHẨM", "TIỆM BÁNH", "NHÀ NGHỈ"];
const BALCONY = [0, 1, 0, 0, 1, 0, 1, 0]; // kiểu mặt tiền nào có ban công

type Layer = "house" | "shop" | "side" | Block | "plain" | "rim" | "roof" | "detail" | "rail" | "sign";
const LAYERS: Layer[] = ["house", "shop", "side", "hotel", "office", "plain", "rim", "roof", "detail", "rail", "sign"];

function buildingMaker(data: SceneData, field: ScanField) {
  const fixed: Record<string, string> = { "Bệnh viện Hoàn Mỹ": "BỆNH VIỆN HOÀN MỸ", "Siêu thị GO!": "GO!", "Chợ Tân Chính": "CHỢ TÂN CHÍNH", "Căn hộ Hoàng Anh Gia Lai": "HOÀNG ANH GIA LAI" };
  const texts = [...GENERIC, ...Object.values(fixed), ...data.signs.map(([, t]) => t)], signs = signSheet(texts);
  const signOf = new Map(data.signs.map(([b], i) => [b, GENERIC.length + Object.keys(fixed).length + i]));
  const skins: Partial<Record<Layer, Skin>> = { house: houseFront(), shop: shopFront(), side: sideWall(), hotel: blockFront("hotel"), office: blockFront("office"), sign: signs };
  const lit: THREE.MeshStandardMaterial[] = [];
  const mats = Object.fromEntries(LAYERS.map((k) => {
    const s = skins[k], m = new THREE.MeshStandardMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: k === "office" ? 0.35 : 0.86, metalness: k === "office" ? 0.2 : 0,
      ...(s ? { map: s.map, emissiveMap: s.glow, emissive: "#fff", emissiveIntensity: 0 } : k === "roof" ? { map: roofing() } : k === "rail" ? { map: railing(), alphaTest: 0.4 } : {}),
    });
    const out = field.wrap(m, { wall: !["roof", "rail", "sign", "detail"].includes(k), glass: !!s && k !== "sign" }); if (s) lit.push(out); return [k, out];
  })) as Record<Layer, THREE.MeshStandardMaterial>;
  const none: [number, number, number, number] = [0, 0, 0, 0], white = new THREE.Color("#fff"), dark = new THREE.Color("#50565a");

  const make = (id: number, b: Record<Layer, Builder>, tanks: V3[]) => {
    const [h10, , name, front, rank, ring] = data.buildings[id], R = rng(id * 7919 + 13), pts = path(ring), h = h10 / 10, n = pts.length;
    const walls = pts.map((p, i) => new Wall(p, pts[(i + 1) % n]));
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n]; area += (p.x * q.y - q.x * p.y) / 2; });
    const label = name ? data.names[name - 1] : "", temple = label === "Chùa Vĩnh An", floors = Math.max(1, Math.round(h / FLOOR)), fh = h / floors, big = !temple && (area > 330 || floors > 8);
    const col = new THREE.Color(temple ? "#f1c56a" : PAINT[Math.floor(R() * PAINT.length)]), soft = col.clone().lerp(new THREE.Color("#b8b2a6"), 0.45);
    if (rank === 0) col.lerp(new THREE.Color("#cdc6b8"), 0.25);
    const cap = (y: number, c: THREE.Color, key: Layer = "plain") => { for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) b[key].tri([pts[i].x, y, -pts[i].y], [pts[j].x, y, -pts[j].y], [pts[k].x, y, -pts[k].y], c); };

    if (big) {
      const style: Block = R() < (floors > 8 ? 0.1 : 0.4) ? "office" : "hotel", tone = style === "office" ? new THREE.Color("#dde6ea") : col, du = Math.floor(R() * CELLS), dv = Math.floor(R() * CELLS);
      walls.forEach((w, i) => {
        if (w.l < 1.8) return w.face(b.plain, 0, w.l, 0, 0, h, none, tone, 0.72);
        const bays = Math.max(1, Math.round(w.l / 3.6)), street = i === front || floors > 8;
        for (let k = 0; k < bays; k++) { const s = street ? [5, 1, 0, 3][(k + id) % 4] : 7; w.face(street ? b.shop : b.plain, (w.l * k) / bays, (w.l * (k + 1)) / bays, 0, 0, fh, street ? [(s + 0.01) / SHOPS, (s + 0.99) / SHOPS, 0, 1] : none, street ? white : soft, 0.8); }
        if (floors > 1) w.face(b[style], 0, w.l, 0, fh, h, [du / CELLS, (du + bays) / CELLS, dv / CELLS, (dv + floors - 1) / CELLS], tone);
        if (style === "hotel" && w.l > 5) for (let f = 1; f < floors; f++) { // ban công chạy dọc từng tầng
          w.box(b.detail, 0.3, w.l - 0.3, 0, 1.1, f * fh - 0.12, f * fh + 0.08, white);
          if (floors > 5) w.face(b.rail, 0.3, w.l - 0.3, 1.05, f * fh + 0.08, f * fh + 1.05, [0, w.l / 2.4, 0, 1], white);
        }
        w.box(b.detail, -0.15, w.l + 0.15, 0, 0.3, h - 0.25, h + 0.05, white);
      });
    } else {
      const design = Math.floor(R() * FRONTS), row = Math.floor(R() * FRONT_ROWS), shop = rank === 2 ? R() < 0.86 : rank === 1 && R() < 0.4;
      walls.forEach((w, i) => {
        if (w.l < 0.5) return;
        const face = i === front && w.l > 2.4;
        if (!face) { const k = Math.floor(R() * 8), m = Math.floor(R() * 8), bays = Math.max(1, Math.round(w.l / 4)); w.face(w.l > 3 ? b.side : b.plain, 0, w.l, 0, 0, h, [k / 8, (k + bays) / 8, m / 8, (m + floors) / 8], soft, 0.7); return; }
        const bays = Math.max(1, Math.round(w.l / 4.8)), sw = w.l / bays;
        for (let k = 0; k < bays; k++) {
          const u0 = k * sw, u1 = u0 + sw, s = shop ? Math.floor(R() * 6) : 6 + Math.floor(R() * 2), e = 0.004;
          w.face(b.shop, u0, u1, 0, 0, fh, [s / SHOPS + e, (s + 1) / SHOPS - e, 0, 1], shop ? white : col, 0.85);
          if (floors > 1) w.face(b.house, u0, u1, 0, fh, h, [design / FRONTS + e, (design + 1) / FRONTS - e, row / FRONT_ROWS, (row + floors - 1) / FRONT_ROWS], col);
          if (BALCONY[design]) for (let f = 1; f < floors; f++) {
            const y = f * fh, d = 1 + (id % 3) * 0.15;
            w.box(b.detail, u0 + 0.12, u1 - 0.12, 0, d, y - 0.14, y + 0.06, white);
            w.face(b.rail, u0 + 0.12, u1 - 0.12, d - 0.04, y + 0.06, y + 1, [0, 2, 0, 1], white);
            for (const u of [u0 + 0.14, u1 - 0.14]) b.rail.quad(w.at(u, 0, y + 0.06), w.at(u, d, y + 0.06), w.at(u, d, y + 1), w.at(u, 0, y + 1), [0, 0.5, 0, 1], white);
            if (R() < 0.35) w.box(b.detail, u0 + 0.5, u0 + 0.5 + sw * 0.5, d - 0.42, d - 0.1, y + 0.06, y + 0.5 + R() * 0.45, new THREE.Color(R() < 0.5 ? "#4d7f3c" : "#6a9a46")); // chậu cây
          } else for (let f = 1; f < floors; f++) w.box(b.detail, u0 + 0.1, u1 - 0.1, 0, 0.32, (f + 1) * fh - 0.42, (f + 1) * fh - 0.3, white);
          if (shop) {
            const own = k === 0 ? signOf.get(id) : undefined, g = own ?? Math.floor(R() * GENERIC.length), y = fh - 0.12, sh = Math.min(1.05, sw / 5.2), sx = g % SIGN_COLS, sy = signs.rows - 1 - Math.floor(g / SIGN_COLS);
            w.box(b.detail, u0 + 0.12, u1 - 0.12, 0, 0.26, y - 0.02, y + sh + 0.02, dark);
            w.face(b.sign, u0 + 0.15, u1 - 0.15, 0.275, y, y + sh, [sx / SIGN_COLS, (sx + 1) / SIGN_COLS, sy / signs.rows, (sy + 1) / signs.rows], white);
            if (R() < 0.55) { const c = new THREE.Color(AWNING[Math.floor(R() * AWNING.length)]), d = 1.5 + R() * 0.7; for (let q = 0; q < 6; q++) { const x0 = u0 + 0.15 + ((sw - 0.3) * q) / 6, x1 = x0 + (sw - 0.3) / 6; b.detail.quad(w.at(x0, d, 2.45), w.at(x1, d, 2.45), w.at(x1, 0.28, 3.05), w.at(x0, 0.28, 3.05), none, q % 2 ? white : c); } }
          }
        }
      });
    }

    // Mái: chùa và nhà thấp lợp ngói hoặc tôn, còn lại là sân thượng có tường chắn, tum và bồn nước
    const pitched = n === 4 && (temple || (!big && floors <= (rank ? 2 : 3) && R() < 0.72));
    if (pitched) {
      const s = walls[0].l + walls[2].l < walls[1].l + walls[3].l ? 0 : 1, q = [0, 1, 2, 3].map((k) => pts[(k + s) % 4]); // q0-q1 là cạnh ngắn
      const tile = temple || R() < 0.45, up = Math.min(q[0].distanceTo(q[1]) * (tile ? 0.3 : 0.17), temple ? 5 : 2.6), c = new THREE.Color(temple ? "#c0552e" : tile ? TILE[Math.floor(R() * TILE.length)] : TIN[Math.floor(R() * TIN.length)]);
      const mid = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25), out = (v: THREE.Vector2) => v.clone().sub(mid).multiplyScalar(1 + (temple ? 2 : 0.7) / (v.distanceTo(mid) || 1)).add(mid);
      const o = q.map(out), m0 = o[0].clone().lerp(o[1], 0.5), m1 = o[2].clone().lerp(o[3], 0.5), at = (v: THREE.Vector2, y: number): V3 => [v.x, y, -v.y], len = m0.distanceTo(m1), wide = o[0].distanceTo(o[1]) / 2;
      const pieces = Math.max(1, Math.round(len / 5));
      for (let k = 0; k < pieces; k++) { // chia dọc để hoa văn không bị kéo giãn
        const f0 = k / pieces, f1 = (k + 1) / pieces, L = (x: THREE.Vector2, y: THREE.Vector2, f: number) => x.clone().lerp(y, f);
        const map: [number, number, number, number] = tile ? [0.005, 0.495, 0, wide / 4] : [0.505, 0.995, 0, wide / 4];
        b.roof.quad(at(L(o[1], o[2], f0), h), at(L(o[1], o[2], f1), h), at(L(m0, m1, f1), h + up), at(L(m0, m1, f0), h + up), map, c);
        b.roof.quad(at(L(o[3], o[0], f0), h), at(L(o[3], o[0], f1), h), at(L(m1, m0, f1), h + up), at(L(m1, m0, f0), h + up), map, c);
      }
      b.plain.tri(at(o[0], h), at(o[1], h), at(m0, h + up), soft); b.plain.tri(at(o[2], h), at(o[3], h), at(m1, h + up), soft);
      return;
    }
    cap(h, new THREE.Color(["#b8a48c", "#a7a49c", "#b0715a", "#94928c", "#c2bdb0"][Math.floor(R() * 5)]));
    const rim = floors === 1 || (rank === 0 && area < 90) ? 0.25 : 0.9; // nhà nhỏ trong kiệt: gờ mái thấp, khỏi dựng mặt trong
    for (const w of walls) if (w.l > 0.4) { w.face(b.plain, 0, w.l, 0, h, h + rim, none, col); if (rank === 0 && area < 90) continue; w.face(b.rim, 0, w.l, -0.14, h, h + rim, none, soft); b.rim.quad(w.at(0, 0, h + rim), w.at(w.l, 0, h + rim), w.at(w.l, -0.14, h + rim), w.at(0, -0.14, h + rim), none, white); }
    const long = walls.reduce((a, w) => (w.l > a.l ? w : a)), depth = area / long.l;
    if (floors > 1 && area > 34 && depth > 3.6 && long.l > 6) {
      const u = long.l * (0.3 + R() * 0.25), wd = Math.min(depth * 0.6, 3.6), c = R() < 0.5 ? col : soft;
      if (big) { long.box(b.plain, u, u + Math.min(long.l * 0.3, 9), -depth * 0.7, -depth * 0.3, h, h + 3.2, soft); }
      else if (R() < 0.6) { long.box(b.plain, u, u + 3.4, -wd - 0.3, -0.3, h, h + 2.5, c); long.box(b.detail, u - 0.3, u + 3.7, -wd - 0.6, 0, h + 2.5, h + 2.64, dark); if (R() < 0.8) tanks.push(long.at(u + 1.7, -wd / 2, h + 2.64)); }
      else if (R() < 0.7) tanks.push(long.at(u + 1.5, -depth * 0.5, h));
      else if (depth > 4) for (let k = 0; k < 3; k++) b.detail.quad(long.at(u + k * 1.3, -depth * 0.75, h + 0.4), long.at(u + k * 1.3 + 1.2, -depth * 0.75, h + 0.4), long.at(u + k * 1.3 + 1.2, -depth * 0.35, h + 1.2), long.at(u + k * 1.3, -depth * 0.35, h + 1.2), none, new THREE.Color("#1f3a5c")); // pin mặt trời
    }
    const own = Object.keys(fixed).indexOf(label);
    if (own >= 0 && front >= 0) { // tên công trình đặt trên nóc
      const w = walls[front], g = GENERIC.length + own, sx = g % SIGN_COLS, sy = signs.rows - 1 - Math.floor(g / SIGN_COLS), L = Math.min(w.l * 0.8, 26), u = (w.l - L) / 2;
      w.box(b.detail, u, u + L, -0.5, 0.1, h + 0.6, h + 0.6 + L / 6, dark); w.face(b.sign, u, u + L, 0.14, h + 0.6, h + 0.6 + L / 6, [sx / SIGN_COLS, (sx + 1) / SIGN_COLS, sy / signs.rows, (sy + 1) / signs.rows], white);
    }
  };
  return { make, mats, setNight: (on: boolean) => lit.forEach((m) => { m.emissiveIntensity = on ? 0.95 : 0; }) };
}

export function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, place: (i: number, o: THREE.Object3D) => void, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(i, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.castShadow = shadow; m.frustumCulled = false;
  return m;
}

/** Như instanced nhưng chia theo ô (mặc định 370 m), để phần khuất tầm nhìn hoặc ở xa khỏi phải vẽ. */
export function tiled(geo: THREE.BufferGeometry, mat: THREE.Material, at: { x: number; z: number }[], place: (i: number, o: THREE.Object3D) => void, { shadow = true, cell = 370, tint }: { shadow?: boolean; cell?: number; tint?: (i: number, c: THREE.Color) => void } = {}): THREE.InstancedMesh[] {
  const cells = new Map<string, number[]>(), c = new THREE.Color();
  at.forEach((p, i) => { const k = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k)!.push(i); });
  return [...cells].map(([key, ids]) => {
    const m = instanced(geo, mat, ids.length, (i, o) => place(ids[i], o), shadow); if (tint) ids.forEach((id, i) => { tint(id, c); m.setColorAt(i, c); });
    const [cx, cz] = key.split(",").map((v) => (Number(v) + 0.5) * cell); m.userData = { cx, cz }; m.frustumCulled = true; m.receiveShadow = shadow; return m;
  });
}
type Fine = { m: THREE.Object3D; x: number; z: number; far: number; from?: number };
const near = (list: THREE.InstancedMesh[], far: number, fine: Fine[]) => { list.forEach((m) => fine.push({ m, x: m.userData.cx, z: m.userData.cz, far })); return list; };

/** Tán lá: khối cầu nhiều mặt, đỉnh xô lệch để không tròn trịa. */
function crown() {
  const raw = new THREE.IcosahedronGeometry(1, 2); raw.deleteAttribute("uv"); raw.deleteAttribute("normal");
  const g = mergeVertices(raw), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.86 + 0.24 * Math.sin(v.x * 7.1 + v.y * 5.3) * Math.cos(v.z * 6.7 - v.y * 3.1); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals();
  return g;
}

/** Mỗi mặt lấy hoa văn lá theo hướng nó quay ra, để không bị kéo vệt. */
function leafUV(g: THREE.BufferGeometry, uv: Float32Array) {
  const p = g.attributes.position, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), face = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); face.subVectors(B, A).cross(C.clone().sub(A));
    const [ax, ay, az] = [Math.abs(face.x), Math.abs(face.y), Math.abs(face.z)];
    [A, B, C].forEach((v, k) => { uv[2 * (i + k)] = (ax > ay && ax > az ? v.z : v.x) * 1.3; uv[2 * (i + k) + 1] = (ay >= ax && ay >= az ? v.z : v.y) * 1.3; });
  }
}
/** Một chùm lá rời, dùng cho cây đổ. */
export function leafBall(turn: number) {
  const g = crown().rotateY(turn).toNonIndexed(), uv = new Float32Array(g.attributes.position.count * 2); leafUV(g, uv); return g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** Tán cây: lõi tối nhiều mặt, bên ngoài là các cành lá phẳng quay nhiều hướng. Pháp tuyến hướng ra từ tâm nên ánh sáng mềm như tán thật. */
function canopy() {
  const R = rng(91), lobes = [[0, 0, 0, 1], [0.66, 0.36, 0.2, 0.72], [-0.6, 0.26, -0.3, 0.7], [0.05, 0.62, -0.1, 0.62]], p: number[] = [], n: number[] = [], t: number[] = [], c: number[] = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const put = (x: number, y: number, z: number, u: number, w: number, dim: number) => { p.push(x, y, z); v.set(x, y * 1.1 + 0.25, z).normalize(); n.push(v.x, v.y, v.z); t.push(u, w); const k = THREE.MathUtils.clamp(0.74 + y * 0.42, 0.4, 1.2) * dim; c.push(k, k, k); };
  for (const [lx, ly, lz, r] of lobes) {
    const core = new THREE.IcosahedronGeometry(r * 0.66, 0).attributes.position;
    for (let i = 0; i < core.count; i++) put(core.getX(i) + lx, core.getY(i) * 0.8 + ly, core.getZ(i) + lz, 0.03 + [0, 0.4, 0.2][i % 3], [0.1, 0.1, 0.8][i % 3], 0.6);
    for (let k = 0, count = Math.round(17 * r); k < count; k++) { // rải đều quanh cầu theo góc vàng
      const y = 1 - (2 * (k + 0.5)) / count, a = k * 2.4 + r * 9, s = Math.sqrt(1 - y * y), d = r * (0.62 + R() * 0.2), w = r * (0.5 + R() * 0.16), o = new THREE.Vector3(Math.cos(a) * s * d + lx, y * d * 0.8 + ly, Math.sin(a) * s * d + lz);
      q.setFromEuler(e.set(R() * 1.4 - 0.7 - y, a + 1.57 + (R() - 0.5) * 1.3, R() * 6.28, "YXZ"));
      const at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new THREE.Vector3(i * w, j * w, 0).applyQuaternion(q).add(o));
      for (const i of [0, 1, 2, 0, 2, 3]) put(at[i].x, at[i].y, at[i].z, [0.52, 0.98, 0.98, 0.52][i], [0.02, 0.02, 0.98, 0.98][i], 1);
    }
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, size] of [["position", p, 3], ["normal", n, 3], ["uv", t, 2], ["color", c, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  return g;
}

const NEAR_TREE = 260;
function greenery(data: SceneData, group: THREE.Group, wrap: ScanField["wrap"], fine: Fine[]) {
  const R = rng(77), T = data.trees.map(([x, y, h, r]) => { const u = R(), v = R(), a = R() * 6.28, w = r ? r / 10 : 1.7 + v * 1.3; return { x: x / 10, z: -y / 10, r: w, h: h ? Math.max(h / 10 - w * 0.9, w * 0.8) : 4.6 + u * 3, tone: v, a }; });
  const map = leaves(), leaf = wrap(new THREE.MeshStandardMaterial({ map, roughness: 1, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }), { leaf: true }), tree = canopy();
  const cut = wrap(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide }));
  const crowns = (g: THREE.BufferGeometry, m: THREE.Material, k: number) => tiled(g, m, T, (i, o) => { const t = T[i]; o.position.set(t.x, t.h, t.z); o.rotation.y = t.a; o.scale.setScalar(t.r * k); }, { cell: 190, tint: (i, c) => c.setHSL(0.23 + (T[i].a / 6.28) * 0.07, 0.5, 0.42 + T[i].tone * 0.12) });
  group.add(...near(tiled(new THREE.CylinderGeometry(0.12, 0.22, 1, 6).translate(0, 0.5, 0), wrap(new THREE.MeshStandardMaterial({ color: "#6d5a47", roughness: 1 })), T, (i, o) => { o.position.set(T[i].x, KERB, T[i].z); o.scale.y = T[i].h - 0.6; }, { cell: 190, shadow: false }), 420, fine),
    ...near(crowns(tree, leaf, 1).map((m) => { m.customDepthMaterial = cut; return m; }), NEAR_TREE, fine));
  // Ở xa thì mỗi cây chỉ còn hai khối tán, mắt không phân biệt được mà nhẹ hơn nhiều
  const blob = mergeGeometries([new THREE.IcosahedronGeometry(0.95, 0), new THREE.OctahedronGeometry(0.72, 0).translate(0.45, 0.42, 0.1)])!, far = crowns(blob, wrap(new THREE.MeshStandardMaterial({ color: "#68784f", roughness: 1, flatShading: true }), { leaf: true }), 1.05);
  group.add(...far); far.forEach((m) => fine.push({ m, x: m.userData.cx, z: m.userData.cz, far: Infinity, from: NEAR_TREE }));
}

export interface Junction { x: number; z: number; arms: { yaw: number; width: number }[] }
/** Xe máy và ô tô đỗ ven phố, dây điện, đèn đường, vạch kẻ. Vị trí là minh họa. */
function furniture(data: SceneData, field: ScanField, group: THREE.Group, wrap: ScanField["wrap"], junctions: Junction[], fine: Fine[]) {
  const paint = wrap(new THREE.MeshStandardMaterial({ color: "#f1f1ea", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { rise: false });
  const dashes: THREE.Object3D[] = [], bikes: [number, number, number][] = [], cars: [number, number, number][] = [], p = new THREE.Vector3(), R = rng(31);
  const crossing = (x: number, z: number, r: number) => junctions.some((j) => (j.x - x) ** 2 + (j.z - z) ** 2 < r * r);
  for (const [w10, r] of data.marks) {
    const line = new Polyline(path(r).map((v) => new THREE.Vector3(v.x, 0, -v.y))), half = w10 / 20;
    for (let s = 3; s < line.length; s += 8) { const o = new THREE.Object3D(); o.rotation.y = line.pose(s, 0, o.position); if (crossing(o.position.x, o.position.z, 14)) continue; o.position.y = 0.02; dashes.push(o); }
    for (const side of [1, -1]) for (let s = 6; s < line.length - 4; s += 1.1) {
      const yaw = line.pose(s, side * (half + 1.7), p);
      if (crossing(p.x, p.z, 16) || !field.free(p.x, p.z)) { s += 3; continue; }
      if (R() < 0.5) bikes.push([p.x, p.z, yaw + Math.PI / 2 + (R() - 0.5) * 0.3]); else if (R() < 0.3) s += 6;
      if (half > 3.4 && R() < 0.03) { const y = line.pose(s, side * (half - 1.1), p); cars.push([p.x, p.z, y + (side > 0 ? 0 : Math.PI)]); s += 5; }
    }
  }
  const zebra: { x: number; z: number; yaw: number }[] = [];
  for (const j of junctions) for (const a of j.arms) for (let k = -a.width / 2 + 0.5; k < a.width / 2; k += 0.95) {
    const d = 10, x = j.x + Math.cos(a.yaw) * d + Math.sin(a.yaw) * k, z = j.z - Math.sin(a.yaw) * d + Math.cos(a.yaw) * k; zebra.push({ x, z, yaw: a.yaw });
  }
  const strip = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  group.add(instanced(strip, paint, dashes.length, (i, o) => { o.copy(dashes[i]); o.scale.set(3, 1, 0.16); }, false), instanced(strip, paint, zebra.length, (i, o) => { o.position.set(zebra[i].x, 0.025, zebra[i].z); o.rotation.y = zebra[i].yaw; o.scale.set(3, 1, 0.5); }, false));

  const tone = ["#b3261e", "#1f2a33", "#e8eaeb", "#24507a", "#2d6b4f", "#9aa1a6"];
  const put = (at: [number, number, number][], y: number, bodies: THREE.BufferGeometry[], trims: THREE.BufferGeometry[]) => {
    const spots = at.map(([x, z]) => ({ x, z })), place = (i: number, o: THREE.Object3D) => { o.position.set(at[i][0], y, at[i][1]); o.rotation.y = at[i][2]; };
    group.add(...near([...tiled(mergeGeometries(bodies)!, wrap(new THREE.MeshStandardMaterial({ roughness: 0.4 })), spots, place, { cell: 150, tint: (i, c) => c.set(tone[(i * 7) % 6]) }), ...tiled(mergeGeometries(trims)!, wrap(new THREE.MeshStandardMaterial({ color: "#1b2024", roughness: 0.5 })), spots, place, { cell: 150, shadow: false })], 300, fine));
  };
  const box = (w: number, h: number, d: number, x: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0), wheel = (r: number, w: number, x: number) => new THREE.CylinderGeometry(r, r, w, 12).rotateX(Math.PI / 2).translate(x, r, 0);
  const lean = (g: THREE.BufferGeometry, x: number, y: number) => g.rotateZ(0.38).translate(x, y, 0); // càng trước và yếm xe ngả về sau
  put(bikes, KERB, [box(0.72, 0.24, 0.24, -0.38, 0.66), box(0.46, 0.09, 0.26, 0.12, 0.42), lean(new THREE.BoxGeometry(0.09, 0.56, 0.36), 0.42, 0.68), box(0.3, 0.05, 0.13, 0.64, 0.62)],
    [wheel(0.29, 0.09, -0.6), wheel(0.29, 0.09, 0.64), box(0.5, 0.24, 0.2, -0.16, 0.42), box(0.66, 0.1, 0.27, -0.3, 0.83), lean(new THREE.BoxGeometry(0.06, 0.8, 0.07), 0.5, 0.68), box(0.06, 0.05, 0.62, 0.34, 1.05), box(0.12, 0.14, 0.18, 0.42, 0.98)]);
  put(cars, 0, [box(4.3, 0.62, 1.75, 0, 0.72), box(2, 0.08, 1.45, -0.2, 1.52)], [box(2.35, 0.5, 1.6, -0.2, 1.24), wheel(0.33, 1.8, -1.35), wheel(0.33, 1.8, 1.35)]);

  // Đèn đường và dây điện
  const L = data.lamps.map(([x, y]) => [x / 10, -y / 10]), std = (color: string, o = {}) => wrap(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o }));
  const bulb = std("#e9ecee", { emissive: "#ffd9a0", emissiveIntensity: 0 });
  group.add(instanced(new THREE.CylinderGeometry(0.09, 0.14, 8, 6).translate(0, 4, 0), std("#8b9093"), L.length, (i, o) => o.position.set(L[i][0], KERB, L[i][1])), instanced(new THREE.IcosahedronGeometry(0.3, 0), bulb, L.length, (i, o) => o.position.set(L[i][0], 8.1, L[i][1]), false));
  const wire: number[] = [];
  L.forEach(([x, z], i) => { const q = L[i + 1], d = q && Math.hypot(q[0] - x, q[1] - z); if (!q || d > 45 || d < 8) return; for (const dy of [0, 0.35, 0.8]) for (let k = 0; k < 5; k++) for (const f of [k / 5, (k + 1) / 5]) wire.push(x + (q[0] - x) * f, 7.6 - dy - Math.sin(Math.PI * f) * 0.9, z + (q[1] - z) * f); });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)), wrap(new THREE.LineBasicMaterial({ color: "#23282b" }))));
  const lampOnly = { rise: false, hide: true }, glow = { map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const pools = instanced(new THREE.PlaneGeometry(19, 19).rotateX(-Math.PI / 2), wrap(new THREE.MeshBasicMaterial({ ...glow, opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), lampOnly), L.length, (i, o) => o.position.set(L[i][0], KERB + 0.04, L[i][1]), false);
  const halos = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(L.flatMap(([x, z]) => [x, 8.1, z]), 3)), wrap(new THREE.PointsMaterial({ ...glow, size: 7 }), lampOnly));
  halos.frustumCulled = false; group.add(pools, halos);
  return (on: boolean) => { bulb.emissiveIntensity = on ? 3 : 0; pools.visible = halos.visible = on; };
}

interface Part { m: THREE.Mesh; from: number; to: number; y?: Float32Array }
export interface City { group: THREE.Group; /** Cho một tòa nhà sập xuống: k từ 0 (nguyên vẹn) tới 1 (đã sập). */ sink(id: number, k: number): void; setNight(on: boolean): void; cull(cam: THREE.Vector3): void }

export async function buildCity(data: SceneData, field: ScanField, junctions: Junction[], progress: (f: number) => Promise<void>): Promise<City> {
  const group = new THREE.Group(), wrap: ScanField["wrap"] = (m, o) => field.wrap(m, o);
  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}, road = false) => wrap(new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o }), { rise: false, shade: true, road });
  group.add(flat(data.ground, -0.12, std("#ffffff", { map: concrete() }), 23));
  group.add(flat(data.land, KERB, std("#ffffff", { map: concrete() }), 11), flat(data.green, KERB, std("#ffffff", { map: lawn() }), 14),
    flat(data.walk, KERB, std("#ffffff", { map: paving() }), 3.2), flat(data.road, 0, std("#ffffff", { map: asphalt() }, true), 14));
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), std("#46544f")); bed.position.y = -5; group.add(bed);

  // Bờ kè hồ và bó vỉa trong vùng dựng chi tiết
  const [W, S, E, N] = data.meta.window, inside = (v: THREE.Vector2) => v.x > W - 60 && v.x < E + 60 && v.y > S - 60 && v.y < N + 60;
  const edge = new Builder(), stone = new THREE.Color("#c6c1b4"), none: [number, number, number, number] = [0, 0, 0, 0];
  for (const [polys, low] of [[data.water, -5], [data.road, -0.3]] as [Rings[], number][]) for (const rings of polys) for (const r of rings) {
    const pts = path(r); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (inside(p)) edge.quad([p.x, low, -p.y], [q.x, low, -q.y], [q.x, KERB, -q.y], [p.x, KERB, -p.y], none, stone, 0.6); });
  }
  group.add(edge.mesh(wrap(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), { rise: false }), false));

  // Nhà, chia thành từng mảng để khuất tầm nhìn thì khỏi vẽ
  const maker = buildingMaker(data, field), chunks = new Map<string, number[]>(), tanks: V3[] = [], fine: Fine[] = [];
  data.buildings.forEach((b, i) => { const k = `${Math.floor(b[5][0] / 10 / CHUNK)},${Math.floor(b[5][1] / 10 / CHUNK)}`; chunks.set(k, [...(chunks.get(k) ?? []), i]); });
  let done = 0; const parts = new Map<number, Part[]>(), tankOf = new Map<number, [number, number]>();
  for (const [key, ids] of chunks) {
    const b = Object.fromEntries(LAYERS.map((k) => [k, new Builder()])) as Record<Layer, Builder>, [cx, cy] = key.split(",").map((v) => (Number(v) + 0.5) * CHUNK);
    const spans: { id: number; k: Layer; from: number; to: number }[] = [];
    for (const id of ids) { const was = LAYERS.map((k) => b[k].p.length / 3), t = tanks.length; maker.make(id, b, tanks); LAYERS.forEach((k, i) => { const to = b[k].p.length / 3; if (to > was[i]) spans.push({ id, k, from: was[i], to }); }); if (tanks.length > t) tankOf.set(id, [t, tanks.length]); }
    for (const k of LAYERS) if (b[k].i.length) { const m = b[k].mesh(maker.mats[k], !["rail", "sign", "rim"].includes(k)); group.add(m); for (const q of spans) if (q.k === k) parts.set(q.id, [...(parts.get(q.id) ?? []), { m, from: q.from, to: q.to }]); if (k === "detail" || k === "rail" || k === "rim") fine.push({ m, x: cx, z: -cy, far: k === "rim" ? 300 : 380 }); }
    await progress(++done / (chunks.size + 1));
  }
  // Nhà ở xa chỉ là khối hộp không đáy, chia ô để phần sau lưng camera khỏi phải vẽ
  const hull = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); hull.setIndex([...hull.index!.array].filter((_, i) => i < 18 || i >= 24)); hull.clearGroups();
  const R = rng(5), shade = data.ring.map(() => PAINT[Math.floor(R() * PAINT.length)]), dull = new THREE.Color("#b5b0a6");
  group.add(...tiled(hull, wrap(new THREE.MeshStandardMaterial({ roughness: 0.95 })), data.ring.map(([x, y]) => ({ x, z: -y })), (i, o) => { const [x, y, w, d, a, h] = data.ring[i]; o.position.set(x, 0, -y); o.rotation.y = (a * Math.PI) / 180; o.scale.set(w, h, d); }, { shadow: false, cell: 700, tint: (i, c) => c.set(shade[i]).lerp(dull, 0.5) }));
  const drum = wrap(new THREE.MeshStandardMaterial({ color: "#dfe4e8", metalness: 0.75, roughness: 0.3 })), slot = new Map<number, [THREE.InstancedMesh, number]>(), seen = new Map<string, number[]>();
  tanks.forEach(([x, , z], i) => { const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`; seen.set(k, [...(seen.get(k) ?? []), i]); });
  for (const [key, ids] of seen) {
    const m = instanced(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 9).rotateZ(Math.PI / 2).translate(0, 1.05, 0), drum, ids.length, (i, o) => { o.position.set(...tanks[ids[i]]); o.rotation.y = ids[i]; }, false), [x, z] = key.split(",").map((v) => (Number(v) + 0.5) * CHUNK);
    ids.forEach((id, i) => slot.set(id, [m, i])); m.frustumCulled = true; group.add(m); fine.push({ m, x, z, far: 420 });
  }

  greenery(data, group, wrap, fine);
  const lamps = furniture(data, field, group, wrap, junctions, fine);
  field.dress(group);
  const setNight = (on: boolean) => { maker.setNight(on); lamps(on); };
  setNight(false);
  const M = new THREE.Matrix4();
  const sink = (id: number, k: number) => {
    for (const q of parts.get(id) ?? []) {
      const a = q.m.geometry.attributes.position as THREE.BufferAttribute; q.y ??= Float32Array.from({ length: q.to - q.from }, (_, i) => a.getY(q.from + i));
      // Mảng tường còn lại cao thấp khác nhau, giống nhà đổ dở
      for (let i = q.from; i < q.to; i++) { const y = q.y[i - q.from], left = 0.1 + 0.14 * (1 + Math.sin(a.getX(i) * 0.9 + a.getZ(i) * 1.7)); a.setY(i, y * (1 - (1 - left) * k)); }
      a.needsUpdate = true;
    }
    const t = tankOf.get(id); if (t) { for (let i = t[0]; i < t[1]; i++) { const [m, at] = slot.get(i)!; m.setMatrixAt(at, k > 0 ? M.makeScale(0, 0, 0) : M.makeRotationY(i).setPosition(...tanks[i])); m.instanceMatrix.needsUpdate = true; } }
  };
  return { group, sink, setNight, cull: (cam) => fine.forEach((f) => { const d = Math.hypot(f.x - cam.x, f.z - cam.z, cam.y); f.m.visible = d < f.far && d >= (f.from ?? 0); }) };
}
