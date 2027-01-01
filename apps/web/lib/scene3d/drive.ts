import type { Epoch, Graph, Run } from "../types";
import type { Track } from "../sim";

/** Cách các xe lăn bánh giữa hai mốc thời gian mà thuật toán đã tính: tốc độ từng đoạn, vào cua, lùi, chỗ quay đầu, lúc người lên xuống.
    Giờ tới và giờ rời mọi điểm dừng giữ đúng lịch của thuật toán. Không phụ thuộc three.js để kiểm thử được. */
type P = [x: number, z: number];
export type Mode = "road" | "back" | "turn";

/** Khổ xe như trong cảnh (đã phóng 1,25 lần), mét. `reach`: bán kính quay; `arcs`: số nhịp tiến lùi được phép khi quay tại chỗ;
    `arm`: nhánh đường phải rộng từng này mới lùi vào được; tốc độ km/h; `accel`, `brake`, `grip` m/s². `hand`: chỗ nào cũng xoay được (dắt xe máy, xoay xuồng). */
export interface Body { len: number; wide: number; base: number; reach: number; arcs: number[]; arm: number; back: number; crawl: number; accel: number; brake: number; grip: number; top: number; hand?: boolean; truck?: number }
export const BODY: Record<string, Body> = {
  heavy: { len: 9.5, wide: 3.1, base: 5.4, reach: 9, arcs: [1, 3, 5], arm: 3.5, back: 7, crawl: 6, accel: 0.9, brake: 1.5, grip: 1.3, top: 50 },
  pickup: { len: 6.4, wide: 2.3, base: 3.6, reach: 5.6, arcs: [1, 3, 5], arm: 2.4, back: 9, crawl: 7, accel: 1.7, brake: 2.4, grip: 2, top: 60 },
  motorbike: { len: 2.3, wide: 0.9, base: 1.6, reach: 1.8, arcs: [1, 3], arm: 0.8, back: 3, crawl: 5, accel: 2, brake: 2.8, grip: 2.4, top: 45, hand: true },
  boat: { len: 6, wide: 2.2, base: 3, reach: 3, arcs: [1, 3], arm: 1.2, back: 4, crawl: 5, accel: 0.7, brake: 0.9, grip: 1.2, top: 15, hand: true },
  // Xe bán tải kéo rơ moóc chở xuồng: gốc tính ở rơ moóc, đầu kéo đi trước `truck` mét.
  rig: { len: 7, wide: 2.4, base: 4, reach: 9, arcs: [1], arm: 3.5, back: 4, crawl: 5, accel: 1, brake: 1.6, grip: 1.3, top: 60, truck: 8 },
};

/** Hệ số tốc độ của từng luật, chép từ research_core/expert/rules.yaml (có kiểm thử đối chiếu). */
export const SLOW: Record<string, number> = { R06: 0.35, R07: 0.7, R11: 0.5, R13: 0.6, R15: 0.5, R18: 0.8, R20: 0.5, R22: 0.4, R24: 0.6, R26: 0.6, R28: 0.5 };
const LOW = "Sát dây hoặc mái phía trên, phải dò đường";
export interface Pace { kmh: number; why: string[]; shut: boolean }
/** Tốc độ trung bình mà thuật toán dùng cho một loại xe trên một đoạn đường, và lý do phải đi chậm. */
export function paceOf(run: Run, graph: Graph, epoch: Epoch, id: number, vehicle: string): Pace {
  const e = graph.edges[id], info = epoch.edges[id], fixed = run.access?.[id]?.[vehicle], top = (BODY[vehicle] ?? BODY.pickup).top, why: string[] = []; let k = 1;
  if (info) for (const r of info.why?.[vehicle] ?? []) { const f = SLOW[r.id]; if (f) { k *= f; why.push(r.name); } }
  else if (fixed?.why.includes(LOW)) { k = SLOW.R28; why.push(LOW); }
  return { kmh: (vehicle === "boat" ? top : Math.min(top, e.speed)) * Math.max(0.08, k), why, shut: (info ? info.s?.[vehicle] : fixed?.s) === "BLOCKED" };
}

export interface Road { u: number; v: number; pts: P[]; width: number }
/** `ground`: 0 lòng đường, 1 lề hoặc đất trống, 2 nhà hoặc hồ. */
export interface World { roads: Road[]; ground(x: number, z: number): 0 | 1 | 2 }
interface Step { e: number; dir: 1 | -1; from: number }
interface Raw { x: number; z: number; e: number; d: number; side: number }
interface Sample { x: number; z: number; yaw: number; gear: 1 | -1; e: number; d: number; mode: Mode; s: number; v: number; t: number; rate: number; tx: number; tz: number; tyaw: number }
/** Lúc người lên (`n` > 0) hoặc xuống (`n` < 0) ở lần dừng thứ `stop`, phút trong mốc. */
export interface Board { t0: number; t1: number; n: number; stop: number }
export interface Turn { t0: number; t1: number; x: number; z: number; kind: "arcs" | "side" }
export interface Now { x: number; z: number; yaw: number; kmh: number; gear: 1 | -1; mode: Mode; edge: number; d: number; rate: number; /** độ cong của đường lăn bánh, 1/m */ bend: number; moving: boolean; braking: boolean; tx: number; tz: number; tyaw: number }

const TAU = Math.PI * 2;
export const norm = (a: number) => a - TAU * Math.round(a / TAU);
const yawOf = (a: P, b: P) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const gapOf = (a: number, b: number) => Math.abs(norm(a - b));
/** Người lên xuống mất bao lâu ngoài đời, giây. */
export const boardSecs = (n: number) => 14 + 5.5 * Math.abs(n);

export class Motion {
  readonly boards: Board[] = []; readonly turns: Turn[] = [];
  /** Phút cuối còn việc để xem, có thể muộn hơn lịch một chút vì người cuối cùng còn xuống xe. */
  end = 0;
  /** Số phút thao tác thật (lùi, quay đầu, lên xuống) mà lịch của thuật toán không có chỗ cho. */
  short = 0;
  /** Số mét phải lùi vì không có chỗ quay. */
  backed = 0;
  readonly list: Sample[] = [];
  private s = 0;
  at(t: number): Now {
    const l = this.list; let lo = 0, hi = l.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (l[m].t <= t) lo = m + 1; else hi = m; }
    const b = l[lo], a = l[Math.max(0, lo - 1)], f = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1, near = f < 0.5 ? a : b, moving = lo > 0 && t < b.t && b.s > a.s, turn = (p: number, q: number) => p + norm(q - p) * f;
    return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), yaw: turn(a.yaw, b.yaw), kmh: moving ? mix(a.v, b.v, f) * 3.6 : 0, gear: t < b.t ? b.gear : 1, mode: t < b.t && lo ? b.mode : "road", bend: moving && b.s - a.s > 0.1 ? norm(b.yaw - a.yaw) / (b.s - a.s) : 0, edge: near.e, d: mix(a.d, b.d, f), rate: b.rate, moving, braking: !moving || b.v < a.v - 0.02, tx: mix(a.tx, b.tx, f), tz: mix(a.tz, b.tz, f), tyaw: turn(a.tyaw, b.tyaw) };
  }
  /** Vị trí lệch `off` mét so với chỗ đang đứng, dọc theo đường đã đi. */
  beside(t: number, off: number): { x: number; z: number } {
    const l = this.list; let i = 0, hi = l.length - 1; while (i < hi) { const m = (i + hi) >> 1; if (l[m].t <= t) i = m + 1; else hi = m; }
    const want = l[i].s + off; while (i > 0 && l[i].s > want) i--; while (i < l.length - 1 && l[i].s < want) i++; return l[i];
  }
  board(t: number) { return this.boards.find((b) => t >= b.t0 && t < b.t1); }
  add(x: number, z: number, yaw: number, o: Partial<Sample>) { const p = this.list.at(-1), ds = p ? Math.hypot(x - p.x, z - p.z) : 0; this.s += ds; this.list.push({ x, z, yaw, gear: 1, e: p?.e ?? 0, d: p?.d ?? 0, mode: "road", s: this.s, v: 0, t: 0, rate: 1, tx: x, tz: z, tyaw: yaw, ...o }); }
}

export class Planner {
  private arms: { e: number; dir: 1 | -1 }[][] = []; private lens: number[]; private w: World;
  constructor(w: World) {
    this.w = w;
    this.lens = w.roads.map((r) => r.pts.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0), 0));
    w.roads.forEach((r, e) => { (this.arms[r.u] ??= []).push({ e, dir: 1 }); (this.arms[r.v] ??= []).push({ e, dir: -1 }); });
  }
  /** Xe chạy bên phải, hẹp thì đi giữa. */
  private lane(e: number, b: Body) { const w = this.w.roads[e].width; return Math.max(0, Math.min(w / 4, w / 2 - b.wide / 2 - 0.3)); }
  /** Các điểm cách nhau 1 m dọc một đoạn đường, tới hết đoạn hoặc hết `most` mét. */
  private walk({ e, dir, from }: Step, b: Body, d0: number, most = 1e9): Raw[] {
    const r = this.w.roads[e], pts = dir > 0 ? r.pts : [...r.pts].reverse(), out: Raw[] = [], len = this.lens[e], side = this.lane(e, b), a = from * len, stop = Math.min(len, a + most); let base = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0); if (!l) continue;
      const n = Math.max(1, Math.round(l)); for (let k = i === 1 || !out.length ? 0 : 1; k <= n; k++) { const s = base + (l * k) / n; if (s >= a - 1e-6 && s <= stop + 1e-6) out.push({ x: mix(x0, x1, k / n), z: mix(z0, z1, k / n), e, d: d0 + s - a, side }); }
      base += l;
    }
    return out;
  }
  private heading(l: Raw[], end = false) { const n = l.length, i = end ? Math.max(0, n - 7) : 0, j = end ? n - 1 : Math.min(n - 1, 6); return yawOf([l[i].x, l[i].z], [l[j].x, l[j].z]); }
  private fits(x: number, z: number, yaw: number, b: Body, water: boolean) {
    const c = Math.cos(yaw), s = -Math.sin(yaw), g = this.w.ground;
    for (const a of [-0.5, 0, 0.5]) for (const q of [-0.5, 0.5]) if (g(x + c * a * b.len - s * q * b.wide, z + s * a * b.len + c * q * b.wide) === 2) return false;
    // Bánh xe được lấn lề một chút, như tài xế vẫn làm, nhưng không ra xa mặt đường.
    if (!water) for (const a of [-0.33, 0.33]) { const px = x + c * a * b.len, pz = z + s * a * b.len; if (g(px, pz) === 1 && ![[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([i, j]) => g(px + i, pz + j) === 0)) return false; }
    return true;
  }
  /** Quay tại chỗ bằng `n` nhịp tiến lùi. Trả về null nếu thân xe chạm nhà hoặc ra khỏi đường. */
  private arcs(x: number, z: number, face: number, to: number, b: Body, most: number, water: boolean) {
    for (const n of b.arcs) if (n <= most) for (const left of [true, false]) {
      let sweep = norm(to - face); if (left && sweep < 0) sweep += TAU; if (!left && sweep > 0) sweep -= TAU; if (Math.abs(sweep) > 4.4) continue;
      const out: { x: number; z: number; yaw: number; gear: 1 | -1 }[][] = []; let px = x, pz = z, yaw = face, ok = true; const force = b.hand && n === b.arcs.at(-1); // dắt xe xoay từng chút, không cần đủ chỗ cho cả vòng
      for (let i = 0; i < n && ok; i++) {
        const gear = i % 2 ? -1 : 1, part: (typeof out)[number] = [{ x: px, z: pz, yaw, gear }], turn = sweep / n, m = Math.max(3, Math.ceil(Math.abs(turn) * b.reach / 0.5)), ds = (Math.abs(turn) * b.reach) / m;
        for (let k = 0; k < m; k++) { yaw += turn / m / 2; px += Math.cos(yaw) * ds * gear; pz -= Math.sin(yaw) * ds * gear; yaw += turn / m / 2; part.push({ x: px, z: pz, yaw, gear }); if (!force && !this.fits(px, pz, yaw, b, water)) { ok = false; break; } }
        out.push(part);
      }
      if (ok) return out;
    }
    return null;
  }
  /** Nhánh đường đủ rộng để lùi hoặc tiến vào khi quay đầu ở nút `n`. */
  private sides(n: number, skip: number[], b: Body, shut: (e: number) => boolean) {
    const deep = this.deep(b); return (this.arms[n] ?? []).filter(({ e }) => !skip.includes(e) && !shut(e) && this.w.roads[e].width >= b.arm && this.lens[e] > deep + 1).map((a) => { const pts = this.walk({ ...a, from: 0 }, b, 0, deep); return { ...a, pts, yaw: this.heading(pts) }; });
  }
  private deep(b: Body) { return b.reach * 0.8 + b.base; }

  /** Lập chuyển động của một đội trong một mốc. `cut`: phút mà mốc này kết thúc, `was`: chỗ và hướng xe đang đứng, `slot`: lúc đầu đỗ lùi lại mấy mét để không chồng lên xe khác; `back`: tới lần dừng nào thì phải dừng sớm mấy mét vì chỗ đó đang có xe. */
  plan(track: Track, start: P, vehicle: string, pace: (e: number, vehicle: string) => Pace, cut = 1e9, was?: { x: number; z: number; yaw: number }, slot = 0, back: (stop: number) => number = () => 0): Motion {
    const m = new Motion(), { segs, stops } = track;
    const first = segs.findIndex((s) => s.p?.length), body = (tow?: boolean) => BODY[tow ? "rig" : vehicle] ?? BODY.pickup, ahead = (yaw: number, tow?: boolean) => ({ tyaw: yaw });
    let d = 0, extra = 0, held = -1; // giây người lên xuống phải lấn sang chặng sau
    const hold = (t: number) => { const p = m.list.at(-1); if (p) m.list.push({ ...p, t, v: 0, rate: 1, gear: 1, mode: "road" }); };
    const put = (x: number, z: number, yaw: number, e: number) => { const k = body(segs[Math.max(0, first)]?.tow).truck ?? 0; m.add(x, z, yaw, { e, ...ahead(yaw), tx: x + Math.cos(yaw) * k, tz: z - Math.sin(yaw) * k }); };
    if (first >= 0) {
      const s = segs[first], c = s.p![0], st: Step = { e: Math.abs(c) - 1, dir: c > 0 ? 1 : -1, from: s.at ?? 0 }, raw = this.walk(st, body(s.tow), 0), yaw = raw.length > 1 ? this.heading(raw) : 0, side = this.lane(st.e, body(s.tow));
      if (was && Math.hypot(was.x - raw[0].x, was.z - raw[0].z) < 25) put(was.x, was.z, was.yaw, st.e);
      else {
        let x = raw[0].x + Math.sin(yaw) * side, z = raw[0].z + Math.cos(yaw) * side;
        for (let k = slot; k > 0; k -= 3) { const px = x - Math.cos(yaw) * k, pz = z + Math.sin(yaw) * k; if (this.fits(px, pz, yaw, body(s.tow), false)) { x = px; z = pz; break; } }
        put(x, z, yaw, st.e);
      }
    } else put(was?.x ?? start[0], was?.z ?? start[1], was?.yaw ?? 0, 0);

    // Lần dừng nào có người lên xuống: nằm gọn cuối thời gian cứu hộ, không đủ thì lấn sang chặng sau.
    const board = (i: number) => {
      const s = stops[i]; if (!s.took) return; const need = boardSecs(s.took) / 60, room = s.leave - (s.begin ?? s.arrive);
      if (room >= need * 0.6) m.boards.push({ t0: s.leave - Math.min(need, room), t1: s.leave, n: s.took, stop: i }); else { extra = need * 60; held = i; }
    };
    let seen = 0;
    for (let q = 0; q < segs.length; q++) {
      const g = segs[q]; for (; seen < g.index; seen++) board(seen);
      if (!g.p?.length) { if (seen === g.index && stops[g.index] && g.t1 >= stops[g.index].leave) { board(seen); seen++; } continue; }
      const begin = Math.max(g.t0, m.list.at(-1)!.t), codes = [...g.p], from = g.at ?? 0, next = segs[q + 1]; let t1 = g.t1;
      if (g.at !== undefined && next?.p?.length && next.t0 <= g.t1 + 1e-6 && !!next.tow === !!g.tow) { codes.push(...next.p); t1 = next.t1; q++; } // đang dở giữa đoạn thì chạy liền, không dừng ở nút
      const b = body(g.tow), kind = g.tow ? "pickup" : vehicle, steps: Step[] = codes.map((c, i) => ({ e: Math.abs(c) - 1, dir: c > 0 ? 1 : -1, from: i ? 0 : from }));
      hold(begin); const a = m.list.length - 1; if (extra) hold(begin); // điểm lặp lại để giữ xe đứng yên trong lúc người lên xuống
      const d0 = d, turns = m.turns.length;
      if (g.tow && m.list.length > 1 && segs[q - 1]?.kind === "launch") { const l = this.walk(steps[0], b, d), yaw = this.heading(l), p = m.list[a]; p.yaw = p.tyaw = yaw; p.tx = p.x + Math.cos(yaw) * 8; p.tz = p.z - Math.sin(yaw) * 8; } // xe kéo đã lùi xuống mép nước nên đầu xe hướng ra ngoài
      d = this.leg(m, steps, b, d, (e) => pace(e, kind).shut, vehicle === "boat" && !g.tow, back(segs[q].index));
      // Mốc sau bắt đầu đúng chỗ thuật toán tính ở phút `cut`, nên chặng bị cắt được chia làm hai phần khớp giờ riêng.
      const caps = (e: number) => pace(e, kind).kmh / 3.6, free = g.at !== undefined && g.t0 <= 0; let mid = -1;
      if (cut > begin + 0.02 && cut < t1 - 0.02) {
        const at = d0 + ((d - d0) * (cut - begin)) / (t1 - begin); // lõi tính coi đội đi đều trên cả chặng
        mid = m.list.findIndex((s, i) => i > a && s.mode !== "turn" && s.d >= at); if (mid >= m.list.length - 2 || mid <= a + 1) mid = -1;
      }
      const z = m.list.length - 1, held0 = extra; extra = 0;
      const rate = mid < 0 ? this.time(m, a, z, begin, t1, caps, b, held0, free, false) : this.time(m, a, mid, begin, cut, caps, b, held0, free, true); if (mid >= 0) this.time(m, mid, z, cut, t1, caps, b, 0, true, false);
      if (held >= 0) { m.boards.push({ t0: begin, t1: begin + held0 / 60 / rate, n: stops[held].took, stop: held }); held = -1; }
      for (const t of m.turns.slice(turns)) { t.t0 = m.list[t.t0].t; t.t1 = m.list[t.t1].t; }
    }
    for (; seen < stops.length; seen++) board(seen);
    m.end = Math.max(track.time, m.list.at(-1)!.t);
    if (held >= 0) { const s = stops[held]; m.boards.push({ t0: s.leave, t1: s.leave + extra / 60, n: s.took, stop: held }); m.end = s.leave + extra / 60; }
    return m;
  }

  /** Dựng đường xe lăn của một chặng, kể cả lùi và quay đầu. */
  private leg(m: Motion, steps: Step[], b: Body, d: number, shut: (e: number) => boolean, water: boolean, early = 0): number {
    let run: Raw[] = [], gear: 1 | -1 = 1; const cur = () => m.list.at(-1)!;
    const lay = (mode?: Mode) => { if (run.length > 1) this.lay(m, run, gear, mode ?? (gear < 0 ? "back" : "road"), b); run = []; };
    const spin = (to: number, most: number): boolean => {
      const p = cur(), parts = this.arcs(p.x, p.z, p.yaw, to, b, most, water); if (!parts) return false; const i = m.list.length, k = b.truck ?? 0;
      for (const part of parts) for (const q of part) m.add(q.x, q.z, q.yaw, { gear: q.gear, mode: "turn", tx: q.x + Math.cos(q.yaw) * k, tz: q.z - Math.sin(q.yaw) * k, tyaw: q.yaw });
      m.turns.push({ t0: i, t1: m.list.length - 1, x: p.x, z: p.z, kind: "arcs" }); return true;
    };
    /** Các điểm của nhánh ngang, đi ra hoặc đi vào; quãng này không tính vào quãng đường của tuyến. */
    const aside = (pts: Raw[], back = false) => (back ? [...pts].reverse() : pts).map((p) => ({ ...p, d }));
    steps.forEach((st, i) => {
      const raw = this.walk(st, b, d); if (raw.length < 2) return; const to = this.heading(raw), r = this.w.roads[st.e], n = st.dir > 0 ? r.u : r.v, node = st.from < 0.02; let flipped = false;
      if (!i) { flipped = gapOf(cur().yaw, to) > 1.92; gear = flipped ? -1 : 1; }
      else if (run.length > 1 && gapOf(this.heading(run, true), to) > 2.15) { lay(); gear = gear > 0 ? -1 : 1; flipped = gear < 0; }
      if (!i) { // xe đỗ sớm vài mét thì vào đường ở chỗ gần nhất, không chạy lên nút rồi quay lại
        const c = cur(); let near = 0, best = 1e9; for (let j = 0; j < Math.min(raw.length - 4, 24); j++) { const x = Math.hypot(raw[j].x - c.x, raw[j].z - c.z); if (x < best - 0.01) { best = x; near = j; } } if (best < 12) raw.splice(0, near);
      }
      if (gear < 0 && flipped) {
        // Mũi xe đang quay ngược hướng phải đi: quay ngay, hoặc tiến vào một nhánh rồi lùi sang nhánh kia.
        const face = cur().yaw, quick = spin(to, 3); let done = quick;
        if (!done && node) {
          const all = this.sides(n, [st.e], b, shut); let best = 1e9, pick: (typeof all) | undefined;
          for (const p of all) if (gapOf(face, p.yaw) < 1.75) for (const q of all) { if (q.e === p.e) continue; const x = gapOf(p.yaw + Math.PI, q.yaw), y = gapOf(q.yaw + Math.PI, to); if (x < 2.1 && y < 2.1 && x + y < best) { best = x + y; pick = [p, q]; } }
          if (pick) { const i0 = m.list.length, [p, q] = pick, at = raw[0]; gear = 1; run = aside(p.pts); lay("turn"); gear = -1; run = [...aside(p.pts, true), ...aside(q.pts).slice(1)]; lay("turn"); gear = 1; run = aside(q.pts, true); m.turns.push({ t0: i0, t1: m.list.length - 1, x: at.x, z: at.z, kind: "side" }); done = true; }
        }
        if (!done) done = spin(to, 9); if (done) gear = 1;
      } else if (gear < 0 && run.length > 1) {
        // Đang lùi tới một ngã ba: có nhánh thì lùi vào đó rồi tiến ra.
        const e = run.at(-1)!, face = this.heading(run, true) + Math.PI;
        if (this.arcs(e.x, e.z, face, to, b, 3, water)) { lay(); if (spin(to, 3)) gear = 1; }
        else {
          const last = this.heading(run, true); let best = 1e9, pick: { pts: Raw[] } | undefined;
          for (const q of this.sides(n, [st.e, steps[i - 1].e], b, shut)) { const x = gapOf(last, q.yaw), y = gapOf(q.yaw + Math.PI, to); if (x < 2.1 && y < 2.1 && x + y < best) { best = x + y; pick = q; } }
          if (pick) { const i0 = m.list.length; run.push(...aside(pick.pts).slice(1)); lay(); gear = 1; run = aside(pick.pts, true); m.turns.push({ t0: Math.max(i0, m.list.length - 20), t1: m.list.length - 1, x: e.x, z: e.z, kind: "side" }); }
        }
      }
      if (gear < 0) for (let k = 10; k < raw.length - 8; k += 6) {
        const p = raw[k], yaw = yawOf([raw[k - 3].x, raw[k - 3].z], [raw[k + 3].x, raw[k + 3].z]); if (!this.arcs(p.x, p.z, yaw + Math.PI, yaw, b, 9, water)) continue;
        run.push(...raw.slice(run.length ? 1 : 0, k + 1)); lay(); if (spin(yaw, 9)) { gear = 1; raw.splice(0, k); break; }
        raw.splice(0, k); k = 4;
      }
      run.push(...raw.slice(run.length ? 1 : 0)); d += this.lens[st.e] * (1 - st.from);
    });
    if (early && run.length > early + 12) run.length -= Math.round(early); lay(); return d;
  }

  /** Bo cua một dãy điểm rồi ghi vào chuyển động. Đuôi xe đi theo mũi xe nên hướng lấy theo dây cung dài bằng khoảng cách hai trục. */
  private lay(m: Motion, raw: Raw[], gear: 1 | -1, mode: Mode, b: Body) {
    const n = raw.length, cur = m.list.at(-1)!, go = gear > 0 ? cur.yaw : cur.yaw + Math.PI;
    let pts: P[] = raw.map((p, i) => { const a = raw[Math.max(0, i - 2)], c = raw[Math.min(n - 1, i + 2)], yaw = yawOf([a.x, a.z], [c.x, c.z]); return [p.x + Math.sin(yaw) * p.side * gear, p.z + Math.cos(yaw) * p.side * gear]; });
    const half = Math.max(3, Math.round(b.reach * 0.5));
    for (let pass = 0; pass < 2; pass++) { const sx = [0], sz = [0]; pts.forEach((p, i) => { sx.push(sx[i] + p[0]); sz.push(sz[i] + p[1]); }); pts = pts.map((_, i) => { const h = Math.min(half, i, n - 1 - i), c = 2 * h + 1; return [(sx[i + h + 1] - sx[i - h]) / c, (sz[i + h + 1] - sz[i - h]) / c]; }); }
    // Rời chỗ đỗ: uốn từ vị trí và hướng hiện tại vào đường, không xoay tại chỗ.
    if (Math.hypot(pts[0][0] - cur.x, pts[0][1] - cur.z) < 30) {
      const bend = gapOf(go, yawOf(pts[0], pts[Math.min(n - 1, 4)])), D = Math.max(1, Math.min(n - 1, Math.round(Math.max(6, b.reach * (0.5 + 0.9 * bend), Math.hypot(pts[0][0] - cur.x, pts[0][1] - cur.z) * 2.2)))), e = pts[D], yaw = yawOf(pts[Math.max(0, D - 2)], pts[Math.min(n - 1, D + 2)]), l = Math.hypot(e[0] - cur.x, e[1] - cur.z) * 1.1;
      const head = Array.from({ length: D }, (_, i): P => { const t = i / D, h1 = 2 * t ** 3 - 3 * t ** 2 + 1, h2 = t ** 3 - 2 * t ** 2 + t, h3 = -2 * t ** 3 + 3 * t ** 2, h4 = t ** 3 - t ** 2; return [h1 * cur.x + h2 * l * Math.cos(go) + h3 * e[0] + h4 * l * Math.cos(yaw), h1 * cur.z - h2 * l * Math.sin(go) + h3 * e[1] - h4 * l * Math.sin(yaw)]; }); pts = [...head, ...pts.slice(D)];
    }
    const at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = at[n - 1], out = yawOf(pts[Math.max(0, n - 4)], pts[n - 1]);
    const spot = (s: number, i: number): P => {
      if (s <= 0) return [pts[0][0] + Math.cos(go) * s, pts[0][1] - Math.sin(go) * s]; if (s >= L) return [pts[n - 1][0] + Math.cos(out) * (s - L), pts[n - 1][1] - Math.sin(out) * (s - L)];
      while (i > 0 && at[i] > s) i--; while (i < n - 2 && at[i + 1] < s) i++; const f = (s - at[i]) / (at[i + 1] - at[i] || 1); return [mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)];
    };
    const face = (s: number, i: number) => yawOf(spot(s - b.base / 2, i), spot(s + b.base / 2, i)) + (gear < 0 ? Math.PI : 0);
    for (let i = 0; i < n; i++) {
      const yaw = face(at[i], i), k = b.truck ? gear * b.truck : 0, t = k ? spot(at[i] + k, i) : pts[i];
      m.add(pts[i][0], pts[i][1], yaw, { gear, e: raw[i].e, d: raw[i].d, mode, tx: t[0], tz: t[1], tyaw: k ? face(at[i] + k, i) : yaw });
    }
    if (mode === "back") m.backed += L;
  }

  /** Gán giờ cho các điểm từ a tới z để đi hết đúng từ t0 tới t1. Trả về số giây thật ứng với một giây trong lịch (1 là khớp). */
  private time(m: Motion, a: number, z: number, t0: number, t1: number, caps: (e: number) => number, b: Body, wait: number, rolling: boolean, through: boolean): number {
    const l = m.list, n = z - a + 1, cap = new Float64Array(n), ds = new Float64Array(n), v = new Float64Array(n), top = b.top / 3.6, known = new Map<number, number>(), want = (t1 - t0) * 60;
    const speed = (e: number) => { let x = known.get(e); if (x === undefined) known.set(e, x = caps(e)); return x; };
    for (let i = 1; i < n; i++) ds[i] = l[a + i].s - l[a + i - 1].s;
    const bend = Float64Array.from({ length: n }, (_, i) => { const p = Math.max(0, i - 2), q = Math.min(n - 1, i + 2), s = l[a + q].s - l[a + p].s; return s > 0.5 && l[a + p].gear === l[a + q].gear ? gapOf(l[a + q].yaw, l[a + p].yaw) / s : 0; });
    const run = (k: number, write = false) => {
      for (let i = 0; i < n; i++) { const p = l[a + i]; cap[i] = Math.min(p.mode === "turn" ? b.crawl / 3.6 : p.mode === "back" ? b.back / 3.6 : Math.min(top, speed(p.e) * k), bend[i] > 1e-4 ? Math.sqrt(b.grip / bend[i]) : 99); if (i && p.gear !== l[a + i - 1].gear) cap[i] = cap[i - 1] = 0; }
      if (!rolling) cap[0] = 0; if (!through) cap[n - 1] = 0;
      for (let i = 0; i < n; i++) v[i] = i ? Math.min(cap[i], Math.sqrt(v[i - 1] ** 2 + 2 * b.accel * ds[i])) : cap[0];
      for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * b.brake * ds[i + 1]));
      let t = wait; if (write) { l[a].v = v[0]; }
      for (let i = 1; i < n; i++) { if (l[a + i].gear !== l[a + i - 1].gear) t += 0.9; if (ds[i] > 0) t += (2 * ds[i]) / Math.max(0.3, v[i] + v[i - 1]); if (write) { l[a + i].t = t; l[a + i].v = v[i]; } }
      return t;
    };
    let lo = 0.4, hi = 1.25; if (run(hi) < want) for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; if (run(k) > want) lo = k; else hi = k; }
    const total = run(hi, true), rate = want > 0 ? total / want : 1;
    for (let i = 1; i < n; i++) { const p = l[a + i]; p.t = t0 + p.t / 60 / rate; p.rate = rate; }
    m.short += Math.max(0, total - want) / 60; return rate;
  }
}
