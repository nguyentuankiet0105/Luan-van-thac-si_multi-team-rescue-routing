import * as THREE from "three";
import type { Polyline } from "./city";

/** Dải màu trên từng đoạn kiệt đã quét: màu cho biết xe lớn nhất vào được. Cả lớp là một lưới duy nhất cho nhẹ máy. */
export class Passages {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly ids: number[]; readonly done = new Set<number>();
  private seen: THREE.BufferAttribute; private span = new Map<number, [number, number]>();
  private samples = new Map<number, { x: number; z: number; hit: boolean }[]>();
  constructor(ids: number[], lines: Polyline[], color: (id: number) => string) {
    this.ids = ids; const pos: number[] = [], tint: number[] = [], idx: number[] = [], c = new THREE.Color();
    for (const id of ids) {
      const { pts, length } = lines[id], from = pos.length / 3; c.set(color(id));
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (-(b.z - a.z) / l) * 1.5, nz = ((b.x - a.x) / l) * 1.5, k = pos.length / 3;
        pos.push(p.x + nx, 0.5, p.z + nz, p.x - nx, 0.5, p.z - nz); tint.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
      });
      this.span.set(id, [from, pos.length / 3]); const n = Math.max(2, Math.ceil(length / 8)), at = new THREE.Vector3();
      this.samples.set(id, Array.from({ length: n }, (_, i) => { lines[id].pose((i / (n - 1)) * length, 0, at); return { x: at.x, z: at.z, hit: false }; }));
    }
    this.seen = new THREE.BufferAttribute(new Float32Array(pos.length / 3), 1).setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("tint", new THREE.Float32BufferAttribute(tint, 3)).setAttribute("seen", this.seen); g.setIndex(idx);
    // Vẽ đè lên nhà che khuất, mờ hơn một chút: kiệt hẹp nhìn từ trên xuống gần như luôn bị nhà che.
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
      vertexShader: "attribute vec3 tint; attribute float seen; varying vec3 c; varying float s; void main(){ c = tint; s = seen; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec3 c; varying float s; void main(){ if (s < .5) discard; gl_FragColor = vec4(c, .72);\n#include <colorspace_fragment>\n}",
    }));
    this.mesh.renderOrder = 2; this.mesh.frustumCulled = false;
  }
  private paint(id: number, v: number) { const [a, b] = this.span.get(id)!; for (let i = a; i < b; i++) this.seen.setX(i, v); this.seen.needsUpdate = true; }
  /** Đánh dấu đã quét xong; trả về false nếu đã quét từ trước. */
  mark(id: number) { if (this.done.has(id) || !this.span.has(id)) return false; this.done.add(id); this.paint(id, 1); return true; }
  /** Tự lái: đoạn nào UAV bay thấp ngay phía trên được phần lớn chiều dài thì coi là đã quét. */
  pass(x: number, z: number, reach: number): number[] {
    const out: number[] = [];
    for (const id of this.ids) if (!this.done.has(id)) {
      const s = this.samples.get(id)!; let near = false; for (const p of s) if (!p.hit && Math.abs(p.x - x) < reach && Math.abs(p.z - z) < reach) near = p.hit = true;
      if (near && s.filter((p) => p.hit).length >= s.length * 0.75) out.push(id);
    }
    return out;
  }
  all() { this.ids.forEach((id) => this.mark(id)); }
  reset() { this.done.clear(); (this.seen.array as Float32Array).fill(0); this.seen.needsUpdate = true; this.samples.forEach((s) => s.forEach((p) => { p.hit = false; })); }
}
