import * as THREE from "three";
import type { FleetPlan } from "../types";
import { Drone } from "./actors";
import type { Polyline } from "./city";
import type { ScanField } from "./scan";

type V2 = THREE.Vector2;
export type Job = "sweep" | "alley" | "idle";
interface Pilot { lanes: [V2, V2][]; alleys: number[]; path: { p: V2; low: boolean; done?: number }[]; code: number; job: Job }
const LANE = 88, LOW = 80, HOP = 160; // mét mỗi giây trên màn hình: bay cao, bay dọc kiệt, chuyển sang việc khác
export const MOST = 6;
const dist = (p: THREE.Vector3, q: V2) => Math.hypot(q.x - p.x, q.y - p.z);

/** Đội UAV. Đường bay lấy từ artifact; máy nào xong sớm thì nhận bớt việc của máy còn nhiều nhất, nên người chơi lái một máy hoặc đổi số máy giữa chừng vẫn quét đủ. */
export class Fleet {
  readonly drones = Array.from({ length: MOST }, () => new Drone());
  size = 4; lead = 0;
  /** Chế độ quét ưu tiên (scout.ts): trả về điểm nên bay tới, hoặc null thì theo luống như thường. */
  guide?: (at: THREE.Vector3, taken: { x: number; z: number }[]) => { x: number; z: number } | null;
  private pilots: Pilot[] = [];
  constructor(private field: ScanField, private lines: Polyline[], private plan: FleetPlan | undefined, private vec: (p: [number, number]) => THREE.Vector3, private surveyed: (id: number) => boolean, private home: THREE.Vector3) { this.reset(); }

  get main() { return this.drones[this.lead]; }
  get active() { return this.drones.slice(0, this.size); }
  job(i: number): Job { return this.pilots[i].job; }

  reset() {
    this.lead = 0; const flat = (p: [number, number]) => { const v = this.vec(p); return new THREE.Vector2(v.x, v.z); }, uavs = this.plan?.fleets[Math.min(this.size, this.plan.fleets.length) - 1]?.uavs;
    this.pilots = this.drones.map((_, i) => ({ lanes: uavs?.[i]?.sweep.map(([a, b]) => [flat(a), flat(b)] as [V2, V2]) ?? [], alleys: [...(uavs?.[i]?.alleys ?? [])], path: [], code: 0, job: "idle" }));
    if (!uavs) this.rows().forEach((r, k) => this.pilots[k % this.size].lanes.push(r)); // địa bàn chưa có phương án bay: chia luống đều
    this.drones.forEach((d, i) => { this.park(d, i); }); this.show();
  }
  private park(d: Drone, i: number) { const a = (i / MOST) * Math.PI * 2; d.g.position.set(this.home.x + Math.cos(a) * 14, 60, this.home.z + Math.sin(a) * 14); d.alt = 60; d.heading = Math.PI / 2; d.vx = d.vz = 0; }
  private rows() {
    const f = this.field, n = Math.ceil(f.d / 180), out: [V2, V2][] = [];
    for (let k = 0; k < n; k++) { const z = f.z0 + ((k + 0.5) * f.d) / n, a = new THREE.Vector2(f.x0 + 40, z), b = new THREE.Vector2(f.x0 + f.w - 40, z); out.push(k % 2 ? [b, a] : [a, b]); } return out;
  }
  show(on = true) { this.drones.forEach((d, i) => { d.g.visible = on && i < this.size; }); }
  /** Đổi số UAV khi đang bay: máy mới cất cánh từ trạm rồi nhận bớt việc, máy rút đi trả việc lại. */
  resize(n: number, flying: boolean) {
    n = THREE.MathUtils.clamp(n, 1, MOST); if (n === this.size) return;
    if (!flying) { this.size = n; this.reset(); return; }
    for (let i = this.size; i < n; i++) this.park(this.drones[i], i);
    for (let i = n; i < this.size; i++) { this.release(i); this.pilots[0].lanes.push(...this.pilots[i].lanes.splice(0)); this.pilots[0].alleys.push(...this.pilots[i].alleys.splice(0)); }
    this.size = n; if (this.lead >= n) this.lead = 0; this.show();
  }
  /** Bỏ dở việc đang làm và trả nó về hàng chờ. */
  release(i: number) { const q = this.pilots[i]; if (q.code) q.alleys.unshift(q.code); else if (q.job === "sweep" && q.path.length > 0) q.lanes.unshift([q.path[0].p, q.path[q.path.length - 1].p]); q.path = []; q.code = 0; q.job = "idle"; }

  /** Máy có nhiều việc nhất nhường nửa cuối hàng chờ. */
  private steal(i: number, key: "lanes" | "alleys") {
    let from = -1, most = 0; for (let k = 0; k < this.size; k++) if (k !== i && this.pilots[k][key].length > most) { most = this.pilots[k][key].length; from = k; }
    if (from >= 0) (this.pilots[i][key] as unknown[]).push(...this.pilots[from][key].splice(Math.floor(most / 2)));
  }
  private next(i: number) {
    const q = this.pilots[i], at = this.drones[i].g.position; q.code = 0; q.job = "idle";
    const aim = this.guide?.(at, this.pilots.flatMap((o, k) => (k < this.size && k !== i && o.job === "sweep" && o.path.length ? [{ x: o.path[o.path.length - 1].p.x, z: o.path[o.path.length - 1].p.y }] : [])));
    if (aim) { q.path = [{ p: new THREE.Vector2(aim.x, aim.z), low: false }]; q.job = "sweep"; return; }
    const lane = () => { while (q.lanes.length) { const r = q.lanes.shift()!; if (!this.covered(r[0], r[1])) return r; } };
    let row = lane(); if (!row) { this.steal(i, "lanes"); row = lane(); }
    if (row) { if (dist(at, row[1]) < dist(at, row[0])) row = [row[1], row[0]]; q.path = row.map((p) => ({ p, low: false })); q.job = "sweep"; return; }
    const gap = this.field.done < 0.965 && !this.pilots.some((o, k) => k < this.size && k !== i && o.job === "sweep") ? this.gap(at) : undefined;
    if (gap) { q.path = [{ p: gap, low: false }]; q.job = "sweep"; return; }
    const alley = () => { while (q.alleys.length) { const c = q.alleys.shift()!; if (!this.surveyed(Math.abs(c) - 1)) return c; } return 0; };
    let c = alley(); if (!c) { this.steal(i, "alleys"); c = alley(); }
    if (!c) return;
    const id = Math.abs(c) - 1, pts = this.lines[id].pts.map((p) => new THREE.Vector2(p.x, p.z)); if (dist(at, pts[pts.length - 1]) < dist(at, pts[0])) pts.reverse();
    q.path = pts.map((p, k) => ({ p, low: k > 0, done: k === pts.length - 1 ? id : undefined })); q.code = c; q.job = "alley";
  }
  /** Bay tiếp phần việc được giao; trả về các đoạn kiệt vừa quét xong. */
  scan(i: number, dt: number, speed: number): number[] {
    const q = this.pilots[i], d = this.drones[i], p = d.g.position, x = p.x, z = p.z, out: number[] = []; if (!dt) return out;
    let left = dt * speed; // giây còn lại trong khung hình này
    for (let guard = 0; left > 1e-6 && guard < 40; guard++) {
      if (!q.path.length) { this.next(i); if (!q.path.length) break; }
      const to = q.path[0], v = q.job === "sweep" ? LANE : to.low ? LOW : HOP, l = dist(p, to.p), t = l / v;
      if (t > left) { p.x += ((to.p.x - p.x) / l) * v * left; p.z += ((to.p.y - p.z) / l) * v * left; left = 0; }
      else { p.x = to.p.x; p.z = to.p.y; left -= t; q.path.shift(); if (to.done != null) { out.push(to.done); q.code = 0; } }
    }
    const e = 1 - Math.exp(-dt * 5), vx = (p.x - x) / dt, vz = (p.z - z) / dt; d.vx += (vx - d.vx) * e; d.vz += (vz - d.vz) * e;
    if (Math.hypot(vx, vz) > 5) { const want = Math.atan2(-vz, vx); d.heading += Math.atan2(Math.sin(want - d.heading), Math.cos(want - d.heading)) * (1 - Math.exp(-dt * 2.6 * Math.max(1, speed * 0.7))); }
    d.alt += ((q.job === "alley" ? 46 + i * 4 : 128 + i * 5) - d.alt) * (1 - Math.exp(-dt * 1.6 * speed));
    return out;
  }
  private covered(a: V2, b: V2) { for (let k = 0; k <= 12; k++) if (this.field.at(a.x + ((b.x - a.x) * k) / 12, a.y + ((b.y - a.y) * k) / 12) < 0.05) return false; return true; }
  /** Ô chưa quét gần nhất. */
  gap(p: THREE.Vector3) {
    let best = 1e12, out: V2 | undefined; const f = this.field;
    for (let x = f.x0 + 12; x < f.x0 + f.w; x += 24) for (let z = f.z0 + 12; z < f.z0 + f.d; z += 24) if (f.at(x, z) === 0) { const d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < best) { best = d; out = new THREE.Vector2(x, z); } }
    return out;
  }
}
