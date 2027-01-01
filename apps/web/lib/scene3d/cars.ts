import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { person } from "./actors";
import { rng } from "./textures";

/** Lối lên xe trong hệ tọa độ của xe: chỗ đứng chờ, chân bậc, rồi chỗ ngồi. `sit`: lên rồi có ngồi không (thùng kín thì đi khuất vào trong). */
export interface Door { out: [number, number]; foot: [number, number, number]; seat: [number, number, number]; sit: boolean }
const DOORS: Record<string, Door> = {
  heavy: { out: [-6.6, 0], foot: [-4.75, 0, 0], seat: [-3.6, 1.1, 0], sit: false }, pickup: { out: [-4.8, 0], foot: [-3.1, 0, 0], seat: [-1.6, 0.9, 0], sit: true },
  motorbike: { out: [-0.7, 2], foot: [-0.62, 0, 0.6], seat: [-0.62, 0.3, 0], sit: true }, boat: { out: [-0.4, 2.6], foot: [-0.4, 0.1, 1.35], seat: [-0.3, 0.4, 0], sit: true },
};
/** Mô hình phương tiện cứu hộ dựng từ khối cơ bản. Mũi xe hướng +X, gốc nằm trên mặt đường. */
export function rescueVehicle(kind: string): THREE.Group {
  const g = new THREE.Group();
  const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
  const red = mat("#c8281e"), white = mat("#f4f4f2"), black = mat("#1c1e20", { roughness: 0.9 }), glass = mat("#24333d", { roughness: 0.15, metalness: 0.4 });
  const beacon = mat("#2d7dff", { emissive: "#2d7dff", emissiveIntensity: 1 });
  const lamp = mat("#fff6dd", { emissive: "#fff0c8", emissiveIntensity: 0.9 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0) => add(Math.min(w, h, d) < 0.2 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 3, Math.min(0.16, Math.min(w, h, d) * 0.28)), m, x, y, z);
  const back = mat("#f2f4f5", { emissive: "#ffffff", emissiveIntensity: 0 }), stop = mat("#7d1210", { emissive: "#ff2a1f", emissiveIntensity: 0.25 }); // đèn lùi và đèn phanh
  const steer: THREE.Group[] = [], hinge = (x: number, y: number, z: number, ...parts: THREE.Mesh[]) => { const h = new THREE.Group(); h.position.set(x, y, z); for (const o of parts) { o.position.sub(h.position); h.add(o); } g.add(h); return h; };
  // Bánh trước nằm trong nhóm riêng để bẻ lái được.
  const front = (r: number, w: number, z: number, x: number) => { for (const s of z ? [1, -1] : [0]) steer.push(hinge(x, r, s * z, add(new THREE.CylinderGeometry(r, r, w, 16).rotateX(Math.PI / 2), black, x, r, s * z), add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.03, 10).rotateX(Math.PI / 2), white, x, r, s * z))); };
  const tail = (x: number, y: number, z: number) => { for (const s of [1, -1]) { box(0.08, 0.16, 0.26, stop, x, y, s * z); box(0.08, 0.14, 0.18, back, x, y, s * (z - 0.26)); } };
  let open: (k: number) => void = () => {};
  const wheels = (r: number, w: number, z: number, ...xs: number[]) => { for (const x of xs) for (const s of z ? [1, -1] : [0]) { add(new THREE.CylinderGeometry(r, r, w, 16).rotateX(Math.PI / 2), black, x, r, s * z); add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.03, 10).rotateX(Math.PI / 2), white, x, r, s * z); } };

  if (kind === "heavy") {
    box(7.6, 0.3, 2.3, black, 0, 0.95); box(5, 2.2, 2.45, red, -1.25, 2.2); box(5.02, 0.35, 2.48, white, -1.25, 1.75);
    box(2, 2, 2.4, red, 2.75, 2.05); box(0.12, 0.85, 2.1, glass, 3.74, 2.5); box(1, 0.7, 2.44, glass, 2.9, 2.5);
    box(0.5, 0.22, 1.6, beacon, 2.7, 3.16); wheels(0.52, 0.36, 1.05, -2.8, -1.6); front(0.52, 0.36, 1.05, 2.6); tail(-3.83, 0.95, 1);
    // Cửa thùng sau hai cánh, bên trong tối, và bậc thang hạ xuống khi có người lên xuống.
    box(0.04, 1.9, 2.1, black, -3.77, 2.15); const l = hinge(-3.8, 2.15, 1.1, box(0.07, 1.95, 1.08, red, -3.82, 2.15, 0.55)), r = hinge(-3.8, 2.15, -1.1, box(0.07, 1.95, 1.08, red, -3.82, 2.15, -0.55)), steps = hinge(-3.8, 0, 0, box(0.5, 0.1, 1.2, mat("#8d979d"), -4.05, 0.72), box(0.5, 0.1, 1.2, mat("#8d979d"), -4.45, 0.38));
    open = (k) => { l.rotation.y = -k * 1.9; r.rotation.y = k * 1.9; steps.visible = k > 0.15; steps.scale.x = Math.max(0.05, k); };
    for (const s of [1, -1]) { box(0.1, 0.22, 0.36, lamp, 3.76, 1.35, s * 0.85); box(1, 0.24, 0.02, white, -1.25, 2.6, s * 1.24); box(0.24, 1, 0.02, white, -1.25, 2.6, s * 1.24); }
  } else if (kind === "pickup") {
    box(5.1, 0.62, 1.85, white, 0, 0.85); box(5.12, 0.16, 1.88, red, 0, 0.8); box(1.95, 0.72, 1.65, glass, 0.35, 1.5); box(1.8, 0.1, 1.6, white, 0.3, 1.9);
    for (const s of [1, -1]) { box(1.75, 0.35, 0.08, white, -1.65, 1.3, s * 0.88); box(0.08, 0.18, 0.34, lamp, 2.56, 0.95, s * 0.68); }
    const gate = hinge(-2.5, 1.1, 0, box(0.08, 0.45, 1.7, white, -2.52, 1.32)); open = (k) => { gate.rotation.z = k * 1.5; }; tail(-2.56, 0.92, 0.72); box(1.3, 0.4, 1.3, red, -1.6, 1.25); box(0.35, 0.16, 1.2, beacon, 0.4, 2.02); wheels(0.4, 0.28, 0.85, -1.6); front(0.4, 0.28, 0.85, 1.6);
  } else if (kind === "motorbike") {
    wheels(0.31, 0.11, 0, -0.65); front(0.31, 0.11, 0, 0.68); box(0.06, 0.1, 0.16, stop, -0.94, 0.92); box(1.1, 0.26, 0.24, red, 0, 0.62); box(0.62, 0.12, 0.28, black, -0.3, 0.8); box(0.12, 0.55, 0.1, black, 0.56, 0.78); box(0.06, 0.06, 0.66, black, 0.48, 1.07);
    box(0.08, 0.14, 0.18, lamp, 0.68, 0.92); box(0.4, 0.36, 0.4, white, -0.72, 1.02);
    box(0.34, 0.62, 0.42, mat("#e8702a"), -0.18, 1.18); add(new THREE.SphereGeometry(0.17, 14, 10), white, -0.1, 1.66); box(0.5, 0.12, 0.5, mat("#e8702a"), 0.2, 1.24);
  } else {
    const hull = new THREE.Shape([[-2.3, -0.85], [1.1, -0.85], [2.5, 0], [1.1, 0.85], [-2.3, 0.85]].map(([x, y]) => new THREE.Vector2(x, y)));
    const orange = mat("#ee6b1f");
    add(new THREE.ExtrudeGeometry(hull, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).rotateX(-Math.PI / 2), orange, 0, -0.1);
    box(3, 0.08, 1.35, mat("#3a3f43"), -0.5, 0.54); box(0.42, 0.75, 0.42, black, -2.35, 0.75); box(0.14, 0.14, 0.14, beacon, 1.5, 0.85);
    for (const [x, z] of [[-1.5, 0.35], [0.2, -0.3]]) { box(0.36, 0.6, 0.44, red, x, 0.9, z); add(new THREE.SphereGeometry(0.17, 14, 10), white, x, 1.4, z); }
  }
  // Người vừa được đón, chỉ hiện khi trên xe có người. Thùng xe hạng nặng kín nên không thấy.
  const seats = kind === "pickup" ? [[-1.1, 1.1, 0.45], [-1.1, 1.1, -0.45], [-2, 1.1, 0.45], [-2, 1.1, -0.45]] : kind === "boat" ? [[-0.7, 0.5, -0.4], [-0.6, 0.5, 0.4], [0.6, 0.5, 0.35], [1.1, 0.5, -0.2]] : kind === "motorbike" ? [[-0.62, 0.62, 0]] : [], R = rng(9);
  g.userData.riders = seats.map(([x, y, z]) => { const o = new THREE.Mesh(person(R, false), new THREE.MeshLambertMaterial({ vertexColors: true })); o.position.set(x, y - 0.55, z); o.visible = false; g.add(o); return o; });
  Object.assign(g.userData, { beacon, back, stop, steer, open, doors: DOORS[kind] ?? DOORS.boat }); open(0);
  return g;
}

/** Xe kéo và rơ moóc chở xuồng khi đi trên cạn. Gốc trùng với gốc của xuồng, xuồng nằm ở độ cao `BED`. */
export const BED = 1.05;
export function towRig(): THREE.Group {
  const g = new THREE.Group(), truck = rescueVehicle("pickup"); truck.position.x = 6.4; g.add(truck);
  const steel = new THREE.MeshStandardMaterial({ color: "#7d878d", metalness: 0.5, roughness: 0.5 }), black = new THREE.MeshStandardMaterial({ color: "#1c1e20", roughness: 0.9 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  add(new THREE.BoxGeometry(4.6, 0.14, 1.5), steel, -0.2, 0.72); add(new THREE.BoxGeometry(2, 0.12, 0.16), steel, 2.9, 0.68);
  for (const z of [0.9, -0.9]) add(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14).rotateX(Math.PI / 2), black, -0.7, 0.36, z);
  return g;
}
