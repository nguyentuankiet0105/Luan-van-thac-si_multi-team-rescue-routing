"use client";
import { useState } from "react";
import { LineChart } from "@/components/charts";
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
const COLORS: Record<string, string> = { mmas_warm: "#257de0", mmas_plain: "#f47230", mmas_cold: "#00b894" };

export default function ReportPage() {
  const { data, error } = useJson<Partial<Report>>("/api/report");
  const [name, setName] = useState("main");
  if (!data) return <Status error={error} what="báo cáo" />;
  const r = data as Report, suite = r.suites?.[name];
  if (!suite) return <div><h1>Thực nghiệm</h1><p className="lead">Chưa có báo cáo. Chạy lệnh <b>suite</b> rồi <b>report</b> để tạo.</p></div>;
  const cell = (p: Pair, d: number) => (p ? `${num(p[0], d)} ± ${num(p[1], d)}` : "–");
  const c = suite.config;
  return (
    <div className="stack">
      <div className="controls">
        <h1>Thực nghiệm</h1>
        <label>Bộ thí nghiệm <select value={name} onChange={(e) => setName(e.target.value)}>
          {Object.keys(r.suites).map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      <p className="lead">{c.scenarios} kịch bản ghép cặp, {c.iterations} vòng lặp mỗi mốc, đồ thị {c.scenario.graph_id}, cường độ {c.scenario.intensity}. Chỉ tính các mốc sau sự cố.</p>
      <section className="panel">
        <table>
          <thead><tr><th>Thuật toán</th><th>Hypervolume</th><th>Vòng lặp đạt 95%</th><th>Vòng lặp đạt 99%</th><th>Bỏ lại ít nhất</th><th>ms</th></tr></thead>
          <tbody>{suite.table.map((t) => (
            <tr key={t.algorithm}><td>{r.labels[t.algorithm]}</td><td>{cell(t.hv, 4)}</td><td>{cell(t.recovery95, 1)}</td><td>{cell(t.recovery99, 1)}</td><td>{cell(t.min_unserved, 2)}</td><td>{cell(t.ms, 0)}</td></tr>
          ))}</tbody>
        </table>
      </section>
      {name === "main" && r.curves && (
        <section className="panel" style={{ maxWidth: 760 }}>
          <h2>Hồi phục sau sự cố, trung bình mọi kịch bản</h2>
          <LineChart xLabel="Vòng lặp sau sự cố" yLabel="Phần trăm so với hypervolume tốt nhất" digits={1}
            series={Object.keys(COLORS).map((a) => ({ name: r.labels[a], color: COLORS[a], values: r.curves![a].map((v) => v * 100) }))} />
        </section>
      )}
      <section className="panel">
        <h2>Kiểm định Wilcoxon signed-rank</h2>
        <table>
          <thead><tr><th>So sánh</th><th>Chỉ số</th><th>Đối chứng</th><th>Phương án</th><th>Thắng / hòa / thua</th><th>p</th><th>p hiệu chỉnh Holm</th></tr></thead>
          <tbody>{(r.comparisons[name] ?? []).map((k, i) => (
            <tr key={i}><td>{r.labels[k.treatment]} so với {r.labels[k.baseline]}</td><td>{r.metrics[k.metric]}</td><td>{num(k.baseline_mean, 3)}</td><td>{num(k.treatment_mean, 3)}</td>
              <td>{k.wins} / {k.ties} / {k.losses}</td><td>{k.p < 0.001 ? "< 0,001" : num(k.p, 3)}</td><td>{k.p_holm < 0.001 ? "< 0,001" : num(k.p_holm, 3)}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}
