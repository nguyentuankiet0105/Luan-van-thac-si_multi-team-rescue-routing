import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { person } from "./actors";
import type { ScanField } from "./scan";
import { rng } from "./textures";
import type { SceneData } from "./types";

/** Chỗ đứng của một người trong sân trạm. */
export interface Arrival { at: THREE.Vector3; yaw: number; size: number; shirt: string }
/** Trạm nơi các đội xuất phát và đưa người về: lều, cột cờ, bảng tên, cột sáng. Nút đường là `node`. */
export class Station {
  readonly g = new THREE.Group(); readonly at: THREE.Vector3; people = 0;
  private crowd: THREE.Mesh[] = []; private flag: THREE.Mesh; private ring: THREE.Mesh; private cloth = new THREE.MeshLambertMaterial({ vertexColors: true });

  constructor(readonly name: string, readonly node: number, readonly door: THREE.Vector3, private field: ScanField, roads: THREE.Vector3[], trees: SceneData["trees"]) {
    this.at = this.ground(roads, trees);
    const kinds = new Map<string, THREE.Material>(), m = (color: string, side: THREE.Side = THREE.FrontSide) => { const k = color + side; if (!kinds.has(k)) kinds.set(k, new THREE.MeshLambertMaterial({ color, side })); return kinds.get(k)!; }, white = m("#f7f8f6", THREE.DoubleSide), blue = m("#1267b5", THREE.DoubleSide), pole = m("#c9ced2");
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; this.g.add(o); return o; };
    // Hai lều chữ A cạnh nhau, cửa quay ra đường (+X)
    for (const z of [-2.7, 2.7]) {
      const s = new THREE.Shape([[-2.4, 0], [2.4, 0], [2.4, 2.1], [0, 3.5], [-2.4, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)));
      add(new THREE.ExtrudeGeometry(s, { depth: 5.4, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-4.4, 0, 0), white, 0, 0, z);
      add(new THREE.PlaneGeometry(1.7, 2).rotateY(Math.PI / 2), m("#20303a"), 1.03, 1, z);
      for (const k of [1, -1]) { const roof = add(new THREE.BoxGeometry(5.8, 0.09, 2.95), blue, -1.7, 2.84, z + k * 1.27); roof.rotation.x = k * 0.53; }
      for (const [w, h] of [[0.9, 0.28], [0.28, 0.9]]) add(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2), m("#d62f2a"), 1.05, 2.6, z);
    }
    add(new THREE.CylinderGeometry(0.08, 0.1, 11, 8), pole, 2.4, 5.5, 5.4);
    this.flag = add(new THREE.PlaneGeometry(3, 1.9, 8, 1).translate(1.5, 0, 0), m("#ff3b2f", THREE.DoubleSide), 2.4, 9.9, 5.4);
    const c = document.createElement("canvas"); c.width = 512; c.height = 96; const x = c.getContext("2d")!;
    x.fillStyle = "#0b4f8f"; x.fillRect(0, 0, 512, 96); x.fillStyle = "#fff"; x.font = "700 58px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name.toLocaleUpperCase("vi"), 256, 51, 480);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(6.4, 1.2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), 2.2, 4.3, 0); for (const z of [-3, 3]) add(new THREE.CylinderGeometry(0.06, 0.06, 4.9, 6), pole, 2.1, 2.45, z);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(8.6, 9.3, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#5fe3ff", transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })); this.ring.position.y = 0.2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 110, 16, 1, true).translate(0, 55, 0), new THREE.MeshBasicMaterial({ color: "#5fe3ff", transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.ring.layers.set(1); beam.layers.set(1); this.g.add(this.ring, beam); this.g.position.copy(this.at); this.g.rotation.y = Math.atan2(-(door.z - this.at.z), door.x - this.at.x);
  }
  /** Những phần tự cử động, không được gộp. */
  get moving() { return [this.flag, this.ring]; }
  /** Khoảnh đất trống gần nút đường nhất, đủ chỗ cho lều; chật quá thì chọn chỗ thoáng nhất. */
  private ground(roads: THREE.Vector3[], trees: SceneData["trees"]) {
    const wood = trees.map(([x, y]) => [x / 10, -y / 10]).filter(([x, z]) => Math.hypot(x - this.door.x, z - this.door.z) < 90);
    let best = -1e9; const out = this.door.clone();
    for (let r = 8; r <= 75; r += 3) for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2, x = this.door.x + Math.cos(a) * r, z = this.door.z + Math.sin(a) * r; let open = 0, n = 0;
      for (let i = -6; i <= 6; i += 2) for (let j = -6; j <= 6; j += 2) { n++; if (this.field.free(x + i, z + j)) open++; }
      const near = Math.min(...roads.map((p) => Math.hypot(p.x - x, p.z - z))), score = (open / n) * 100 - r * 0.45 - (near < 9 ? 30 : 0) - wood.filter(([a, b]) => Math.hypot(a - x, b - z) < 7).length * 14;
      if (score > best) { best = score; out.set(x, 0.1, z); }
    }
    return out;
  }
  /** Thêm người vừa được đưa về, đứng quanh sân trước lều. */
  welcome(n: number): { crowd: THREE.Mesh | null; spots: Arrival[] } {
    const spots: Arrival[] = [], R = rng(this.people * 7 + 3), bits: THREE.BufferGeometry[] = [], away = this.door.clone().sub(this.at).setY(0).normalize();
    for (let i = this.people, tries = 0; bits.length < n && tries < 600; tries++, i++) {
      const a = i * 2.4, r = 3.2 + Math.sqrt(i) * 0.75, x = this.at.x + away.x * 4.6 + Math.cos(a) * (r - 3), z = this.at.z + away.z * 4.6 + Math.sin(a) * (r - 3), back = (x - this.at.x) * away.x + (z - this.at.z) * away.z;
      if (back < 2.6 || (tries < 400 && this.field.height(x, z) > 0)) continue;
      const one = person(R, false), yaw = R() * 6.3; spots.push({ at: new THREE.Vector3(x, 0.12, z), yaw, size: 1.35, shirt: one.userData.shirt }); bits.push(one.rotateY(yaw).scale(1.35, 1.35, 1.35).translate(x, 0.12, z));
    }
    this.people += n; if (!bits.length) return { crowd: null, spots };
    const o = new THREE.Mesh(mergeGeometries(bits)!, this.cloth); o.castShadow = true; this.crowd.push(o); this.g.parent?.add(o); return { crowd: o, spots };
  }
  reset() { this.crowd.forEach((o) => { o.removeFromParent(); o.geometry.dispose(); }); this.crowd = []; this.people = 0; }
  update(time: number) {
    const p = this.flag.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(time * 5 - p.getX(i) * 1.9) * 0.09 * p.getX(i)); p.needsUpdate = true;
    this.ring.scale.setScalar(1 + 0.05 * Math.sin(time * 2.2));
  }
}
