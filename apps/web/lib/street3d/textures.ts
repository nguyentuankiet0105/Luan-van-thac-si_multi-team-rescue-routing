import * as THREE from "three";

/** Bộ sinh số giả ngẫu nhiên có seed, để mỗi lần mở trang con phố trông y như nhau. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

export type Style = "house" | "hotel" | "office" | "shop";
export const CELLS = 8; // số gian và số tầng trong một ảnh mặt tiền
const PX = 128;

/** Ảnh mặt tiền (nhân với màu sơn từng nhà) và ảnh cửa sổ sáng đèn dùng cho ban đêm. */
export function facade(style: Style): { map: THREE.Texture; glow: THREE.Texture } {
  const rows = style === "shop" ? 1 : CELLS, R = rng(style.length * 977 + style.charCodeAt(0));
  const day = sheet(PX * CELLS, PX * rows), night = sheet(PX * CELLS, PX * rows);
  const d = day.g, n = night.g;
  d.fillStyle = "#fff"; d.fillRect(0, 0, day.c.width, day.c.height);
  n.fillStyle = "#000"; n.fillRect(0, 0, day.c.width, day.c.height);
  for (let i = 0; i < 2600; i++) { // vết ố nhẹ trên tường
    d.fillStyle = `rgba(90,80,60,${R() * 0.035})`;
    d.fillRect(R() * day.c.width, R() * day.c.height, 2 + R() * 5, 4 + R() * 40);
  }
  const glass = (x: number, y: number, w: number, h: number, lit: number) => {
    const s = d.createLinearGradient(x, y, x + w * 0.6, y + h), k = 40 + R() * 30;
    s.addColorStop(0, `rgb(${k + 62},${k + 84},${k + 100})`); s.addColorStop(1, `rgb(${k},${k + 14},${k + 24})`);
    d.fillStyle = s; d.fillRect(x, y, w, h);
    if (R() < 0.35 && style !== "office") { d.fillStyle = "rgba(235,225,205,.55)"; d.fillRect(x, y, w * (0.2 + R() * 0.3), h); } // rèm
    if (R() < lit) {
      n.fillStyle = ["#ffd89a", "#ffe9c4", "#ffc97a", "#dfe9ff"][Math.floor(R() * 4)];
      n.globalAlpha = 0.45 + R() * 0.55; n.fillRect(x, y, w, h); n.globalAlpha = 1;
    }
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < CELLS; c++) {
    const x = c * PX, y = r * PX;
    if (style === "shop") {
      const tone = ["#8c3b32", "#2f5d73", "#3f6b45", "#b07a2a", "#5b4a7a", "#a8492f", "#35586b", "#6b6b6b"][c];
      d.fillStyle = tone; d.fillRect(x, y, PX, 26); // biển hiệu, không ghi chữ
      d.fillStyle = "rgba(255,255,255,.75)"; d.fillRect(x + 22, y + 9, 40 + R() * 44, 8);
      n.fillStyle = "#ffdfae"; n.globalAlpha = 0.5; n.fillRect(x + 22, y + 9, 70, 8); n.globalAlpha = 1;
      if (c % 3 === 2) { // cửa cuốn
        d.fillStyle = "#aeb4b8"; d.fillRect(x + 8, y + 32, PX - 16, PX - 32);
        d.fillStyle = "rgba(0,0,0,.16)"; for (let k = 34; k < PX; k += 7) d.fillRect(x + 8, y + k, PX - 16, 2);
      } else {
        glass(x + 8, y + 32, 52, PX - 36, 0.8); glass(x + 66, y + 32, 54, PX - 36, 0.8);
      }
      d.fillStyle = "rgba(0,0,0,.25)"; d.fillRect(x, y + 26, PX, 6);
      continue;
    }
    d.fillStyle = "rgba(0,0,0,.13)"; d.fillRect(x, y + PX - 5, PX, 5); // gờ sàn
    d.fillStyle = "rgba(255,255,255,.6)"; d.fillRect(x, y, PX, 4);
    if (style === "office") {
      for (let k = 0; k < 2; k++) glass(x + 3 + k * 63, y + 24, 59, 86, 0.24);
    } else if (style === "hotel") {
      glass(x + 20, y + 24, 88, 84, 0.34);
      d.fillStyle = "rgba(255,255,255,.9)"; d.fillRect(x + 62, y + 24, 4, 84);
      d.fillStyle = "rgba(60,64,70,.55)"; d.fillRect(x + 10, y + 82, 108, 3);
      for (let k = 12; k < 118; k += 9) d.fillRect(x + k, y + 82, 2, 30);
      d.fillStyle = "rgba(0,0,0,.22)"; d.fillRect(x + 8, y + 111, 112, 6);
    } else {
      const door = (r + c) % 3 === 0;
      d.fillStyle = "rgba(0,0,0,.16)"; d.fillRect(x + 25, y + 24, 80, 8);
      d.fillStyle = "#f3efe6"; d.fillRect(x + 25, y + 28, 78, door ? 92 : 64);
      glass(x + 30, y + 33, 32, door ? 84 : 54, 0.4); glass(x + 66, y + 33, 32, door ? 84 : 54, 0.4);
      if (door) { // ban công
        d.fillStyle = "rgba(50,45,40,.6)"; d.fillRect(x + 14, y + 84, 100, 4);
        for (let k = 16; k < 114; k += 8) d.fillRect(x + k, y + 84, 2, 34);
      } else if (R() < 0.4) { d.fillStyle = "#e2e4e4"; d.fillRect(x + 88, y + 98, 30, 18); d.fillStyle = "#9aa0a3"; d.fillRect(x + 92, y + 101, 14, 12); } // cục nóng máy lạnh
    }
  }
  return { map: texture(day.c), glow: texture(night.c) };
}

export function asphalt() {
  const { c, g } = sheet(512, 512), R = rng(5);
  g.fillStyle = "#6b6e71"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) { const k = 80 + R() * 60; g.fillStyle = `rgba(${k},${k},${k + 3},.35)`; g.fillRect(R() * 512, R() * 512, 2, 2); }
  return texture(c);
}

export function paving() {
  const { c, g } = sheet(256, 256), R = rng(9);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const k = 188 + R() * 26; g.fillStyle = `rgb(${k},${k - 8},${k - 20})`; g.fillRect(x * 32, y * 32, 31, 31);
  }
  return texture(c);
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
