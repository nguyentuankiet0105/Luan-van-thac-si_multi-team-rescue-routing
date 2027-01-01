import * as THREE from "three";
import { hubsOf } from "../hubs";
import type { Epoch, Run } from "../types";

const GREEN = "#1fc27a";
/** Bảng hiệu có chữ cái của điểm tập kết. */
function board(name: string): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = "#0b7a4a"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(8, 8, 112, 112); g.fillStyle = "#fff"; g.font = "800 84px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 64, 70);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.12), new THREE.MeshStandardMaterial({ map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.35, roughness: 0.6 }));
}
export interface Post { node: number; name: string; water: boolean; at: THREE.Vector3; groups: number[]; g: THREE.Group }

/** Các điểm tập kết của mốc hiện tại: vòng xanh trên mặt đường và cột có bảng chữ cái. */
export class Hubs {
  readonly group = new THREE.Group(); posts: Post[] = [];
  set(run: Run, epoch: Epoch, vec: (node: number) => THREE.Vector3) {
    this.clear();
    this.posts = hubsOf(run, epoch).map((h) => {
      const g = new THREE.Group(), at = vec(h.node), sign = board(h.name); sign.position.set(0, 5.4, 0); sign.castShadow = true;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 8).translate(0, 2.2, 0), new THREE.MeshStandardMaterial({ color: "#dfe6e9", metalness: 0.5, roughness: 0.4 }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(5.4, 6.1, 56).rotateX(-Math.PI / 2).translate(0, 0.32, 0), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
      ring.layers.set(1); // không soi xuống nước, như vòng của các đội
      g.add(pole, sign, ring); g.position.copy(at); this.group.add(g); return { node: h.node, name: h.name, water: !!h.water, at, groups: h.groups, g };
    });
  }
  clear() {
    for (const p of this.posts) { this.group.remove(p.g); p.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as THREE.MeshStandardMaterial; k.map?.dispose(); k.dispose(); }); }
    this.posts = [];
  }
  /** Bảng hiệu luôn quay về phía người xem để đọc được chữ. */
  update(cam: THREE.Vector3) { for (const p of this.posts) p.g.children[1].rotation.y = Math.atan2(cam.x - p.at.x, cam.z - p.at.z); }
}
