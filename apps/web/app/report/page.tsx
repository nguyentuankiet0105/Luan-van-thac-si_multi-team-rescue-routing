"use client";
import { useState } from "react";
import { PlayedLineChart } from "@/components/charts";
import FieldStudies from "@/components/FieldStudies";
import { Status } from "@/components/ui";
import { num, useJson } from "@/lib/data";

type Pair = [number, number] | null;
interface Row { algorithm: string; hv: Pair; recovery95: Pair; recovery99: Pair; min_unserved: Pair; ms: Pair }
interface Comp { metric: string; baseline: string; treatment: string; baseline_mean: number; treatment_mean: number; wins: number; ties: number; losses: number; p: number; p_holm: number }
interface Report {
  labels: Record<string, string>; metrics: Record<string, string>;
  suites: Record<string, { config: { iterations: number; scenarios: number; scenario: { graph_id: string; intensity: string; n_sites: number } }; table: Row[] }>;
  comparisons: Record<string, Comp[]>; curves?: Record<string, number[]>;
}

const SUITE: Record<string, string> = {
  main: "Bộ chính", "size-small": "Mạng đường nhỏ", "size-large": "Mạng đường lớn", "intensity-low": "Ngập nhẹ", "intensity-high": "Ngập nặng",
  reopen: "Đường mở lại dần", "budget-020": "20 vòng lặp", "budget-040": "40 vòng lặp", "budget-100": "100 vòng lặp", "budget-200": "200 vòng lặp",
  "budget-020-high": "20 vòng lặp, ngập nặng", "budget-020-large": "20 vòng lặp, mạng lớn", order: "Thứ tự khởi động ấm",
  "risk-max": "Rủi ro lấy giá trị lớn nhất", "risk-neglog": "Rủi ro theo xác suất",
};

export default function ReportPage() {
  const { data, error } = useJson<Partial<Report>>("/api/report");
  const [name, setName] = useState("main");
  if (!data) return <Status error={error} what="kết quả" />;
  const r = data as Report, main = r.suites?.main, suite = r.suites?.[name];
  if (!main || !suite) return <p className="status">Chưa có kết quả. Chạy lệnh <b>suite</b> rồi <b>report</b> trong README để tạo.</p>;
  const of = (a: string) => main.table.find((t) => t.algorithm === a)!;
  const wins = (base: string, metric: string) => r.comparisons.main.find((c) => c.treatment === "mmas_warm" && c.baseline === base && c.metric === metric);
  const warm = of("mmas_warm"), plain = of("mmas_plain"), nsga = wins("nsga2", "hv");
  const cell = (p: Pair, d: number) => (p ? `${num(p[0], d)} ± ${num(p[1], d)}` : "–");
  return (
    <div className="stack narrow">
      <div>
        <h1>Khi đường đổi, nên kế thừa kế hoạch cũ hay tính lại từ đầu?</h1>
        <p className="lead">Trung bình {main.config.scenarios} kịch bản giả lập trên mạng đường thật ở trung tâm Đà Nẵng. Kế thừa kế hoạch cũ cho phương án tốt gần như ngay lập tức.</p>
      </div>
      <div className="withside">
      {r.curves && (
        <section className="panel">
          <h2>Chất lượng phương án sau sự cố</h2>
          <PlayedLineChart xLabel="Vòng lặp sau sự cố" unit="%" digits={1} height={230} series={[
            { name: "Kế thừa (đề xuất)", color: "#257de0", values: r.curves.mmas_warm.map((v) => v * 100) },
            { name: "Từ đầu (MMAS chuẩn)", color: "#f47230", values: r.curves.mmas_plain.map((v) => v * 100) }]} />
          <p className="muted">100% là chất lượng tốt nhất mà các thuật toán đạt được ở cùng tình huống.</p>
        </section>)}
      <ul className="findings">
        {warm.recovery95 && plain.recovery95 && <li><b>{num(warm.recovery95[0], 0)} so với {num(plain.recovery95[0], 0)} vòng</b>Số vòng lặp cần để đạt lại 95% chất lượng, khi kế thừa so với khi tính từ đầu.</li>}
        {nsga && <li><b>{nsga.wins}/{nsga.wins + nsga.ties + nsga.losses} kịch bản</b>Phương pháp đề xuất cho tập phương án có điểm chất lượng cao hơn NSGA-II với cùng số vòng lặp.{nsga.p_holm >= 0.05 && " Chênh lệch này chưa đủ ý nghĩa thống kê, nhưng số điểm bỏ lại thì ít hơn rõ rệt."}</li>}
        <li><b>Nhờ giữ nghiệm cũ</b>Phần lớn lợi thế đến từ việc giữ lại các nghiệm cũ. Công thức reset pheromone theo mức ảnh hưởng chưa tốt hơn cách giữ nguyên pheromone.</li>
      </ul>
      </div>
      <details className="panel">
        <summary>Số liệu đầy đủ và kiểm định thống kê</summary>
        <p><label>Bộ thí nghiệm <select value={name} onChange={(e) => setName(e.target.value)}>
          {Object.keys(r.suites).sort((x, y) => +(y === "main") - +(x === "main")).map((s) => <option key={s} value={s}>{SUITE[s] ?? s.replace("beta-", "β = ").replace(".", ",")}</option>)}</select></label></p>
        <div className="scroll"><table>
          <thead><tr><th>Thuật toán</th><th>Hypervolume</th><th>Vòng đạt 95%</th><th>Vòng đạt 99%</th><th>Điểm bỏ lại</th><th>ms</th></tr></thead>
          <tbody>{suite.table.map((t) => (
            <tr key={t.algorithm}><td>{r.labels[t.algorithm]}</td><td>{cell(t.hv, 4)}</td><td>{cell(t.recovery95, 1)}</td><td>{cell(t.recovery99, 1)}</td><td>{cell(t.min_unserved, 2)}</td><td>{cell(t.ms, 0)}</td></tr>))}</tbody>
        </table></div>
        <h3>Kiểm định Wilcoxon signed-rank, hiệu chỉnh Holm</h3>
        <div className="scroll"><table>
          <thead><tr><th>So sánh</th><th>Chỉ số</th><th>Đối chứng</th><th>Phương án</th><th>Thắng / hòa / thua</th><th>p hiệu chỉnh</th></tr></thead>
          <tbody>{(r.comparisons[name] ?? []).map((k, i) => (
            <tr key={i}><td>{r.labels[k.treatment]} so với {r.labels[k.baseline]}</td><td>{r.metrics[k.metric]}</td><td>{num(k.baseline_mean, 3)}</td><td>{num(k.treatment_mean, 3)}</td>
              <td>{k.wins} / {k.ties} / {k.losses}</td><td>{k.p_holm < 0.001 ? "< 0,001" : num(k.p_holm, 3)}</td></tr>))}</tbody>
        </table></div>
      </details>
      <FieldStudies />
    </div>
  );
}
