"use client";
import { useCallback, useState } from "react";
import { MapView, Status } from "@/components/ui";
import { dataUrl, num, useJson } from "@/lib/data";
import type { Graph, Observations } from "@/lib/types";

const NAME: Record<string, string> = { person: "người", car: "ô tô", truck: "xe tải", bus: "xe buýt", motorcycle: "xe máy", boat: "thuyền" };

export default function Uav() {
  const { data, error } = useJson<Observations>("/api/uav");
  const graph = useJson<Graph>(data?.graph ? `/api/graphs/${data.graph}` : null);
  const [i, setI] = useState(0);
  const [missing, setMissing] = useState(false);
  const pick = useCallback((k: number) => setI(k), []);
  if (!data) return <Status error={error} what="ảnh UAV" />;
  if (!data.images?.length) return <div><h1>Ảnh UAV</h1><p className="lead">Chưa có kết quả nhận diện. Chạy lệnh <b>uav</b> với một thư mục ảnh để tạo.</p></div>;
  const img = data.images[i];
  return (
    <div className="stack">
      <div>
        <h1>Từ ảnh UAV tới mạng đường</h1>
        <p className="lead">{data.model ?? "YOLOv8"} tìm phương tiện và người trên ảnh. Phương tiện trên lòng đường thành mức vật cản để hệ chuyên gia xét;
          người thành điểm nghi có nạn nhân. {img.pose.simulated && "Vị trí chụp là mô phỏng, vì bộ ảnh công khai không công bố tọa độ."} {data.source}</p>
      </div>
      <div className="seg" role="group" aria-label="Chọn ảnh">
        {data.images.map((m, k) => <button key={m.file} aria-pressed={k === i} onClick={() => setI(k)}>Ảnh {k + 1}</button>)}
      </div>
      <div className="split">
        <section className="panel">
          <div className="uavimg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl(`/api/uav/images/${img.file}`)} alt={`Ảnh UAV ${i + 1}`} hidden={missing} onError={() => setMissing(true)} />
            {missing && <p className="lead">Ảnh gốc không nằm trong repo. Chạy <b>python scripts/fetch_uav_images.py</b> để tải về; kết quả nhận diện vẫn xem được ở bảng dưới.</p>}
            <svg style={missing ? { display: "none" } : undefined} viewBox={`0 0 ${img.width} ${img.height}`} aria-hidden="true">
              {img.detections.map((d, k) => (
                <rect key={k} x={d.bbox[0]} y={d.bbox[1]} width={d.bbox[2] - d.bbox[0]} height={d.bbox[3] - d.bbox[1]}
                  fill="none" stroke={d.cls === "person" ? "#ffd400" : "#ff3b30"} strokeWidth={img.width / 350} />
              ))}
            </svg>
          </div>
          <table>
            <thead><tr><th>Phát hiện</th><th>Độ tin cậy</th><th>Gắn vào</th></tr></thead>
            <tbody>
              {img.detections.length === 0 && <tr><td colSpan={3}>Không phát hiện người hay phương tiện.</td></tr>}
              {img.detections.map((d, k) => (
                <tr key={k}><td>{NAME[d.cls] ?? d.cls}</td><td>{num(d.conf * 100, 0)}%</td>
                  <td>{d.edge != null ? `Đoạn đường ${d.edge}, vật cản ${num((data.obstruction?.[d.edge] ?? 0) * 100, 0)}%`
                    : d.node != null ? `Điểm nghi có nạn nhân, nút ${d.node}` : "Ngoài lòng đường, bỏ qua"}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        {graph.data ? <MapView graph={graph.data} uav={data.images} onUav={pick} /> : <Status error={graph.error} what="bản đồ" />}
      </div>
    </div>
  );
}
