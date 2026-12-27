"use client";
import Link from "next/link";
import { Status } from "@/components/ui";
import { INTENSITY, num, useJson } from "@/lib/data";
import type { RunSummary } from "@/lib/types";

const GRAPH: Record<string, string> = {
  "quangtri-small": "Nhỏ", "quangtri-medium": "Vừa", "quangtri-large": "Lớn",
};

export default function Runs() {
  const { data, error } = useJson<RunSummary[]>("/api/runs");
  if (!data) return <Status error={error} what="danh sách lần chạy" />;
  return (
    <div className="stack">
      <div>
        <h1>Các lần lập kế hoạch</h1>
        <p className="lead">Mỗi lần chạy là một tình huống thiên tai có seed cố định trên mạng đường thật quanh Đông Hà, Quảng Trị.
          Web chỉ đọc kết quả; tạo lần chạy mới bằng lệnh <b>plan</b> trong tài liệu hướng dẫn.</p>
      </div>
      <section className="panel">
        {data.length === 0 ? <p>Chưa có lần chạy nào. Chạy <b>python -m research_core.experiments.cli plan</b> để tạo.</p> : (
          <table>
            <thead><tr><th>Tình huống</th><th>Mạng đường</th><th>Cường độ</th><th>Đội</th><th>Điểm</th><th>Mốc</th><th>Phương án</th><th>Hypervolume cuối</th><th>Xem</th></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/runs/${r.id}`}>{r.title}</Link>{r.note && <><br /><small>{r.note}</small></>}</td>
                  <td>{GRAPH[r.graph] ?? r.graph}</td><td>{INTENSITY[r.intensity]}</td><td>{r.teams}</td>
                  <td>{r.sites}</td><td>{r.epochs}{r.uav && " (có UAV)"}</td><td>{r.pareto_size}</td>
                  <td>{num(r.hv[r.hv.length - 1], 3)}</td>
                  <td><Link href={`/runs/${r.id}/replay`}>Phát lại</Link> · <Link href={`/runs/${r.id}/command`}>Chỉ huy</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
