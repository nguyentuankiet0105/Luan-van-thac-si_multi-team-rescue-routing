import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Epoch } from "../types";
import { type Polyline, instanced, leafBall } from "./city";
import type { ScanField } from "./scan";
import { foliage, halo, rng } from "./textures";
import type { SceneData } from "./types";

export type Kind = "tree" | "collapse" | "fire" | "electric";
export const KINDS: Record<Kind, { name: string; color: string }> = {
  tree: { name: "Cây đổ", color: "#5fd068" }, collapse: { name: "Sập công trình", color: "#d9a066" },
  fire: { name: "Hỏa hoạn", color: "#ff5a36" }, electric: { name: "Rò điện", color: "#ffe03a" },
};
/** Một sự cố trong cảnh. `fall` là mã tòa nhà bị sập, `core` là đỉnh tòa nhà cháy hoặc sập. */
export interface Spot { kind: Kind; edge: number; at: THREE.Vector3; seen: boolean; fall?: number; core?: THREE.Vector3 }
interface House { id: number; x: number; z: number; r: number; h: number }

/** Các hạt lửa, khói, bụi: vị trí tính trong shader nên không tốn CPU. */
function particles(at: THREE.Vector3[], spread: number[], o: { n: number; rise: number; size: number; speed: number; from: string; to: string; alpha: number; glow: boolean; grow: number; map: THREE.Texture }, shared: Record<string, THREE.IUniform>) {
  const pos: number[] = [], seed: number[] = [], R = rng(o.n + Math.round(o.rise));
  at.forEach((p, i) => { for (let k = 0; k < o.n; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * spread[i]; pos.push(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); seed.push(R()); } });
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("seed", new THREE.Float32BufferAttribute(seed, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...shared, map: { value: o.map }, a0: { value: new THREE.Color(o.from) }, a1: { value: new THREE.Color(o.to) }, o: { value: new THREE.Vector4(o.rise, o.size, o.speed, o.alpha) }, grow: { value: o.grow } },
    vertexShader: /* glsl */ `attribute float seed; uniform float t; uniform float px; uniform vec4 o; uniform float grow; varying float k;
      void main(){ k = fract(seed * 7.31 + t * o.z * (.7 + seed * .6)); vec3 p = position; p.y += k * o.x * (.6 + .4 * seed);
        p.x += sin(t * 1.7 + seed * 40.) * .5 + k * k * o.x * .32; p.z += cos(t * 1.3 + seed * 60.) * .5;
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(px * o.y * mix(1., grow, k) / max(-v.z, .1), 1., 420.); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 a0; uniform vec3 a1; uniform vec4 o; varying float k;
      void main(){ float m = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(mix(a0, a1, smoothstep(0., .8, k)), m * o.w * smoothstep(0., .08, k) * (1. - smoothstep(.55, 1., k)));
      #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; return m;
}

/** Cây đổ, công trình sập, đám cháy và dây điện đứt trên các đoạn đường của một mốc. */
export class Disasters {
  readonly group = new THREE.Group();
  readonly spots: Spot[] = [];
  readonly view = { t: { value: 0 }, px: { value: 600 } };
  private houses: House[]; private taken = new Map<string, House | null>();
  private soft = halo(); private leaves = foliage();
  private arcs: { line: THREE.LineSegments; at: THREE.Vector3 }[] = []; private rings: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private owned: { o: THREE.Object3D; s: Spot }[] = []; // hiện cùng lúc với sự cố của nó
  private falling: { id: number; k: number; go: boolean }[] = []; private struck = 0;

  constructor(private field: ScanField, private lines: Polyline[], data: SceneData, private keep: THREE.Vector3[], private sink: (id: number, k: number) => void, private water: (x: number, z: number) => number) {
    this.houses = data.buildings.map(([h, , , , , ring], id) => {
      let x = 0, z = 0, r = 0; const n = ring.length / 2;
      for (let i = 0; i < n; i++) { x += ring[2 * i] / 10 / n; z -= ring[2 * i + 1] / 10 / n; }
      for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(ring[2 * i] / 10 - x, -ring[2 * i + 1] / 10 - z));
      return { id, x, z, r, h: h / 10 };
    });
  }
  /** Căn nhà gần đoạn đường nhất, không có người chờ cứu bên cạnh. */
  private house(kind: Kind, edge: number, at: THREE.Vector3) {
    const key = kind + edge; if (this.taken.has(key)) return this.taken.get(key)!;
    let best: House | null = null, gap = 45; const busy = [...this.taken.values()];
    for (const h of this.houses) { if (h.r < 5 || h.r > 17 || h.h < 6 || busy.includes(h)) continue; const d = Math.hypot(h.x - at.x, h.z - at.z) - Math.min(h.h, 14) * 0.4; if (d < gap && this.keep.every((p) => Math.hypot(p.x - h.x, p.z - h.z) > h.r + 6)) { gap = d; best = h; } }
    this.taken.set(key, best); return best;
  }
  reset() { this.spots.length = 0; this.taken.clear(); this.falling.forEach((f) => this.sink(f.id, 0)); this.falling = []; this.clear(); }
  private clear() { for (const o of [...this.group.children]) { o.removeFromParent(); o.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); for (const k of [m.material].flat()) (k as THREE.Material | undefined)?.dispose(); }); } this.arcs = []; this.rings = []; this.owned = []; }
  private own(s: Spot, ...l: THREE.Object3D[]) { for (const o of l) { o.userData.y = o.position.y; o.renderOrder = 2; /* vẽ sau mặt nước */ this.owned.push({ o, s }); this.group.add(o); } }

  /** Dựng lại theo tình trạng của mốc; trả về các sự cố vừa xuất hiện. */
  enter(epoch: Epoch): Spot[] {
    const fresh: Spot[] = [];
    for (const [id, info] of Object.entries(epoch.edges)) for (const kind of Object.keys(KINDS) as Kind[]) {
      if ((info.h[kind] ?? 0) < 0.5 || this.spots.some((s) => s.kind === kind && s.edge === +id)) continue; // dưới 0,5 chỉ là khói lan tới
      const line = this.lines[+id], at = new THREE.Vector3(); line.pose(line.length / 2, 0, at); fresh.push({ kind, edge: +id, at, seen: false });
    }
    this.spots.push(...fresh); this.clear();
    const of = (k: Kind) => this.spots.filter((s) => s.kind === k);
    this.trees(of("tree")); this.ruins(of("collapse"), epoch.t === 0); this.fires(of("fire")); this.wires(of("electric"));
    return fresh;
  }
  /** Tòa nhà bắt đầu đổ khi UAV nhìn tới, hoặc khi đã qua phần báo sự cố. */
  drop(near: THREE.Vector3 | null) { for (const s of this.spots) if (s.fall != null) { const f = this.falling.find((q) => q.id === s.fall)!; if (!near || Math.hypot(near.x - s.at.x, near.z - s.at.z) < 200) f.go = true; } }

  private mat(color: string, o: THREE.MeshLambertMaterialParameters = {}) { return this.field.wrap(new THREE.MeshLambertMaterial({ color, ...o }), { hide: true }); }
  private trees(spots: Spot[]) {
    const wood: THREE.BufferGeometry[] = [], leaf: THREE.BufferGeometry[] = [], soil: THREE.BufferGeometry[] = [], p = new THREE.Vector3();
    spots.forEach((s, i) => {
      const line = this.lines[s.edge], R = rng(s.edge * 13 + 5);
      // Hai cây nằm chắn ngang mặt đường, gốc bật lên ở vỉa hè.
      for (const side of [-1, 1]) {
        const yaw = line.pose(line.length / 2 + side * (2.5 + R() * 2), side * 6.5, p), turn = new THREE.Matrix4().makeRotationY(yaw + (side > 0 ? 1 : -1) * (Math.PI / 2 + (R() - 0.5) * 0.5)).setPosition(p.x, 0, p.z), k = 1.15 + R() * 0.3;
        const put = (g: THREE.BufferGeometry, list: THREE.BufferGeometry[]) => list.push(g.applyMatrix4(new THREE.Matrix4().makeScale(k, k, k)).applyMatrix4(turn));
        put(new THREE.CylinderGeometry(0.24, 0.42, 7.5, 9).rotateZ(-Math.PI / 2 + 0.07).translate(3.4, 0.75, 0), wood);
        for (const [x, a, l] of [[5, 0.7, 3.2], [5.8, -0.8, 3], [6.6, 0.35, 2.6]]) put(new THREE.CylinderGeometry(0.07, 0.15, l, 6).translate(0, l / 2, 0).rotateZ(-1.15).rotateY(a).translate(x, 0.9, 0), wood);
        put(new THREE.CylinderGeometry(1.5, 1.15, 0.5, 11).rotateZ(-Math.PI / 2).translate(-0.5, 0.95, 0), soil);
        for (let q = 0; q < 7; q++) { const a = (q / 7) * 6.28; put(new THREE.CylinderGeometry(0.03, 0.11, 1.7, 5).rotateX(a).translate(-0.7, 0.95 + Math.cos(a) * 1.4, Math.sin(a) * 1.4), wood); }
        for (const [x, y, z, r] of [[8, 1.7, 0.3, 2.3], [6.7, 1.5, 1.9, 1.7], [6.9, 1.4, -1.8, 1.8], [9.8, 1.2, 0.2, 1.6]]) put(leafBall(i + x).scale(r, r * 0.8, r).translate(x, y, z), leaf);
      }
    });
    const add = (l: THREE.BufferGeometry[], m: THREE.Material) => { if (l.length) { const o = new THREE.Mesh(mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!, m); o.castShadow = o.receiveShadow = true; this.group.add(o); } };
    add(wood, this.mat("#7a5a3e")); add(soil, this.mat("#5b4330")); add(leaf, this.mat("#8fbf5a", { map: this.leaves })); this.field.dress(this.group);
  }
  private ruins(spots: Spot[], down: boolean) {
    const R = rng(41), bits: { p: THREE.Vector3; s: THREE.Vector3; r: THREE.Euler; c: string }[] = [];
    spots.forEach((s) => {
      const h = this.house("collapse", s.edge, s.at); if (!h) return; s.core = new THREE.Vector3(h.x, h.h, h.z);
      if (s.fall == null) { s.fall = h.id; this.falling.push({ id: h.id, k: 0, go: down }); }
      const to = new THREE.Vector2(s.at.x - h.x, s.at.z - h.z), n = 150;
      for (let k = 0; k < n; k++) {
        // Phần lớn chất đống trên nền nhà, một phần tràn ra tới giữa đường.
        const out = k > n * 0.55 ? 0.35 + R() * 0.75 : 0, a = R() * 6.28, r = Math.sqrt(R()) * h.r * (out ? 0.55 : 0.95), x = h.x + to.x * out + Math.cos(a) * r, z = h.z + to.y * out + Math.sin(a) * r;
        const pile = out ? 0.5 + R() * 0.8 : Math.max(0.3, (1 - r / h.r) * 3.4 + R() * 1.4), slab = R();
        bits.push({ p: new THREE.Vector3(x, pile, z), r: new THREE.Euler((R() - 0.5) * 1.5, R() * 6, (R() - 0.5) * 1.5), c: ["#b9b2a6", "#9c948a", "#a5583f", "#8d4a36", "#cfc6b4", "#77726b"][Math.floor(R() * 6)],
          s: slab > 0.75 ? new THREE.Vector3(2.2 + R() * 2.4, 0.22, 1.6 + R() * 1.8) : slab > 0.6 ? new THREE.Vector3(0.3, 0.3, 3 + R() * 2.5) : new THREE.Vector3(0.5 + R() * 1.1, 0.4 + R() * 0.7, 0.5 + R() * 1.1) });
      }
      this.own(s, particles([new THREE.Vector3(h.x, 1, h.z)], [h.r], { n: 16, rise: 15, size: 9, speed: 0.09, from: "#b8aa96", to: "#d8d0c4", alpha: 0.34, glow: false, grow: 2.4, map: this.soft }, this.view));
    });
    if (!bits.length) return;
    const o = instanced(new THREE.BoxGeometry(1, 1, 1), this.mat("#ffffff"), bits.length, (i, t) => { t.position.copy(bits[i].p); t.rotation.copy(bits[i].r); t.scale.copy(bits[i].s); }), c = new THREE.Color();
    bits.forEach((b, i) => o.setColorAt(i, c.set(b.c))); this.group.add(o); this.field.dress(o);
  }
  private fires(spots: Spot[]) {
    const flame = { rise: 13, size: 6.5, speed: 0.95, from: "#ffd35a", to: "#ff2d06", alpha: 0.85, glow: true, grow: 0.35, map: this.soft };
    for (const s of spots) {
      const h = this.house("fire", s.edge, s.at), p = h ? new THREE.Vector3(h.x, h.h, h.z) : s.at.clone().setY(0.5), wide = h ? h.r * 0.62 : 3, k = h ? Math.min(1, (h.r * 0.95) / (Math.hypot(s.at.x - h.x, s.at.z - h.z) || 1)) : 0;
      if (h) s.core = new THREE.Vector3(h.x, h.h, h.z);
      // Lửa táp ra phía mặt đường
      const face = h ? new THREE.Vector3(h.x + (s.at.x - h.x) * k, h.h * 0.35, h.z + (s.at.z - h.z) * k) : p;
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(46, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.soft, color: "#ff6a1e", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(s.at.x, 0.4, s.at.z);
      this.own(s, glow, particles([p], [wide], { n: 30, rise: 75, size: 13, speed: 0.13, from: "#1b1816", to: "#5a5653", alpha: 0.62, glow: false, grow: 3.2, map: this.soft }, this.view),
        particles([p], [wide], { ...flame, n: 90 }, this.view), particles([face], [wide * 0.45], { ...flame, n: 44, rise: 9, size: 4.6 }, this.view));
    }
  }
  private wires(spots: Spot[]) {
    const R = rng(77), poles: THREE.BufferGeometry[] = [], p = new THREE.Vector3(), q = new THREE.Vector3();
    for (const s of spots) {
      const cable: number[] = [], tips: THREE.Vector3[] = [], top = 0.35, line = this.lines[s.edge], yaw = line.pose(line.length / 2, 5.5, p), turn = new THREE.Matrix4().makeRotationY(yaw + Math.PI / 2 - 0.35).setPosition(p.x, 0, p.z);
      // Cột điện gãy, ngả ra đường
      poles.push(...[new THREE.CylinderGeometry(0.16, 0.24, 9, 8).rotateZ(-1.2).translate(4, 1.9, 0), new THREE.BoxGeometry(0.16, 0.16, 2.4).translate(7.6, 3.2, 0), new THREE.BoxGeometry(0.7, 1, 0.7).translate(5.6, 2.9, 0.5)].map((g) => g.applyMatrix4(turn)));
      for (let w = 0; w < 4; w++) {
        const a = new THREE.Vector3(7.6, 3.2, (w - 1.5) * 0.7).applyMatrix4(turn); line.pose(line.length / 2 + (w % 2 ? 1 : -1) * (6 + R() * 9), (R() - 0.5) * 8, q); q.y = top;
        for (let k = 0; k < 8; k++) for (const f of [k / 8, (k + 1) / 8]) cable.push(a.x + (q.x - a.x) * f, a.y + (q.y - a.y) * (1 - (1 - f) ** 2.4), a.z + (q.z - a.z) * f);
        const arc = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(14 * 6), 3)), new THREE.LineBasicMaterial({ color: "#c9f2ff", transparent: true, blending: THREE.AdditiveBlending })); arc.frustumCulled = false; tips.push(q.clone()); this.arcs.push({ line: arc, at: tips[w] }); this.own(s, arc);
      }
      for (let w = 0; w < 3; w++) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe94a", transparent: true, depthWrite: false, side: THREE.DoubleSide })); ring.position.set(s.at.x, top + 0.1, s.at.z); ring.userData.lag = w / 3; this.rings.push(ring); this.own(s, ring); }
      const pool = new THREE.Mesh(new THREE.CircleGeometry(13, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe03a", transparent: true, opacity: 0.32, depthWrite: false })); pool.position.set(s.at.x, top, s.at.z);
      this.own(s, pool, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(cable, 3)), new THREE.LineBasicMaterial({ color: "#15181a" })),
        particles(tips, tips.map(() => 0.4), { n: 14, rise: 5, size: 1.5, speed: 1.9, from: "#ffffff", to: "#58c8ff", alpha: 1, glow: true, grow: 0.3, map: this.soft }, this.view));
    }
    if (!spots.length) return;
    const o = new THREE.Mesh(mergeGeometries(poles.map((g) => (g.index ? g.toNonIndexed() : g)))!, this.mat("#a8adb0")); o.castShadow = true; this.group.add(o); this.field.dress(o);
  }
  /** open: đã quét xong cả khu; nếu chưa thì chỉ hiện sự cố UAV đã thấy. */
  update(dt: number, time: number, open: boolean) {
    this.view.t.value = time; for (const { o, s } of this.owned) { o.visible = open || s.seen; if (s.kind === "electric") o.position.y = o.userData.y + this.water(s.at.x, s.at.z); } // tia điện và vòng cảnh báo nổi theo mặt nước
    for (const f of this.falling) { if (f.go && f.k < 1) { f.k = Math.min(1, f.k + dt / 1.6); this.sink(f.id, f.k * f.k); } }
    this.rings.forEach((r) => { const k = (time * 0.55 + r.userData.lag) % 1; r.scale.setScalar(2 + k * 11); r.material.opacity = 0.9 * (1 - k); });
    if (time - this.struck > 0.07 || time < this.struck) {
      this.struck = time;
      for (const { line, at } of this.arcs) {
        const a = line.geometry.attributes.position as THREE.BufferAttribute; if (!line.visible) continue; (line.material as THREE.LineBasicMaterial).opacity = Math.random() < 0.55 ? 1 : 0;
        for (let b = 0, i = 0; b < 2; b++) { let x = at.x, y = at.y, z = at.z; const dx = Math.random() - 0.5, dz = Math.random() - 0.5; for (let k = 0; k < 7; k++) { a.setXYZ(i++, x, y, z); x += dx * 2.4 + (Math.random() - 0.5) * 1.3; y = Math.max(at.y, y + (Math.random() - 0.38) * 1.3); z += dz * 2.4 + (Math.random() - 0.5) * 1.3; a.setXYZ(i++, x, y, z); } }
        a.needsUpdate = true;
      }
    }
  }
}
