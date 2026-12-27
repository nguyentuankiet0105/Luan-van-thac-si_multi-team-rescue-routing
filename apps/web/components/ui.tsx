"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useJson, STATE, hazardText, TEAM_COLORS, num, schedule, INTENSITY } from "@/lib/data";
import type { EdgeInfo, Epoch, Graph, GraphEdge, Plan, Run } from "@/lib/types";

export const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="mapwrap" /> });

export function Status({ error, what = "dữ liệu" }: { error?: string; what?: string }) {
  if (!error) return <p className="status" role="status">Đang tải {what}…</p>;
  return <p className="status error" role="alert">{error}. {process.env.NEXT_PUBLIC_STATIC ? "Hãy tải lại trang." : "Kiểm tra API đã chạy ở cổng 8000 chưa, rồi tải lại trang."}</p>;
}

export function useRun(id: string) {
  const run = useJson<Run>(`/api/runs/${encodeURIComponent(id)}`);
  const graph = useJson<Graph>(run.data ? `/api/graphs/${run.data.graph}` : null);
  return { run: run.data, graph: graph.data, error: run.error ?? graph.error };
}

export function RunHeader({ run }: { run: Run }) {
  const path = usePathname().replace(/\/$/, "");
  const base = `/runs/${run.id}`;
  return (
    <header className="runhead">
      <div>
        <h1>{run.title}</h1>
        <p>{run.teams.length} đội, {run.sites.length} điểm, cường độ {INTENSITY[run.intensity].toLowerCase()}, seed kịch bản {run.scenario_seed}, {run.iterations} vòng lặp mỗi mốc</p>
      </div>
      <nav aria-label="Màn hình của lần chạy">
        {[["", "Phương án Pareto"], ["/replay", "Phát lại tái tối ưu"], ["/command", "Bản cho chỉ huy"]].map(([p, t]) => (
          <Link key={p} href={base + p} aria-current={path === base + p ? "page" : undefined}>{t}</Link>
        ))}
      </nav>
    </header>
  );
}

export function EpochPicker({ run, value, onChange }: { run: Run; value: number; onChange: (i: number) => void }) {
  return (
    <div className="seg" role="group" aria-label="Mốc thời gian">
      {run.epochs.map((e, i) => (
        <button key={i} aria-pressed={i === value} onClick={() => onChange(i)} title={e.label}>
          {e.t} phút{e.source === "uav" ? " · UAV" : ""}
        </button>
      ))}
    </div>
  );
}

export function TeamTable({ run, epoch, plan, team, onTeam }: {
  run: Run; epoch: Epoch; plan: Plan; team: number | null; onTeam: (k: number | null) => void;
}) {
  return (
    <table className="teams">
      <thead><tr><th>Đội</th><th>Thứ tự điểm</th><th>Phút</th><th>Nhiên liệu</th></tr></thead>
      <tbody>
        {schedule(run, epoch, plan).map((t, k) => (
          <tr key={k} aria-selected={team === k}>
            <td><button className="link" onClick={() => onTeam(team === k ? null : k)}>
              <i style={{ background: TEAM_COLORS[k] }} />{run.teams[k].id} {run.vehicles[run.teams[k].vehicle]}</button></td>
            <td>{t.stops.length ? t.stops.map((s) => run.sites[s.site].id).join(" → ") : "Không xuất phát"}</td>
            <td>{num(t.time, 0)} / {num(run.teams[k].time_budget, 0)}</td>
            <td>{num(t.fuel)} / {num(run.teams[k].fuel_budget)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EdgePanel({ run, edge, info, onClose }: { run: Run; edge: GraphEdge; info: EdgeInfo; onClose: () => void }) {
  return (
    <section className="edgepanel" aria-label="Giải thích trạng thái đoạn đường">
      <h2>{edge.name || "Đoạn đường không tên"} <button onClick={onClose} aria-label="Đóng">Đóng</button></h2>
      <p>{num(edge.len, 0)} m, rộng khoảng {num(edge.width)} m, dốc {num(edge.slope * 100)}%. {hazardText(info.h)}.</p>
      {Object.entries(info.s).map(([v, s]) => (
        <details key={v} open={s === "BLOCKED"}>
          <summary><span className={`state ${s}`}>{STATE[s]}</span> {run.vehicles[v]}</summary>
          {info.why[v]?.length ? (
            <ul>{info.why[v].map((r) => <li key={r.id}>{r.id} {r.name}<code>{r.because.join(" và ")}</code></li>)}</ul>
          ) : <p>Không luật nào kích hoạt.</p>}
        </details>
      ))}
    </section>
  );
}
