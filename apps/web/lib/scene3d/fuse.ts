import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Gộp các khối con cùng vật liệu thành một, để mỗi chiếc xe hay UAV chỉ tốn vài lượt vẽ. `keep`: những khối còn phải cử động riêng. */
export function fuse(g: THREE.Object3D, keep: THREE.Object3D[] = []) {
  const same = new Map<string, THREE.Mesh[]>();
  for (const o of g.children) { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || keep.includes(m) || Array.isArray(m.material) || m.children.length || !m.visible) continue; const k = `${m.material.uuid}${m.castShadow}${m.receiveShadow}${m.renderOrder}`; same.set(k, [...(same.get(k) ?? []), m]); }
  for (const list of same.values()) {
    if (list.length < 2) continue;
    const parts = list.map((m) => { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv", "color"].includes(a)) q.deleteAttribute(a); q.clearGroups(); return q; });
    const all = mergeGeometries(parts); parts.forEach((q) => q.dispose()); if (!all) continue; // thuộc tính không khớp thì giữ nguyên từng khối
    const m = new THREE.Mesh(all, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; list.forEach((x) => { x.removeFromParent(); x.geometry.dispose(); }); g.add(m);
  }
}
