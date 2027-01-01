import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Door } from "./cars";
import type { ScanField } from "./scan";

/** Một người ở chỗ chờ hoặc ở sân trạm. */
export interface Stand { at: THREE.Vector3; yaw: number; size: number; shirt: string }
/** Một nhóm đang lên hoặc xuống xe. `q` chạy từ 0 tới 1; `stands[i]` là chỗ đứng của người thứ i. */
export interface Group { car: THREE.Object3D; door: Door; q: number; down: boolean; stands: Stand[] }

const MOST = 72, LAP = 4; // LAP: lúc nào cũng có chừng này người đang bước
/** Phần đường riêng của người thứ i trong n người: dưới 0 là chưa bước, trên 1 là đã xong. */
export const share = (q: number, i: number, n: number) => (q * (Math.min(LAP, n) + n - 1) - i) / Math.min(LAP, n);
/** Bao nhiêu người đã rời chỗ, và bao nhiêu người đã tới nơi. */
export function tally(q: number, n: number): { gone: number; done: number } { let gone = 0, done = 0; for (let i = 0; i < n; i++) { const u = share(q, i, n); if (u > 0) gone++; if (u >= 1) done++; } return { gone, done }; }

/** Người có tay chân cử động, mặt hướng +X. Thuộc tính `limb`: 0 thân, ±1 chân, ±2 tay; `cloth`: 1 là vải áo. */
function figure(): THREE.BufferGeometry {
  const part = (g: THREE.BufferGeometry, color: string, limb = 0, cloth = 0) => { const c = new THREE.Color(color), n = g.attributes.position.count, fill = (size: number, f: (i: number) => number) => new THREE.BufferAttribute(Float32Array.from({ length: n * size }, (_, i) => f(i)), size); return g.setAttribute("color", fill(3, (i) => [c.r, c.g, c.b][i % 3])).setAttribute("limb", fill(1, () => limb)).setAttribute("cloth", fill(1, () => cloth)); };
  const bits = [part(new THREE.CapsuleGeometry(0.17, 0.44, 4, 8).translate(0, 1.13, 0), "#ffffff", 0, 1), part(new THREE.SphereGeometry(0.15, 12, 10).translate(0, 1.68, 0), "#d9a27a"), part(new THREE.SphereGeometry(0.16, 10, 6, 0, 6.3, 0, 1.5).translate(-0.01, 1.71, 0), "#241c18")];
  for (const s of [1, -1]) bits.push(
    part(new THREE.CapsuleGeometry(0.078, 0.62, 3, 6).translate(0, 0.42, s * 0.1), "#2c3440", s), part(new THREE.BoxGeometry(0.26, 0.09, 0.12).translate(0.05, 0.045, s * 0.1), "#15181b", s),
    part(new THREE.CapsuleGeometry(0.062, 0.16, 3, 6).translate(0, 1.27, s * 0.235), "#ffffff", s * 2, 1), part(new THREE.CapsuleGeometry(0.05, 0.3, 3, 6).translate(0, 0.98, s * 0.235), "#d9a27a", s * 2));
  return mergeGeometries(bits.map((g) => g.toNonIndexed()))!;
}

/** Hoạt ảnh người đi tới xe, bước lên bậc, ngồi vào chỗ, và ngược lại. Mọi người vẽ chung một lượt; tư thế tính thẳng từ `q` nên tua tới lui vẫn đúng. */
export class Boarding {
  readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh; private gait: THREE.InstancedBufferAttribute; private shirt: THREE.InstancedBufferAttribute;
  private ladders: THREE.InstancedMesh; private dummy = new THREE.Object3D(); private color = new THREE.Color(); private n = 0; private rungs = 0;
  private field: ScanField;
  constructor(field: ScanField) {
    this.field = field; const g = figure(), m = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.gait = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); this.shirt = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); g.setAttribute("gait", this.gait).setAttribute("shirt", this.shirt);
    // gait: x góc vung chân, y góc gập hông khi ngồi, z góc giơ tay (leo thang, vịn cửa).
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float limb; attribute float cloth; attribute vec3 gait; attribute vec3 shirt;")
        .replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb = mix(vColor.rgb, shirt, cloth);")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          { float leg = step(.5, abs(limb)) * step(abs(limb), 1.5), arm = step(1.5, abs(limb)), way = sign(limb), a = leg * (way * gait.x + gait.y) + arm * (gait.z * (1. + .25 * way * sign(gait.x)) - way * gait.x * .8 + gait.y * .5), c = cos(a), q = sin(a); vec2 hip = vec2(0., leg > .5 ? .8 : 1.38), r = transformed.xy - hip;
            if (leg + arm > .5) transformed.xy = hip + vec2(r.x * c - r.y * q, r.x * q + r.y * c); }`);
    };
    this.mesh = new THREE.InstancedMesh(g, m, MOST); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0;
    // Thang cứu hộ bắc từ mép mái xuống: hai thanh dọc và các bậc, dài 1 đơn vị theo trục Y.
    const bars = [-0.3, 0.3].map((z) => new THREE.BoxGeometry(0.08, 1, 0.08).translate(0, 0.5, z)); for (let i = 0; i < 20; i++) bars.push(new THREE.BoxGeometry(0.06, 0.006, 0.6).translate(0, (i + 0.5) / 20, 0));
    this.ladders = new THREE.InstancedMesh(mergeGeometries(bars)!, new THREE.MeshLambertMaterial({ color: "#e9b92c" }), 8); this.ladders.frustumCulled = false; this.ladders.castShadow = true; this.ladders.count = 0;
    this.group.add(this.mesh, this.ladders);
  }
  update(groups: Group[], time: number) {
    this.n = this.rungs = 0; for (const g of groups) this.stage(g, time);
    this.mesh.count = this.n; this.ladders.count = this.rungs; this.mesh.visible = this.n > 0; this.ladders.visible = this.rungs > 0;
    if (this.n) { this.mesh.instanceMatrix.needsUpdate = this.gait.needsUpdate = this.shirt.needsUpdate = true; } if (this.rungs) this.ladders.instanceMatrix.needsUpdate = true;
  }
  private stage(g: Group, time: number) {
    const { door, car, stands } = g, n = stands.length; if (!n) return; car.updateMatrixWorld();
    const world = (x: number, y: number, z: number) => car.localToWorld(new THREE.Vector3(x, y, z)), flip = door.out[1] && car.worldToLocal(stands[0].at.clone()).z < 0 ? -1 : 1; // lên từ phía có người
    const out = world(door.out[0], 0, door.out[1] * flip), foot = world(door.foot[0], door.foot[1], door.foot[2] * flip), seat = world(...door.seat), base = car.position.y; out.y = door.out[1] && door.foot[1] ? base : 0.1;
    const roof = stands[0].at.y > 1 ? stands[0].at.y : 0; let eave: THREE.Vector3 | null = null;
    if (roof) { // người trên mái: ra mép mái gần xe nhất rồi xuống bằng thang
      const a = stands[0].at; eave = a.clone(); for (let k = 0; k <= 40; k++) { const x = THREE.MathUtils.lerp(a.x, foot.x, k / 40), z = THREE.MathUtils.lerp(a.z, foot.z, k / 40); if (this.field.height(x, z) < roof - 0.6) break; eave.set(x, roof, z); }
      const low = out.clone().lerp(foot, 0.5); out.copy(low); const d = eave.clone().add(new THREE.Vector3(0, 0.9, 0)).sub(low), o = this.dummy; o.position.copy(low); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); if (this.rungs < 8) this.ladders.setMatrixAt(this.rungs++, o.matrix);
    }
    // Đứng phía trước xe mà cửa ở sau thì đi vòng bên hông, không xuyên qua xe.
    const around = (s: THREE.Vector3) => { const l = car.worldToLocal(s.clone()); return !door.out[1] && l.x > door.out[0] + 1 ? [world(door.out[0] + 0.8, 0, (l.z < 0 ? -1 : 1) * 2.6)] : []; };
    stands.forEach((s, i) => {
      const u = share(g.q, i, n); if (this.n >= MOST || (g.down ? u <= 0 : u <= 0 || u >= 1)) return;
      const way = eave ? [s.at, eave, out, foot, seat] : [s.at, ...around(s.at), out, foot, seat], kinds = eave ? ["walk", "ladder", "walk", "step"] : [...Array(way.length - 2).fill("walk"), "step"];
      const costs = kinds.map((k, j) => Math.max(0.3, way[j].distanceTo(way[j + 1])) * (k === "ladder" ? 1.8 : k === "step" ? 2.2 : 1)); costs[costs.length - 1] = Math.max(costs[costs.length - 1], 0.55 * costs.slice(0, -1).reduce((a, b) => a + b, 0)); // lên bậc luôn chiếm hơn một phần ba thời gian để nhìn rõ, dù chỗ chờ ở xa
      const total = costs.reduce((a, b) => a + b, 0);
      let left = (g.down ? 1 - Math.min(1, u) : u) * total, j = 0; while (j < costs.length - 1 && left > costs[j]) left -= costs[j++];
      const f = Math.min(1, left / costs[j]), a = way[j], b = way[j + 1], kind = kinds[j], p = new THREE.Vector3().lerpVectors(a, b, f), gone = total * (g.down ? 1 - Math.min(1, u) : u), still = g.down && u >= 1;
      let yaw = Math.atan2(-(b.z - a.z), b.x - a.x), swing = still ? 0 : Math.sin(gone * 3.1 + i) * 0.55, bend = 0, reach = 0.05;
      if (g.down && kind !== "ladder") yaw += Math.PI;
      if (kind === "ladder") { yaw = Math.atan2(-(a.z - b.z), a.x - b.x); swing = Math.sin(gone * 4.5) * 0.4; reach = 2.3; bend = 0.35; }
      if (kind === "step") { // từng bậc một: người nhấc lên theo nhịp chân rồi mới tới trước
        const k = Math.min(1, f / 0.8), two = (Math.floor(k * 2) + THREE.MathUtils.smoothstep((k * 2) % 1, 0.2, 0.9)) / 2; p.y = THREE.MathUtils.lerp(a.y, b.y, k >= 1 ? 1 : two); swing = k >= 1 ? 0 : Math.sin(k * Math.PI * 2) * 0.85; reach = 1.2 * (1 - k * 0.6); bend = (door.sit ? 1.35 * THREE.MathUtils.smoothstep(f, 0.8, 1) : 0);
      }
      if (still) yaw = s.yaw; const size = THREE.MathUtils.lerp(s.size, 1.3, still ? 0 : Math.min(1, gone / total)), o = this.dummy;
      p.y += still ? 0 : kind === "walk" ? Math.abs(Math.sin(gone * 3.1 + i)) * 0.05 : 0; o.position.copy(p); o.rotation.set(0, yaw, 0); o.scale.setScalar(size); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix);
      this.gait.setXYZ(this.n, swing, bend, reach + (still ? 0.02 * Math.sin(time * 2 + i) : 0)); this.color.set(s.shirt); this.shirt.setXYZ(this.n, this.color.r, this.color.g, this.color.b); this.n++;
    });
  }
}
