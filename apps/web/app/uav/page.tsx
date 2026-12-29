"use client";
import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { Status } from "@/components/ui";
import { dataUrl, num, useJson } from "@/lib/data";
import type { Graph, Observations } from "@/lib/types";

const UavMap = dynamic(() => import("@/components/UavMap"), { ssr: false, loading: () => <div className="mapwrap" /> });
const NAME: Record<string, string> = { person: "Người", car: "Ô tô", truck: "Xe tải", bus: "Xe buýt", motorcycle: "Xe máy", boat: "Thuyền" };

export default function Uav() {
  const { data, error } = useJson<Observations>("/api/uav");
  const graph = useJson<Graph>(data?.graph ? `/api/graphs/${data.graph}` : null);
  const [picked, setPicked] = useState<number>();
  const [missing, setMissing] = useState(false);
  const pick = useCallback((k: number) => setPicked(k), []);
  if (!data) return <Status error={error} what="ảnh UAV" />;
  const images = data.images ?? [];
  if (!images.length) return <p className="status">Chưa có kết quả nhận diện. Chạy lệnh <b>uav</b> trong README để tạo.</p>;
  const found = images.map((m, i) => ({ m, i })).filter(({ m }) => m.detections.length);
  const i = picked ?? (found.find(({ m }) => m.detections.some((d) => d.edge != null)) ?? found[0])?.i ?? 0, img = images[i];
  const blocked = Object.keys(data.obstruction ?? {}).length;
  return (
    <div className="stack">
      <div>
        <h1>Từ ảnh UAV tới bản đồ</h1>
        <p className="lead">YOLO tìm xe và người trên ảnh chụp từ trên cao. Xe nằm trên lòng đường được tính là vật cản, rồi hệ chuyên gia xét xem đường còn đi được không.</p>
      </div>
      <ul className="facts">
        <li><b>{images.length}</b> ảnh đã xét</li>
        <li><b>{images.reduce((n, m) => n + m.detections.length, 0)}</b> phát hiện</li>
        <li><b>{blocked}</b> đoạn đường có vật cản</li>
      </ul>
      <div className="sim">
        {graph.data ? <UavMap graph={graph.data} images={images} selected={i} onPick={pick} /> : <Status error={graph.error} what="bản đồ" />}
        <aside className="side"><section className="panel">
          <h2>Ảnh {i + 1}</h2>
            <div className={`uavimg${missing ? " noimg" : ""}`} style={{ aspectRatio: `${img.width} / ${img.height}` }}>
              {!missing && <img src={dataUrl(`/api/uav/images/${img.file}`)} alt={`Ảnh UAV ${i + 1}`} onError={() => setMissing(true)} />}
              <svg viewBox={`0 0 ${img.width} ${img.height}`} aria-hidden="true">
                {img.detections.map((d, k) => (
                  <rect key={k} x={d.bbox[0]} y={d.bbox[1]} width={d.bbox[2] - d.bbox[0]} height={d.bbox[3] - d.bbox[1]}
                    fill="#ff3b3030" stroke="#d92d20" strokeWidth={img.width / 300} />))}
              </svg>
            </div>
          <ul className="verdicts">
            {img.detections.length === 0 && <li>Không thấy xe hay người.</li>}
            {img.detections.map((d, k) => (
              <li key={k}><span>{NAME[d.cls] ?? d.cls}, chắc chắn {num(d.conf * 100, 0)}%</span>
                <span className={d.edge != null ? "state BLOCKED" : "muted"}>{d.edge != null ? "Cản đường" : d.node != null ? "Nghi có nạn nhân" : "Ngoài lòng đường"}</span></li>))}
          </ul>
          <div className="seg" role="group" aria-label="Ảnh có phát hiện">
            {found.map(({ i: k }) => <button key={k} aria-pressed={k === i} onClick={() => setPicked(k)}>Ảnh {k + 1}</button>)}
          </div>
          <p className="muted">{img.pose.simulated && "Vị trí chụp là mô phỏng. "}{missing && "Khung trên chỉ vẽ lại vị trí phát hiện, vì ảnh gốc chưa rõ giấy phép đăng lại. "}{data.source}</p>
        </section></aside>
      </div>
    </div>
  );
}
