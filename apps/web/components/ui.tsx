"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { vehicleSvg } from "@/lib/vehicles";
import { TEAM_COLORS, STATE, hazardText, num } from "@/lib/data";
import type { EdgeInfo, GraphEdge, Run } from "@/lib/types";

export function Status({ error, what = "dữ liệu" }: { error?: string; what?: string }) {
  if (!error) return <p className="status" role="status">Đang tải {what}…</p>;
  return <p className="status error" role="alert">{error}. {process.env.NEXT_PUBLIC_STATIC ? "Hãy tải lại trang." : "Kiểm tra API đã chạy ở cổng 8000 chưa, rồi tải lại trang."}</p>;
}

export function TopNav() {
  const path = usePathname();
  const on = (p: string) => (p === "/" ? path === "/" || path.startsWith("/runs") : path.startsWith(p));
  return (
    <nav aria-label="Chính">
      {[["/", "Mô phỏng"], ["/mission", "Nhiệm vụ 3D"], ["/command", "Chỉ huy"], ["/areas", "Địa bàn"], ["/uav", "Ảnh UAV"], ["/report", "Kết quả nghiên cứu"]].map(([p, t]) => (
        <Link key={p} href={p} aria-current={on(p) ? "page" : undefined}>{t}</Link>
      ))}
    </nav>
  );
}

export const VehicleIcon = ({ vehicle }: { vehicle: string }) => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: vehicleSvg(vehicle) }} />;

export function VehicleBadge({ vehicle, k }: { vehicle: string; k: number }) {
  return <span className="badge" style={{ color: TEAM_COLORS[k], borderColor: TEAM_COLORS[k] }}
    dangerouslySetInnerHTML={{ __html: vehicleSvg(vehicle) }} />;
}

/** Vì sao một đoạn đường bị chặn: kết luận cho từng loại xe, luật đã dùng để trong phần mở rộng. */
export function RoadCard({ run, edge, info, onClose }: { run: Run; edge: GraphEdge; info: EdgeInfo; onClose: () => void }) {
  return (
    <section className="panel" aria-label="Tình trạng đoạn đường">
      <div className="cardhead"><h2>{edge.name || "Đường không tên"}</h2><button className="btn" onClick={onClose}>Đóng</button></div>
      <p>{hazardText(info.h) || "Không có nguy cơ, nhưng đường không phù hợp với một số xe"}.</p>
      <ul className="verdicts">
        {Object.entries(info.s).map(([v, s]) => <li key={v}><span>{run.vehicles[v]}</span><span className={`state ${s}`}>{STATE[s]}</span></li>)}
      </ul>
      <details>
        <summary>Hệ chuyên gia kết luận thế nào?</summary>
        {Object.entries(info.why).map(([v, rules]) => rules.length > 0 && (
          <div key={v}><b>{run.vehicles[v]}</b>
            <ul>{rules.map((r) => <li key={r.id}>{r.name}<code>{r.because.join(" và ")}</code></li>)}</ul></div>
        ))}
        <p className="muted">Rộng khoảng {num(edge.width)} m, dốc {num(edge.slope * 100)}%.</p>
      </details>
    </section>
  );
}
