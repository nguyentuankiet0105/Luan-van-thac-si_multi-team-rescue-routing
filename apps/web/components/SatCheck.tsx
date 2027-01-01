"use client";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import type { SceneData } from "@/lib/scene3d/types";

const LOOK = { both: "#5f7f8f", lost: "#e0312d", extra: "#f2a31b", road: "#26323a", ground: "#10181d", water: "#1b5d8c" } as const;
const num = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 0 }), pct = (v: number) => `${num(v * 100)}%`;
/** Ảnh vệ tinh Google Maps tại một điểm. Chỉ mở cho người xem tự so, không lấy dữ liệu về. */
export const satelliteAt = (lat: number, lon: number) => `https://www.google.com/maps/@${lat.toFixed(6)},${lon.toFixed(6)},150m/data=!3m1!1e3`;

/** Chồng nhà trong cảnh 3D lên nhà mà ảnh vệ tinh thấy, để người dùng tự kiểm chỗ nào khớp, chỗ nào không. */
export function SatCheck({ scene, here }: { scene: SceneData; here: () => [x: number, y: number] | null }) {
  const { check, measured = 0, known, buildings, origin, k, window: [W, S, E, N], trees } = scene.meta, [open, setOpen] = useState(false), pic = useRef<HTMLCanvasElement>(null), seen = check?.seen;
  useEffect(() => { if (open && seen && pic.current) void draw(pic.current, scene).catch(console.error); }, [open, seen, scene]);
  const visit = (x: number, y: number) => window.open(satelliteAt(origin[1] + y / k[1], origin[0] + x / k[0]), "_blank", "noopener,noreferrer");
  const pick = (e: MouseEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); visit(W + ((e.clientX - r.left) / r.width) * (E - W), N - ((e.clientY - r.top) / r.height) * (N - S)); };
  const look = () => { const p = here(); if (p) visit(...p); else visit((W + E) / 2, (S + N) / 2); };
  const before = check?.before, after = check?.after;
  return (
    <details className="panel satcheck" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>So với ảnh vệ tinh{after && `: ${pct(after.covered_near)} nhà trên ảnh đã có trong cảnh`}</summary>
      {!check ? <p>Địa bàn này dựng từ bản cũ nên chưa đối chiếu với ảnh vệ tinh. Hãy dựng lại ở trang Địa bàn.</p>
        : !after || !before ? <p>Chưa có dữ liệu trích từ ảnh vệ tinh cho nơi này, hoặc lúc dựng không tải được. Cảnh dựng theo bản đồ mở, chưa đối chiếu.</p> : <>
          <p>Cảnh được đối chiếu với lớp nhà mà Google trích từ ảnh vệ tinh năm {check.year} (Open Buildings). <b>{pct(after.covered_near)}</b> diện tích nhà trên ảnh có nhà trong cảnh, và <b>{pct(after.right_near)}</b> diện tích nhà trong cảnh đúng là nhà trên ảnh, cho lệch mép 1 m. Đòi khớp tới từng mét thì hai số là {pct(after.covered)} và {pct(after.right)}, vì ảnh chỉ nét cỡ 4 m nên không tách được khe hẹp giữa các nhà.</p>
          <canvas ref={pic} onClick={pick} role="img" aria-label="Bản đồ so nhà trong cảnh với nhà trên ảnh vệ tinh" title="Bấm để mở ảnh vệ tinh ở đúng chỗ này" />
          <ul className="satkey"><li><i style={{ background: LOOK.both }} />Khớp</li><li><i style={{ background: LOOK.lost }} />Ảnh có nhà, cảnh chưa có</li><li><i style={{ background: LOOK.extra }} />Cảnh có nhà, ảnh không thấy</li></ul>
          <p>Bấm vào một chỗ trên hình để mở ảnh vệ tinh Google Maps ở đúng chỗ đó mà tự so. <button className="btn" onClick={look}>Mở ở chỗ camera 3D đang đứng</button></p>
          <ul>
            <li>Chiều cao: {num(measured)}/{num(buildings)} nhà đo từ ảnh vệ tinh, {num(known)} công trình có ghi trên bản đồ, còn lại là ước lượng. Google công bố sai số trung bình 1,5 m, nhưng đo ở Mỹ, châu Âu và Nhật; nhà cao tầng thường bị đo thấp hơn thật.</li>
            <li>{num(check.sources.raster ?? 0)} khối nhà không có trong bản đồ nào nên được dựng theo hình dạng trên ảnh. Nếu không tính phần này, mức khớp là {pct(before.covered_near)}.</li>
            <li>{trees === "canopy" ? `${num(scene.trees.length)} cây đặt theo bản đồ tán lá của Meta và WRI, đo từ ảnh vệ tinh cũ hơn lớp nhà nên cây trồng hoặc chặt gần đây có thể chưa đúng (ảnh gốc © 2016 Vantor).` : "Cây là minh họa: chưa có nguồn đo tán lá mà trình duyệt đọc được."}</li>
            <li>Nhà xây hoặc phá sau năm {check.year} có thể chưa đúng. Mặt tiền, màu sơn và bề rộng lòng đường vẫn là ước lượng hoặc minh họa.</li>
          </ul></>}
      {check && !(after && before) && <button className="btn" onClick={look}>Mở ảnh vệ tinh ở chỗ camera 3D đang đứng</button>}
    </details>
  );
}

async function draw(el: HTMLCanvasElement, { meta: { check, window: [W, , , N] }, buildings, road, water }: SceneData) {
  const { w, h, bits } = check!.seen!, raw = Uint8Array.from(atob(bits), (c) => c.charCodeAt(0));
  const mask = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), line = Math.ceil(w / 8);
  const layer = (paint: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.setTransform(0.1, 0, 0, -0.1, -W, N); paint(g); return g; }; // dữ liệu tính bằng dm, hướng bắc lên trên
  const trace = (g: CanvasRenderingContext2D, r: number[]) => { for (let i = 0; i < r.length; i += 2) if (i) g.lineTo(r[i], r[i + 1]); else g.moveTo(r[i], r[i + 1]); g.closePath(); };
  const mine = layer((g) => { for (const b of buildings) { g.beginPath(); trace(g, b[5]); g.fill(); } }).getImageData(0, 0, w, h).data;
  el.width = w; el.height = h; const g = el.getContext("2d")!, ground = layer((q) => { q.fillStyle = LOOK.ground; q.fillRect(-1e5, -1e5, 2e5, 2e5); for (const [list, c] of [[road, LOOK.road], [water, LOOK.water]] as const) { q.fillStyle = c; for (const p of list) { q.beginPath(); for (const r of p) trace(q, r); q.fill("evenodd"); } } });
  const img = ground.getImageData(0, 0, w, h), rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), tone = { both: rgb(LOOK.both), lost: rgb(LOOK.lost), extra: rgb(LOOK.extra) };
  const real = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && (mask[y * line + (x >> 3)] >> (7 - (x & 7))) & 1, home = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mine[(y * w + x) * 4 + 3] > 127;
  const close = (f: (x: number, y: number) => unknown, x: number, y: number) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (f(x + i, y + j)) return true; return false; }; // cho lệch mép 1 m như số liệu
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = real(x, y), b = home(x, y), c = a && b ? tone.both : a ? (close(home, x, y) ? tone.both : tone.lost) : b ? (close(real, x, y) ? tone.both : tone.extra) : null;
    if (c) img.data.set(c, (y * w + x) * 4);
  }
  g.putImageData(img, 0, 0);
}
