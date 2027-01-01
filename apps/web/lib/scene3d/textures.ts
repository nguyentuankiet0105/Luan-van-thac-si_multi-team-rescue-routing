import * as THREE from "three";

/** Bộ sinh số giả ngẫu nhiên có seed, để mỗi lần mở trang khu phố trông y như nhau. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type G = CanvasRenderingContext2D;
function sheet(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return { c, g: c.getContext("2d")! };
}
function texture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export interface Skin { map: THREE.Texture; glow: THREE.Texture }

/** Hai lớp vẽ song song: ban ngày và phần phát sáng ban đêm. */
class Painter {
  readonly d: G; readonly n: G;
  private panes: [number, number, number, number][] = [];
  private day; private night;
  constructor(w: number, h: number, readonly R: () => number, base = "#fff") {
    this.day = sheet(w, h); this.night = sheet(w, h); this.d = this.day.g; this.n = this.night.g;
    this.d.fillStyle = base; this.d.fillRect(0, 0, w, h);
    this.n.fillStyle = "#000"; this.n.fillRect(0, 0, w, h);
  }
  box(x: number, y: number, w: number, h: number, color: string) { this.d.fillStyle = color; this.d.fillRect(x, y, w, h); }
  /** Ô kính có phản chiếu bầu trời, khung và bóng đổ của gờ trên. */
  glass(x: number, y: number, w: number, h: number, lit: number, frame = "#f6f4ee", bars = 1) {
    const { d, n, R } = this, k = R() * 26;
    this.box(x - 5, y - 5, w + 10, h + 10, frame); this.panes.push([x, y, w, h]);
    const s = d.createLinearGradient(x, y, x + w * 0.4, y + h);
    s.addColorStop(0, `rgb(${120 + k},${156 + k},${178 + k})`); s.addColorStop(0.45, `rgb(${62 + k},${86 + k},${104 + k})`); s.addColorStop(1, `rgb(${34 + k},${46 + k},${58 + k})`);
    d.fillStyle = s; d.fillRect(x, y, w, h);
    if (R() < 0.4) this.box(x, y, w * (0.25 + R() * 0.25), h, "rgba(240,230,210,.62)"); // rèm
    d.fillStyle = "rgba(255,255,255,.16)"; d.beginPath(); d.moveTo(x + w * 0.55, y); d.lineTo(x + w * 0.85, y); d.lineTo(x + w * 0.45, y + h); d.lineTo(x + w * 0.15, y + h); d.fill();
    this.box(x, y, w, 7, "rgba(0,0,0,.38)");
    for (let i = 1; i <= bars; i++) this.box(x + (w * i) / (bars + 1) - 2, y, 4, h, frame);
    if (R() < lit) {
      n.fillStyle = ["#ffd89a", "#ffe9c4", "#ffc97a", "#dfe9ff"][Math.floor(R() * 4)];
      n.globalAlpha = 0.5 + R() * 0.5; n.fillRect(x, y, w, h); n.globalAlpha = 1;
    }
  }
  grime(w: number, h: number, count: number) {
    for (let i = 0; i < count; i++) this.box(this.R() * w, this.R() * h, 1 + this.R() * 4, 6 + this.R() * 46, `rgba(80,72,56,${this.R() * 0.045})`);
  }
  /** Kính được đánh dấu bằng độ trong suốt của hoa văn, để lúc vẽ phản chiếu bầu trời. */
  done(): Skin {
    const { d } = this; d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = "destination-out"; d.fillStyle = "rgba(0,0,0,.45)";
    for (const p of this.panes) d.fillRect(...p);
    d.restore();
    return { map: texture(this.day.c), glow: texture(this.night.c) };
  }
}

export const FRONTS = 8, FRONT_ROWS = 4; // 8 kiểu mặt tiền, mỗi kiểu 4 tầng khác nhau đôi chút
/** Mặt tiền nhà ống: mỗi ô là trọn bề ngang một tầng nhà, nhân với màu sơn của từng nhà. */
export function houseFront(): Skin {
  const S = 256, p = new Painter(S * FRONTS, S * FRONT_ROWS, rng(41)), { d, R } = p;
  p.grime(S * FRONTS, S * FRONT_ROWS, 2400);
  const wood = "#8a5a35", dark = "#3c4146", white = "#f7f5ef";
  for (let r = 0; r < FRONT_ROWS; r++) for (let c = 0; c < FRONTS; c++) {
    const x = c * S, y = r * S;
    d.save(); d.beginPath(); d.rect(x, y, S, S); d.clip();
    if (c === 0) { p.box(x + 14, y + 44, 14, 212, "rgba(255,255,255,.7)"); p.box(x + 228, y + 44, 14, 212, "rgba(255,255,255,.7)"); p.glass(x + 88, y + 62, 80, 190, 0.45, white); p.glass(x + 44, y + 72, 30, 104, 0.45, white, 0); p.glass(x + 182, y + 72, 30, 104, 0.45, white, 0); }
    if (c === 1) { p.glass(x + 26, y + 50, 204, 198, 0.5, dark, 3); p.box(x + 26, y + 172, 204, 5, dark); }
    if (c === 2) for (const k of [40, 146]) { // cửa vòm
      d.fillStyle = white; d.beginPath(); d.arc(x + k + 35, y + 96, 43, Math.PI, 0); d.rect(x + k - 8, y + 96, 86, 156); d.fill();
      p.glass(x + k, y + 96, 70, 150, 0.4, white); d.fillStyle = "#5c7686"; d.beginPath(); d.arc(x + k + 35, y + 93, 34, Math.PI, 0); d.fill();
    }
    if (c === 3) for (const k of [34, 144]) { // cửa lá sách gỗ
      p.box(x + k - 6, y + 58, 90, 150, white); p.box(x + k, y + 64, 78, 138, wood);
      for (let q = 70; q < 198; q += 9) p.box(x + k + 5, y + q, 68, 3, "rgba(30,14,4,.45)");
      p.box(x + k + 37, y + 64, 4, 138, "#4d2f19"); p.box(x + k - 12, y + 206, 102, 9, "#e6e0d2");
    }
    if (c === 4) { // ốp đá và khe kính đứng
      p.box(x, y, 84, S, "#a39684"); for (let q = 0; q < S; q += 16) for (let w = (q / 16) % 2 ? -14 : 0; w < 84; w += 28) p.box(x + w + 1, y + q + 1, 26, 14, `rgba(${90 + R() * 70},${80 + R() * 60},${66 + R() * 50},.45)`);
      p.glass(x + 100, y + 40, 136, 210, 0.5, dark, 1); p.box(x + 100, y + 150, 136, 4, dark);
    }
    if (c === 5) { // gạch bông gió
      p.glass(x + 122, y + 60, 108, 150, 0.4, white, 1);
      p.box(x + 18, y + 48, 82, 172, "#5f5a50"); for (let q = 0; q < 10; q++) for (let w = 0; w < 5; w++) { d.strokeStyle = "#f1ede2"; d.lineWidth = 4; d.strokeRect(x + 20 + w * 16, y + 50 + q * 17, 14, 15); d.beginPath(); d.arc(x + 27 + w * 16, y + 57.5 + q * 17, 4, 0, 7); d.stroke(); }
    }
    if (c === 6) { p.glass(x + 14, y + 40, 228, 212, 0.55, "#d6d9da", 2); for (let q = 18; q < 100; q += 11) p.box(x + q, y + 34, 5, 222, "#9b6b43"); }
    if (c === 7) for (const k of [30, 144]) { p.glass(x + k, y + 84, 82, 100, 0.45, white); p.box(x + k - 14, y + 186, 110, 10, "#e9e4d8"); d.fillStyle = "#b8543c"; d.beginPath(); d.moveTo(x + k - 6, y + 58); d.lineTo(x + k + 88, y + 58); d.lineTo(x + k + 100, y + 80); d.lineTo(x + k - 18, y + 80); d.fill(); }
    p.box(x, y, S, 14, "rgba(255,255,255,.75)"); p.box(x, y + 14, S, 7, "rgba(0,0,0,.24)"); // gờ sàn và bóng của nó
    p.box(x, y, 4, S, "rgba(0,0,0,.22)"); p.box(x + S - 4, y, 4, S, "rgba(0,0,0,.22)"); // khe giữa hai nhà
    d.restore();
  }
  return p.done();
}

export const SHOPS = 8;
/** Tầng trệt: 6 kiểu cửa hàng rồi 2 kiểu cửa nhà ở. */
export function shopFront(): Skin {
  const S = 256, p = new Painter(S * SHOPS, S, rng(88), "#ece8de"), { d, n, R } = p;
  for (let c = 0; c < SHOPS; c++) {
    const x = c * S;
    d.save(); d.beginPath(); d.rect(x, 0, S, S); d.clip();
    const inside = (tone: string, lit: string) => { p.box(x + 10, 60, 236, 196, tone); const s = d.createLinearGradient(0, 60, 0, 256); s.addColorStop(0, "rgba(255,255,255,.35)"); s.addColorStop(1, "rgba(0,0,0,.25)"); d.fillStyle = s; d.fillRect(x + 10, 60, 236, 196); n.fillStyle = lit; n.fillRect(x + 10, 60, 236, 196); };
    const goods = (rows: number, tones: string[]) => { for (let r = 0; r < rows; r++) { const y = 84 + r * 40; for (let k = 18; k < 236;) { const w = 7 + R() * 15, h = 14 + R() * 18, t = tones[Math.floor(R() * tones.length)]; p.box(x + k, y + 32 - h, w, h, t); k += w + 3; } p.box(x + 14, y + 32, 228, 4, "rgba(60,50,40,.8)"); } };
    if (c === 0) { inside("#dfe9ee", "#e8f2ff"); goods(2, ["#23313a", "#f3f5f6", "#3a78b8", "#c93f3a"]); p.box(x + 24, 196, 208, 44, "#f8fafb"); p.box(x + 24, 196, 208, 5, "#5aa0d8"); for (let k = 34; k < 224; k += 15) p.box(x + k, 187, 8, 11, "#1d2429"); for (const k of [10, 126, 242]) p.box(x + k, 60, 4, 196, "#c4ccd1"); }
    if (c === 1) { inside("#5a3d28", "#ffcf8a"); for (const k of [48, 128, 206]) { p.box(x + k, 60, 2, 36, "#1d130b"); d.fillStyle = "#ffdf9e"; d.beginPath(); d.arc(x + k, 102, 11, 0, 7); d.fill(); } p.box(x + 18, 190, 220, 10, "#a87946"); for (const k of [30, 86, 150, 204]) { p.box(x + k, 214, 26, 5, "#caa06b"); p.box(x + k + 2, 219, 3, 34, "#2b1c10"); p.box(x + k + 20, 219, 3, 34, "#2b1c10"); } }
    if (c === 2) { p.box(x + 8, 58, 240, 198, "#aab3b9"); for (let k = 62; k < 254; k += 9) { p.box(x + 8, k, 240, 3, "rgba(0,0,0,.2)"); p.box(x + 8, k + 3, 240, 2, "rgba(255,255,255,.35)"); } p.box(x + 118, 234, 20, 8, "#444"); }
    if (c === 3) { inside("#efe3c8", "#ffe7b8"); goods(4, ["#d8473a", "#e9b63b", "#3f8a55", "#3d6fb1", "#f2efe6", "#8e4a9e"]); p.box(x + 8, 60, 6, 196, "#777"); }
    if (c === 4) { inside("#8a9199", "#cfe0f0"); for (const k of [26, 98, 170]) { d.strokeStyle = "#15181a"; d.lineWidth = 7; for (const q of [12, 48]) { d.beginPath(); d.arc(x + k + q, 226, 14, 0, 7); d.stroke(); } p.box(x + k + 8, 196, 46, 14, ["#c0392b", "#2c3e50", "#2471a3"][Math.floor(k / 72)]); p.box(x + k + 46, 180, 4, 34, "#222"); } }
    if (c === 5) { p.glass(x + 14, 66, 104, 186, 1, "#2a2f33", 0); p.glass(x + 138, 66, 104, 186, 1, "#2a2f33", 0); p.box(x + 104, 150, 5, 46, "#d9dcde"); p.box(x + 146, 150, 5, 46, "#d9dcde"); }
    if (c === 6) { p.box(x + 34, 62, 188, 194, "#57412f"); for (let k = 38; k < 220; k += 46) { p.box(x + k, 68, 40, 80, "#7a5b40"); p.box(x + k, 156, 40, 94, "#7a5b40"); } p.box(x + 126, 62, 4, 194, "#2d2016"); }
    if (c === 7) { p.box(x + 14, 78, 228, 178, "#31424b"); for (let k = 18; k < 240; k += 12) p.box(x + k, 78, 4, 178, "#7f9099"); p.box(x + 14, 150, 228, 6, "#9fb0b8"); p.box(x + 124, 78, 8, 178, "#9fb0b8"); }
    p.box(x, 46, S, 10, "rgba(0,0,0,.3)"); p.box(x, 0, 6, S, "rgba(0,0,0,.18)"); p.box(x + S - 6, 0, 6, S, "rgba(0,0,0,.18)"); p.box(x, 244, S, 12, "rgba(70,60,50,.45)");
    d.restore();
  }
  return p.done();
}

/** Tường bên và tường sau: vôi vữa ố, thỉnh thoảng có cửa sổ nhỏ. */
export function sideWall(): Skin {
  const S = 128, p = new Painter(S * 8, S * 8, rng(7)), { R } = p;
  p.grime(S * 8, S * 8, 3600);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const x = c * S, y = r * S;
    p.box(x, y, S, 3, "rgba(0,0,0,.1)");
    if (R() < 0.34) { p.glass(x + 40, y + 40, 44, 46, 0.4); p.box(x + 34, y + 88, 56, 5, "rgba(0,0,0,.25)"); }
    else if (R() < 0.12) { p.box(x + 44, y + 58, 40, 26, "#e4e6e6"); p.box(x + 50, y + 62, 20, 18, "#9aa1a5"); }
  }
  return p.done();
}

export type Block = "hotel" | "office";
export const CELLS = 8;
/** Khối nhà lớn: khách sạn, chung cư (có ban công) và văn phòng (dải kính). */
export function blockFront(style: Block): Skin {
  const S = 128, p = new Painter(S * CELLS, S * CELLS, rng(style === "hotel" ? 11 : 12));
  p.grime(S * CELLS, S * CELLS, 1500);
  for (let r = 0; r < CELLS; r++) for (let c = 0; c < CELLS; c++) {
    const x = c * S, y = r * S;
    if (style === "office") p.glass(x + 5, y + 30, 118, 88, 0.3, "#c3ccd1", 1);
    else { p.glass(x + 22, y + 30, 84, 92, 0.36, "#f6f4ee", 1); if (c % 2) { p.box(x + 108, y + 92, 16, 18, "#dfe2e2"); p.box(x + 110, y + 95, 11, 11, "#9aa1a5"); } }
    p.box(x, y, S, 9, "rgba(255,255,255,.8)"); p.box(x, y + 9, S, 5, "rgba(0,0,0,.26)");
  }
  return p.done();
}

const TONES = ["#b3261e", "#0f5a9c", "#1d7a45", "#e0a100", "#15181b", "#c2410c", "#6b2fa0", "#0b7285"];
export const SIGN_COLS = 4;
/** Một tờ chứa mọi biển hiệu, mỗi ô tỉ lệ 6:1. */
export function signSheet(texts: string[]): Skin & { rows: number } {
  const W = 512, H = 86, rows = THREE.MathUtils.ceilPowerOfTwo(Math.ceil(texts.length / SIGN_COLS)), p = new Painter(W * SIGN_COLS, H * rows, rng(3)), { d, n } = p;
  texts.forEach((t, i) => {
    const x = (i % SIGN_COLS) * W, y = Math.floor(i / SIGN_COLS) * H, tone = TONES[(i * 5 + t.length) % TONES.length], light = i % 4 === 1;
    p.box(x, y, W, H, light ? "#f7f7f4" : tone); p.box(x, y + H - 7, W, 7, light ? tone : "rgba(255,255,255,.55)");
    for (const [g, color] of [[d, light ? tone : "#fff"], [n, light ? "#777" : "#fff"]] as [G, string][]) {
      if (g === n) { g.fillStyle = light ? "#8d8d86" : tone; g.globalAlpha = 0.55; g.fillRect(x, y, W, H); g.globalAlpha = 1; }
      g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 52px system-ui, 'Segoe UI', Arial, sans-serif";
      g.fillText(t, x + W / 2, y + H / 2 - 1, W - 36);
    }
  });
  return { ...p.done(), rows };
}

/** Lan can sắt, phần giữa các song trong suốt. */
export function railing() {
  const { c, g } = sheet(128, 64);
  g.fillStyle = "#3a3f43"; g.fillRect(0, 0, 128, 6); g.fillRect(0, 56, 128, 6);
  for (let k = 0; k < 128; k += 10) g.fillRect(k, 0, 3, 64);
  g.strokeStyle = "#3a3f43"; g.lineWidth = 2.5; for (let k = 16; k < 128; k += 32) { g.beginPath(); g.arc(k, 31, 11, 0, 7); g.stroke(); }
  return texture(c);
}

/** Mái: nửa trái là ngói, nửa phải là tôn sóng; nhân với màu của từng mái. */
export function roofing() {
  const { c, g } = sheet(256, 256), R = rng(19);
  g.fillStyle = "#e9e9e9"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const k = 175 + R() * 70; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 14); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, y * 16 + 13, 128, 3); }
  for (let x = 128; x < 256; x += 8) { g.fillStyle = "rgba(0,0,0,.26)"; g.fillRect(x, 0, 3, 256); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x + 4, 0, 2, 256); }
  return texture(c);
}

export function asphalt() {
  const { c, g } = sheet(512, 512), R = rng(5);
  g.fillStyle = "#5f6367"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) { const k = 70 + R() * 66; g.fillStyle = `rgba(${k},${k},${k + 3},.35)`; g.fillRect(R() * 512, R() * 512, 2, 2); }
  for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(40,42,45,.28)"; g.fillRect(R() * 460, R() * 460, 30 + R() * 70, 16 + R() * 40); } // miếng vá
  return texture(c);
}

export function paving() {
  const { c, g } = sheet(256, 256), R = rng(9);
  g.fillStyle = "#a59c8c"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const red = (x + y) % 4 === 0, k = 196 + R() * 24; g.fillStyle = red ? `rgb(${k - 18},${k - 74},${k - 92})` : `rgb(${k},${k - 8},${k - 22})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
  }
  return texture(c);
}

export function lawn() {
  const { c, g } = sheet(256, 256), R = rng(15);
  g.fillStyle = "#6f9650"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${84 + R() * 26},${36 + R() * 18}%,${26 + R() * 26}%,.5)`; g.fillRect(R() * 256, R() * 256, 1.5, 2 + R() * 4); }
  return texture(c);
}

/** Nền đất, sân xi măng: loang màu, vết nứt, khe giữa các tấm. */
export function concrete() {
  const { c, g } = sheet(512, 512), R = rng(27);
  g.fillStyle = "#b9b2a3"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const k = 130 + R() * 90; g.fillStyle = `rgba(${k},${k - 4},${k - 14},.22)`; g.fillRect(R() * 512, R() * 512, 2 + R() * 2, 2); }
  g.strokeStyle = "rgba(70,64,54,.35)"; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = "rgba(60,56,48,.3)"; for (let k = 0; k < 512; k += 128) { g.fillRect(k, 0, 2, 512); g.fillRect(0, k, 512, 2); }
  return texture(c);
}

/** Mây vẽ sẵn thành ảnh trải quanh chân trời, chỉ dùng độ đậm. */
export function clouds() {
  const W = 1024, H = 256, { c, g } = sheet(W, H), img = g.createImageData(W, H), R = rng(64), N = 64, grid = Float32Array.from({ length: N * N }, R);
  const at = (x: number, y: number, per: number) => { const i = Math.floor(x), j = Math.floor(y), s = (v: number) => v * v * (3 - 2 * v), fx = s(x - i), fy = s(y - j), q = (a: number, b: number) => grid[((b % N) + N) % N * N + (((a % per) + per) % per)]; return (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0, a = 0.5; for (let o = 0, per = 8; o < 4; o++, per *= 2, a /= 2) v += a * at((x / W) * per, (y / H) * per * 0.9 + o * 7, per);
    const k = Math.max(0, Math.min(1, (v - 0.44) * 3.4)); img.data.set([255, 255, 255, 255 * k], (y * W + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const t = texture(c, false); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/** Nửa trái là lá dày kín cho lõi tán, nửa phải là một cành lá thưa có nền trong suốt. */
export function leaves() {
  const { c, g } = sheet(512, 256), R = rng(23);
  g.fillStyle = "#4f4f4f"; g.fillRect(0, 0, 250, 256);
  const leaf = (x: number, y: number, s: number, k: number) => { g.fillStyle = `rgb(${k},${k},${k * 0.88})`; g.beginPath(); g.ellipse(x, y, s, s * 0.42, R() * 6.28, 0, 7); g.fill(); };
  for (let i = 0; i < 1500; i++) leaf(R() * 244, R() * 256, 4 + R() * 6, 60 + R() * 120);
  for (let i = 0; i < 420; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 108, edge = r / 108; leaf(384 + Math.cos(a) * r, 128 + Math.sin(a) * r, 7 + R() * 9, 100 + R() * 90 + edge * 55); }
  return texture(c);
}

/** Đốm lá sáng tối phủ lên tán cây. */
export function foliage() {
  const { c, g } = sheet(256, 256), R = rng(23);
  g.fillStyle = "#8f8f8f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const k = 70 + R() * 185; g.fillStyle = `rgba(${k},${k},${k * 0.9},.8)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 2 + R() * 5, 1.5 + R() * 2.5, R() * 3.14, 0, 7); g.fill(); }
  return texture(c);
}

/** Hoa văn cũ kỹ lát liền mạch: đỏ là loang màu, lục là mảng vá, lam và alpha là độ dốc của chỗ lồi lõm. */
export function wear() {
  const N = 256, R = rng(52), out = new Uint8Array(N * N * 4), s = (v: number) => v * v * (3 - 2 * v);
  const layers = (per: number, n: number) => {
    const sum = new Float32Array(N * N); let a = 0.5, all = 0;
    for (let o = 0; o < n; o++, per *= 2, a /= 2) { const g = Float32Array.from({ length: per * per }, R); all += a;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * per, v = (y / N) * per, i = Math.floor(u), j = Math.floor(v), fx = s(u - i), fy = s(v - j), q = (b: number, c: number) => g[(c % per) * per + (b % per)]; sum[y * N + x] += a * ((q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy); } }
    return sum.map((v) => v / all);
  };
  const tone = layers(4, 6), patch = layers(5, 2), h = layers(9, 5), at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, c = (v: number) => Math.max(0, Math.min(255, v)); out.set([c(255 * (0.5 + (tone[k] - 0.5) * 1.7)), c(255 * (0.5 + (patch[k] - 0.5) * 1.5)), c(128 - (at(x + 1, y) - at(x - 1, y)) * 1500), c(128 - (at(x, y + 1) - at(x, y - 1)) * 1500)], k * 4); }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Bản đồ pháp tuyến của mặt nước, lát liền mạch. */
export function ripples() {
  const N = 256, { c, g } = sheet(N, N), img = g.createImageData(N, N), R = rng(21), T = (2 * Math.PI) / N;
  const waves = Array.from({ length: 22 }, () => ({ x: Math.round(R() * 18 - 9), y: Math.round(R() * 18 - 9), p: R() * 6.28 }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0;
    for (const w of waves) { const k = Math.cos((w.x * x + w.y * y) * T + w.p) / (4 + Math.hypot(w.x, w.y)); dx += w.x * k; dy += w.y * k; }
    img.data.set([128 + dx * 22, 128 + dy * 22, 255, 255], (y * N + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return texture(c, false);
}

export function halo() {
  const { c, g } = sheet(64, 64), s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  s.addColorStop(0, "rgba(255,220,160,1)"); s.addColorStop(0.25, "rgba(255,200,120,.45)"); s.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = s; g.fillRect(0, 0, 64, 64);
  return texture(c);
}
