import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Epoch, Graph } from "../types";
import { Polyline, instanced } from "./city";
import { fuse } from "./fuse";
import type { ScanField } from "./scan";
import { ripples, rng } from "./textures";

type XZ = (lat: number, lon: number) => [number, number];

/** Máy bay không người lái bốn cánh, mũi hướng +X, kèm chùm tia quét bên dưới. Phóng to gấp nhiều lần để nhìn rõ. */
export class Drone {
  readonly g = new THREE.Group();
  readonly beam = new THREE.Group();
  private body = new THREE.Group();
  private rotors: THREE.Object3D[] = [];
  private fan: THREE.Mesh; private cone: THREE.Mesh; private ring: THREE.Mesh;
  heading = 0; alt = 120; vx = 0; vz = 0;
  constructor() {
    const m = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, ...o });
    const shell = m("#f3f5f6"), dark = m("#23282c"), orange = m("#ff6a1a"), add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; this.body.add(o); return o; };
    add(new THREE.SphereGeometry(1, 24, 16).scale(1.7, 0.55, 0.95), shell); add(new THREE.SphereGeometry(1, 20, 12).scale(1.1, 0.3, 0.6), dark, 0.5, 0.34);
    add(new THREE.BoxGeometry(1.5, 0.12, 0.3), orange, -0.7, 0.52); add(new THREE.SphereGeometry(0.42, 16, 12), dark, 0.9, -0.62); add(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 14).rotateZ(Math.PI / 2), m("#3fb6ff", { emissive: "#1d8fff", emissiveIntensity: 1.4 }), 1.3, -0.62);
    for (const [x, z] of [[1.9, 1.9], [1.9, -1.9], [-1.9, 1.9], [-1.9, -1.9]]) {
      const arm = add(new THREE.CylinderGeometry(0.11, 0.17, 2.6, 8).rotateZ(Math.PI / 2), shell, x / 2, 0.08, z / 2); arm.rotation.y = -Math.atan2(z, x);
      add(new THREE.CylinderGeometry(0.26, 0.3, 0.42, 12), dark, x, 0.25, z);
      add(new THREE.SphereGeometry(0.12, 8, 6), m(x > 0 ? "#38e07b" : "#ff3b30", { emissive: x > 0 ? "#38e07b" : "#ff3b30", emissiveIntensity: 3 }), x, -0.05, z);
      const r = new THREE.Group(); r.position.set(x, 0.52, z);
      for (const a of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.16).translate(0.68, 0, 0), dark); b.rotation.y = a; r.add(b); }
      r.add(new THREE.Mesh(new THREE.CircleGeometry(1.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#dfeaf0", transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
      this.body.add(r); this.rotors.push(r);
    }
    for (const z of [0.75, -0.75]) add(new THREE.BoxGeometry(2, 0.09, 0.09), dark, 0, -1.05, z);
    fuse(this.body);
    this.body.scale.setScalar(2.1); this.g.add(this.body);
    const ray = (o: number) => new THREE.MeshBasicMaterial({ color: "#39e6ff", transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0), ray(0.045));
    this.fan = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, -1, 0, -1, -1, 0], 3)), ray(0.2));
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2), ray(0.8));
    this.beam.add(this.cone, this.fan, this.ring); this.g.add(this.beam);
  }
  get radius() { return THREE.MathUtils.clamp(this.alt * 0.95, 55, 150); }
  pose(time: number, dt: number, scanning: boolean, spin: number) {
    this.rotors.forEach((r, i) => { r.rotation.y += dt * (i % 2 ? 46 : -46); });
    const c = Math.cos(this.heading), s = Math.sin(this.heading), fwd = this.vx * c - this.vz * s, side = this.vx * s + this.vz * c, e = 1 - Math.exp(-dt * 4);
    this.body.rotation.y = this.heading;
    this.body.rotation.order = "YXZ";
    this.body.rotation.z += (THREE.MathUtils.clamp(-fwd * 0.005, -0.32, 0.32) - this.body.rotation.z) * e; this.body.rotation.x += (THREE.MathUtils.clamp(side * 0.006, -0.32, 0.32) - this.body.rotation.x) * e;
    this.g.position.y = this.alt + Math.sin(time * 1.6) * 0.5;
    this.beam.visible = scanning;
    this.beam.scale.set(this.radius, this.g.position.y - 0.8, this.radius); this.ring.position.y = -1; this.fan.rotation.y = -spin;
  }
}

/** Mặt nước ngập: nội suy mực ngập từ các đoạn đường của artifact, bờ nước thoải dần ra ngoài. */
export class Flood {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private nx: number; private nz: number; private now: Float32Array; private want: Float32Array;
  private pts: { x: number; z: number; e: number }[] = [];
  private tide: THREE.DataTexture; private busy = false; private pond: boolean[];
  constructor(private field: ScanField, graph: Graph, xz: XZ, private cell = 11) {
    this.nx = Math.ceil(field.w / cell) + 1; this.nz = Math.ceil(field.d / cell) + 1;
    this.now = new Float32Array(this.nx * this.nz).fill(-0.5); this.want = this.now.slice();
    this.pond = Array.from(this.now, (_, k) => { const x = field.x0 + (k % this.nx) * cell, z = field.z0 + Math.floor(k / this.nx) * cell; return [[0, 0], [cell, 0], [-cell, 0], [0, cell], [0, -cell]].some(([a, b]) => field.wet(x + a, z + b)); }); // hồ giữ mặt nước riêng khi chưa ngập
    const g = new THREE.PlaneGeometry(field.w, field.d, this.nx - 1, this.nz - 1).rotateX(-Math.PI / 2).translate(field.x0 + field.w / 2, 0, field.z0 + field.d / 2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const uv = g.attributes.uv, normal = ripples(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 34, uv.getY(i) * 32);
    this.mesh = new THREE.Mesh(g, field.wrap(new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, emissive: "#0a4f9e", emissiveIntensity: 0.35, roughness: 0.22, metalness: 0, envMapIntensity: 0.5, normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.93 }), { rise: false, hide: true, water: true }));
    this.mesh.receiveShadow = true;
    this.tide = new THREE.DataTexture(new Uint8Array(this.nx * this.nz), this.nx, this.nz, THREE.RedFormat); this.tide.unpackAlignment = 1; this.tide.magFilter = this.tide.minFilter = THREE.LinearFilter; field.uniforms.uTide.value = this.tide;
    graph.edges.forEach((ed, e) => { const line = new Polyline(ed.geom.map(([a, b]) => { const [x, z] = xz(a, b); return new THREE.Vector3(x, 0, z); })), p = new THREE.Vector3(), n = Math.max(1, Math.round(line.length / 24)); for (let k = 0; k <= n; k++) { line.pose((line.length * k) / n, 0, p); this.pts.push({ x: p.x, z: p.z, e }); } });
    this.apply();
  }
  /** `banks` là các điểm tập kết ở mép nước: nền đất nhô khỏi mặt nước để xe đường bộ vào đón được. */
  set(edges: Epoch["edges"], instant = false, banks: THREE.Vector3[] = []) {
    const sum = new Float32Array(this.want.length), top = new Float32Array(this.want.length), R = 75, q = Math.ceil(R / this.cell);
    // Đoạn khô được tính nặng hơn, để nước ở đoạn bên cạnh không tràn lên chỗ xe vẫn chạy bình thường.
    for (const p of [...this.pts, ...banks.map((b) => ({ x: b.x, z: b.z, e: -1 }))]) {
      const d = edges[p.e]?.h.flood_m ?? 0, v = d ? d : -0.45, heavy = p.e < 0 ? 8 : d ? 1 : 3, i0 = Math.round((p.x - this.field.x0) / this.cell), j0 = Math.round((p.z - this.field.z0) / this.cell);
      for (let j = Math.max(0, j0 - q); j <= Math.min(this.nz - 1, j0 + q); j++) for (let i = Math.max(0, i0 - q); i <= Math.min(this.nx - 1, i0 + q); i++) {
        const r2 = (i * this.cell + this.field.x0 - p.x) ** 2 + (j * this.cell + this.field.z0 - p.z) ** 2;
        if (r2 > R * R) continue;
        const w = heavy / (r2 + 60) ** 1.6, k = j * this.nx + i; sum[k] += w; top[k] += w * v;
      }
    }
    this.want = top.map((v, k) => { const h = sum[k] ? v / sum[k] : -0.5; return h < 0.05 && this.pond[k] ? -1.6 : h; }); this.busy = true;
    if (instant) { this.now.set(this.want); this.apply(); this.busy = false; }
  }
  update(dt: number, time: number) {
    this.mesh.material.normalMap!.offset.set(time * 0.015, time * 0.02);
    if (!this.busy) return;
    let gap = 0; const k = 1 - Math.exp(-dt * 0.9);
    for (let i = 0; i < this.now.length; i++) { const d = this.want[i] - this.now[i]; this.now[i] += d * k; gap = Math.max(gap, Math.abs(d)); }
    if (gap < 0.01) this.busy = false;
    this.apply();
  }
  /** Xanh lam để không lẫn với mặt đường và hồ; càng sâu càng đậm. */
  private apply() {
    const a = this.mesh.geometry.attributes.position as THREE.BufferAttribute, c = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < this.now.length; i++) { a.setY(i, this.now[i]); const k = THREE.MathUtils.clamp(this.now[i] / 1.1, 0, 1); c.setXYZ(i, 0.02, 0.24 - 0.17 * k, 0.72 - 0.34 * k); }
    const t = this.tide.image.data as Uint8Array; for (let i = 0; i < t.length; i++) t[i] = THREE.MathUtils.clamp((this.now[i] + 0.5) * 127.5, 0, 255); this.tide.needsUpdate = true;
    a.needsUpdate = c.needsUpdate = true;
  }
  at(x: number, z: number) {
    const fx = THREE.MathUtils.clamp((x - this.field.x0) / this.cell, 0, this.nx - 1.001), fz = THREE.MathUtils.clamp((z - this.field.z0) / this.cell, 0, this.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, v = (p: number, q: number) => this.now[q * this.nx + p];
    return Math.max(0, (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b);
  }
}

/** Đất đá và vật cản lặt vặt trên các đoạn đường có nguy cơ. */
export function rubble(epoch: Epoch, lines: Polyline[], field: ScanField): THREE.Group {
  const group = new THREE.Group(), R = rng(99), p = new THREE.Vector3(), rocks: { x: number; z: number; s: number }[] = [], logs: { x: number; z: number; a: number; s: number }[] = [];
  for (const [id, info] of Object.entries(epoch.edges)) {
    const line = lines[Number(id)], debris = info.h.debris ?? 0, block = info.h.obstruction ?? 0;
    if (debris > 0.05) for (let k = 0, n = Math.min(90, Math.round(line.length * debris * 0.9)); k < n; k++) { line.pose(line.length * (0.5 + (R() + R() - 1) * 0.4), (R() - 0.5) * 7, p); rocks.push({ x: p.x, z: p.z, s: 0.25 + R() * R() * 1.5 * (0.5 + debris) }); }
    if (block > 0.05) for (let k = 0, n = 1 + Math.round(block * 3); k < n; k++) { const a = line.pose(line.length * (0.35 + 0.3 * R()), (R() - 0.5) * 3, p); logs.push({ x: p.x, z: p.z, a: a + Math.PI / 2 + (R() - 0.5), s: 0.6 + block * 0.6 }); }
  }
  const m = (color: string) => field.wrap(new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }), { hide: true }), c = new THREE.Color();
  if (rocks.length) { const o = instanced(new THREE.DodecahedronGeometry(1, 0), m("#fff"), rocks.length, (i, t) => { const r = rocks[i]; t.position.set(r.x, r.s * 0.3, r.z); t.rotation.set(i, i * 2, i * 3); t.scale.set(r.s, r.s * 0.7, r.s); }); rocks.forEach((_, i) => o.setColorAt(i, c.set(["#8a7a68", "#a0866a", "#77706a", "#a2583f"][i % 4]))); group.add(o); }
  if (logs.length) {
    const at = (y: number, off = 0) => (i: number, t: THREE.Object3D) => { const l = logs[i]; t.position.set(l.x + Math.cos(l.a) * off * l.s, y * l.s, l.z - Math.sin(l.a) * off * l.s); t.rotation.y = l.a; t.scale.setScalar(l.s); };
    group.add(instanced(new THREE.CylinderGeometry(0.22, 0.4, 8, 7).rotateZ(Math.PI / 2), m("#6a5038"), logs.length, at(0.5)), instanced(new THREE.IcosahedronGeometry(2, 1).scale(1.3, 0.75, 1), m("#46702f"), logs.length, at(1.1, 4)), instanced(new THREE.IcosahedronGeometry(1.4, 1), m("#557f38"), logs.length, at(1, 2.2)));
  }
  field.dress(group);
  return group;
}

/** Một người, cao chừng 1,85 m, gốc ở bàn chân. `call`: đang giơ tay gọi. */
export function person(R: () => number, call: boolean): THREE.BufferGeometry {
  const tones = ["#e4572e", "#f3a712", "#2e86ab", "#a23b72", "#f5f5f0", "#3bb273"], shirt = tones[Math.floor(R() * 6)];
  const part = (g: THREE.BufferGeometry, color: string) => { const c = new THREE.Color(color), n = g.attributes.position.count; g.setAttribute("color", new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g; };
  const bits = [part(new THREE.CapsuleGeometry(0.17, 0.5, 4, 8).translate(0, 1.12, 0), shirt), part(new THREE.SphereGeometry(0.15, 12, 10).translate(0, 1.68, 0), "#d9a27a"), part(new THREE.SphereGeometry(0.16, 10, 6, 0, 6.3, 0, 1.5).translate(0, 1.71, 0), "#241c18")];
  for (const s of [1, -1]) {
    const arm = new THREE.CapsuleGeometry(0.05, 0.5, 3, 6);
    bits.push(part(new THREE.CapsuleGeometry(0.075, 0.6, 3, 6).translate(0, 0.42, s * 0.1), "#2c3440"), part(call ? arm.translate(0, 0.3, 0).rotateX(s * (0.3 + R() * 0.7)).translate(0, 1.35, s * 0.2) : arm.rotateX(s * -0.12).translate(0, 1.08, s * 0.25), "#d9a27a"));
  }
  const all = mergeGeometries(bits)!; all.userData.shirt = shirt; return all;
}

/** Nhóm người chờ cứu, kèm cột sáng để thấy từ xa. */
export class Victims {
  readonly g = new THREE.Group();
  private people = new THREE.Group(); private pole: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private pad: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  found = false; left: number;
  get saved() { return !this.left; }
  private readonly spot: THREE.Vector3; private bodies: number; walking = false;
  /** Số người còn thấy ở chỗ chờ khi có nhóm đang lên hoặc xuống xe; null là thấy đủ. */
  show: number | null = null;
  /** `hub`: bến của xuồng, lúc đầu chưa có ai; người ở đó là người xuồng vừa đưa lên bờ. */
  constructor(readonly at: THREE.Vector3, readonly count: number, seed: number, readonly hub = false) {
    this.left = hub ? 0 : count; this.spot = at.clone(); this.bodies = count = hub ? 12 : count;
    const R = rng(seed * 31 + 7), cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    for (let i = 0; i < count; i++) {
      const o = new THREE.Mesh(person(R, true), cloth), a = (i / count) * 6.28, r = count > 1 ? 0.75 + R() * 0.35 : 0;
      o.castShadow = true; o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.rotation.y = R() * 6; o.scale.setScalar(1.5 + R() * 0.15); this.people.add(o);
    }
    this.pole = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 60, 16, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: "#ff7a1a", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pad = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 40).rotateX(-Math.PI / 2).translate(0, 0.12, 0), new THREE.MeshBasicMaterial({ color: "#ff7a1a", transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    this.g.position.copy(at); this.g.add(this.people, this.pole, this.pad); this.g.visible = false;
  }
  /** Dời cả nhóm tới chỗ mới khi họ đi bộ tới điểm tập kết. */
  move(p: THREE.Vector3, walking: boolean) { this.at.copy(p); this.g.position.copy(p); this.walking = walking; }
  /** Chỗ đứng, hướng, cỡ và màu áo của người thứ i. */
  slot(i: number) { const o = this.people.children[i % this.bodies] as THREE.Mesh; return { at: o.position.clone().setY(0).add(this.at), yaw: o.rotation.y, size: o.scale.x, shirt: o.geometry.userData.shirt as string }; }
  reset() { this.show = null; this.found = false; this.left = this.hub ? 0 : this.count; this.move(this.spot, false); }
  update(time: number, cam: THREE.Vector3) {
    this.g.visible = this.found && (!this.hub || this.left > 0 || !!this.show); this.people.visible = (!this.saved || !!this.show) && cam.distanceTo(this.at) < 420;
    const c = this.saved ? "#27c46b" : "#ff7a1a"; this.pole.material.color.set(c); this.pad.material.color.set(c); this.pole.material.opacity = this.saved ? 0.07 : 0.2 + 0.08 * Math.sin(time * 3); this.pad.scale.setScalar(this.saved ? 1 : 1 + 0.25 * ((time * 0.8) % 1));
    if (this.people.visible) this.people.children.forEach((p, i) => { p.visible = i < Math.min(this.show ?? this.left, this.bodies); p.position.y = Math.max(0, Math.sin(time * (this.walking ? 9 : 5) + i * 1.7)) * (this.walking ? 0.12 : 0.22); p.rotation.z = Math.sin(time * 4 + i) * 0.06; });
  }
}

/** Dải băng phát sáng nằm trên đường, có mũi tên chạy; phần đã đi qua thì mờ. Thấy được cả khi khuất sau nhà. */
export function ribbon(lines: THREE.Vector3[][], color: string, width: number, y: number, dashed = false, through = 0.4): THREE.Group {
  const pos: number[] = [], off: number[] = [], dist: number[] = [], side: number[] = [], idx: number[] = [];
  for (const pts of lines) {
    let d = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (-(b.z - a.z) / l) * 0.5, nz = ((b.x - a.x) / l) * 0.5;
      if (i) d += p.distanceTo(pts[i - 1]);
      const k = pos.length / 3; pos.push(p.x, y, p.z, p.x, y, p.z); off.push(nx, nz, -nx, -nz); dist.push(d, d); side.push(1, -1);
      if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    });
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("off", new THREE.Float32BufferAttribute(off, 2)).setAttribute("dist", new THREE.Float32BufferAttribute(dist, 1)).setAttribute("edge", new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  const uniforms = { c: { value: new THREE.Color(color) }, t: { value: 0 }, passed: { value: -1 }, wide: { value: width } }, out = new THREE.Group();
  for (const [ghost, o] of [[true, through], [false, dashed ? 0.9 : 0.62]] as const) {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...uniforms, o: { value: o } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, depthFunc: ghost ? THREE.GreaterDepth : THREE.LessEqualDepth,
      vertexShader: "attribute float dist; attribute float edge; attribute vec2 off; uniform float wide; varying float d; varying float e; varying float far; void main(){ d = dist; e = edge; far = distance(position, cameraPosition); vec3 p = position; p.xz += off * clamp(far * .02, min(1.2, wide), wide); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
      fragmentShader: `uniform vec3 c; uniform float t; uniform float o; uniform float passed; varying float d; varying float e; varying float far;
        void main(){ float w = fract((d + abs(e) * 5. - t * 26.) / 26.); float a = ${dashed ? "step(.45, fract(d / 16. - t * 1.6)) * .8" : "max(.3 + .7 * smoothstep(.55, .62, w) * (1. - smoothstep(.8, .87, w)), smoothstep(.72, .8, abs(e)))"};
          if (d < passed) a *= .18; a *= smoothstep(3., 14., far); gl_FragColor = vec4(c * 1.15, a * o * (1. - smoothstep(.8, 1., abs(e)) * .5)); #include <colorspace_fragment>
        }`.replace("#include", "\n#include"),
    }));
    m.renderOrder = ghost ? 3 : 4; m.frustumCulled = false; out.add(m);
  }
  out.userData = { uniforms, length: dist[dist.length - 1] ?? 0 };
  return out;
}
export function drop(o: THREE.Object3D) { o.removeFromParent(); o.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); for (const k of [m.material].flat()) k?.dispose(); }); }

/** Đàn kiến: các đốm sáng chạy dọc những tuyến đang thử. */
export class Ants {
  readonly points: THREE.Points; private at: THREE.BufferAttribute; private lines: Polyline[] = []; private s: Float32Array; private p = new THREE.Vector3();
  constructor(private n = 420) {
    this.at = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.s = Float32Array.from({ length: n }, (_, i) => (i * 0.618) % 1);
    this.points = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", this.at), new THREE.PointsMaterial({ color: "#ffe27a", size: 13, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, map: dot() }));
    this.points.frustumCulled = false; this.points.renderOrder = 5; this.points.visible = false;
  }
  follow(lines: THREE.Vector3[][]) { this.lines = lines.filter((l) => l.length > 1).map((l) => new Polyline(l)); }
  update(dt: number) {
    if (!this.points.visible || !this.lines.length) return;
    for (let i = 0; i < this.n; i++) { const l = this.lines[i % this.lines.length]; this.s[i] = (this.s[i] + (dt * 170) / l.length) % 1; l.pose(this.s[i] * l.length, ((i % 5) - 2) * 0.8, this.p); this.at.setXYZ(i, this.p.x, 3, this.p.z); }
    this.at.needsUpdate = true;
  }
}
function dot() { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!, s = g.createRadialGradient(16, 16, 0, 16, 16, 16); s.addColorStop(0, "#fff"); s.addColorStop(0.4, "rgba(255,255,255,.7)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
