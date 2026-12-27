"use client";
import { use, useMemo, useState } from "react";
import { EpochPicker, MapView, RunHeader, Status, useRun } from "@/components/ui";
import { TEAM_COLORS, hazardText, num, schedule } from "@/lib/data";
import type { Epoch, Graph, Plan, Run } from "@/lib/types";

/** Bốn lựa chọn dễ hiểu rút ra từ tập Pareto. */
function options(plans: Plan[], sites: number) {
  const min = (f: (p: Plan) => number[], from = plans) =>
    from.reduce((a, b) => { const x = f(a), y = f(b); const i = x.findIndex((v, j) => v !== y[j]); return i >= 0 && y[i] < x[i] ? b : a; });
  const most = Math.min(...plans.map((p) => p.obj[2]));
  // "Nhanh" và "an toàn" chỉ có nghĩa khi vẫn phục vụ ít nhất 80% số điểm mà phương án đầy đủ làm được.
  const enough = plans.filter((p) => sites - p.obj[2] >= 0.8 * (sites - most));
  return [
    { name: "Cân bằng", why: "Dung hòa cả ba tiêu chí", plan: plans[0] },
    { name: "Cứu nhiều điểm nhất", why: "Bỏ lại ít điểm nhất có thể", plan: min((p) => [p.obj[2], p.obj[0]]) },
    { name: "Nhanh nhất", why: "Tổng thời gian ngắn, vẫn giữ từ 80% số điểm", plan: min((p) => [p.obj[0]], enough) },
    { name: "Ít rủi ro nhất", why: "Tránh đoạn nguy hiểm, vẫn giữ từ 80% số điểm", plan: min((p) => [p.obj[1]], enough) },
  ];
}

function warnings(graph: Graph, epoch: Epoch, vehicle: string, path: number[]): string[] {
  const seen = new Map<string, number>();
  for (const c of path) {
    const id = Math.abs(c) - 1, info = epoch.edges[id];
    if (info?.s[vehicle] !== "CONDITIONAL" || !Object.keys(info.h).length) continue;
    const key = `${graph.edges[id].name || "đường không tên"}: ${hazardText(info.h).toLowerCase()}`;
    seen.set(key, (seen.get(key) ?? 0) + graph.edges[id].len);
  }
  return [...seen].sort((a, b) => b[1] - a[1]).map(([k, m]) => `${k}, dài ${num(m, 0)} m`);
}

function clock(min: number) {
  const m = Math.round(min);
  return `+${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

function TeamCard({ run, graph, epoch, plan, k }: { run: Run; graph: Graph; epoch: Epoch; plan: Plan; k: number }) {
  const t = schedule(run, epoch, plan)[k], team = run.teams[k];
  return (
    <section className="panel teamcard">
      <h2><i style={{ background: TEAM_COLORS[k] }} />Đội {team.id}, {run.vehicles[team.vehicle].toLowerCase()}</h2>
      {t.stops.length === 0 ? <p>Đội này ở lại căn cứ trong phương án đang chọn.</p> : <>
        <p>{t.stops.length} điểm, {t.people} người, xong sau {num(t.time, 0)} phút (giới hạn {num(team.time_budget, 0)}).</p>
        <ol className="itinerary">
          {t.stops.map((s) => (
            <li key={s.site}>
              <time>{clock(s.arrive)}</time>Tới {run.sites[s.site].id}, {run.sites[s.site].people} người, ở lại {num(run.sites[s.site].service, 0)} phút
              {run.sites[s.site].source === "uav" && " (phát hiện từ ảnh UAV)"}
              {warnings(graph, epoch, team.vehicle, s.leg.p).slice(0, 2).map((w) => <span key={w} className="warn">Chú ý {w}</span>)}
            </li>
          ))}
        </ol></>}
    </section>
  );
}

export default function Command({ params }: { params: Promise<{ id: string }> }) {
  const { run, graph, error } = useRun(decodeURIComponent(use(params).id));
  const [ei, setEpoch] = useState(0);
  const [pick, setPick] = useState(0);
  const epoch = run?.epochs[ei];
  const opts = useMemo(() => (run && epoch ? options(epoch.algorithms[run.algorithms[0]].plans, run.sites.length) : []), [run, epoch]);
  if (!run || !graph || !epoch) return <Status error={error} what="kế hoạch" />;
  const plan = opts[pick].plan;
  const served = new Set(plan.routes.flat());
  const left = run.sites.filter((_, i) => !served.has(i));
  return (
    <>
      <RunHeader run={run} />
      <div className="controls">
        <EpochPicker run={run} value={ei} onChange={setEpoch} />
        <button className="btn" onClick={() => window.print()}>In kế hoạch</button>
      </div>
      <div className="options" role="group" aria-label="Chọn phương án">
        {opts.map((o, i) => (
          <button key={o.name} aria-pressed={i === pick} onClick={() => setPick(i)}>
            <strong>{o.name}</strong><span>{o.why}</span>
            <span>{run.sites.length - o.plan.obj[2]}/{run.sites.length} điểm, {num(o.plan.obj[0], 0)} phút, rủi ro {num(o.plan.obj[1], 2)}</span>
          </button>
        ))}
      </div>
      <div className="split">
        <div className="stack">
          <MapView graph={graph} run={run} epoch={epoch} plan={plan} />
          <section className="panel">
            <h2>{left.length ? `${left.length} điểm chưa có đội nào tới` : "Mọi điểm đều có đội tới"}</h2>
            {left.length > 0 && <p>{left.map((s) => `${s.id} (${s.people} người)`).join(", ")}. Cần tăng cường lực lượng hoặc kéo dài thời gian.</p>}
          </section>
        </div>
        <div className="stack">{run.teams.map((t, k) => <TeamCard key={t.id} {...{ run, graph, epoch, plan, k }} />)}</div>
      </div>
      <p className="lead">Thời gian tính từ lúc xuất phát. Đây là gợi ý từ mô hình mô phỏng; người chỉ huy quyết định cuối cùng.</p>
    </>
  );
}
