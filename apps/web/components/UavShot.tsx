"use client";
import { useEffect, useRef } from "react";
import { dataUrl } from "@/lib/data";
import type { UavImage } from "@/lib/types";
import { CLASSES, type Live } from "@/lib/yolo";

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Vẽ đường trước, vật thể nhỏ sau để không bị che. */
const ORDER = ["water", "road_clear", "road_blocked", "building", "building_damaged", "building_destroyed", "vehicle"];

/** Ảnh UAV thật với kết quả YOLO đã lưu. */
export function UavShot({ img, plain = false }: { img: UavImage; plain?: boolean }) {
  const s = img.width / 640, items = [...img.detections].sort((a, b) => ORDER.indexOf(a.cls) - ORDER.indexOf(b.cls));
  return (
    <div className="uavimg" style={{ aspectRatio: `${img.width} / ${img.height}` }}>
      <img src={img.src ?? dataUrl(`/api/uav/images/${img.file}`)} alt={img.src ? "Ảnh UAV bạn đã thêm" : "Ảnh chụp từ UAV sau bão"} />
      {!plain && <svg viewBox={`0 0 ${img.width} ${img.height}`} aria-hidden="true">
        {items.map((d, k) => <path key={k} d={d.outline.map((r) => `M${r.join(" ")}Z`).join("")} fillRule="evenodd" fill={CLASSES[d.cls].color} fillOpacity={0.32} stroke={CLASSES[d.cls].color} strokeWidth={2 * s} strokeLinejoin="round" />)}
      </svg>}
    </div>
  );
}

/** Ảnh vừa được YOLO xử lý ngay trong trình duyệt: tô mặt nạ và vẽ khung. */
export function LiveShot({ src, live }: { src: string; live: Live | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c || !live) return;
    const { maskWidth: w, maskHeight: h, mask, detections } = live, g = c.getContext("2d")!; c.width = w; c.height = h;
    const px = g.createImageData(w, h), tone = detections.map((d) => rgb(CLASSES[d.cls].color));
    for (let i = 0; i < mask.length; i++) {
      const id = mask[i]; if (!id) continue;
      const x = i % w, edge = (x && mask[i - 1] !== id) || (x < w - 1 && mask[i + 1] !== id) || (i >= w && mask[i - w] !== id) || (i + w < mask.length && mask[i + w] !== id);
      px.data.set([...tone[id - 1], edge ? 255 : 88], i * 4);
    }
    g.putImageData(px, 0, 0);
  }, [live]);
  return <div className="uavimg"><img src={src} alt="Ảnh đang được nhận diện" />{live && <canvas ref={ref} aria-hidden="true" />}</div>;
}

export function Legend({ only }: { only?: string[] }) {
  return <ul className="yolokey">{Object.entries(CLASSES).filter(([k]) => !only || only.includes(k)).map(([k, c]) => <li key={k}><i style={{ background: c.color }} />{c.name}</li>)}</ul>;
}
