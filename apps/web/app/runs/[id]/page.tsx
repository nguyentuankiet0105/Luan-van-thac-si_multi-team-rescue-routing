"use client";
import { use, useCallback, useState } from "react";
import { ParetoChart } from "@/components/charts";
import { EdgePanel, EpochPicker, MapView, RunHeader, Status, TeamTable, useRun } from "@/components/ui";
import { ALGO } from "@/lib/data";

export default function Pareto({ params }: { params: Promise<{ id: string }> }) {
  const { run, graph, error } = useRun(decodeURIComponent(use(params).id));
  const [ei, setEpoch] = useState(0);
  const [algo, setAlgo] = useState<string>();
  const [sel, setSel] = useState(0);
  const [vehicle, setVehicle] = useState("");
  const [team, setTeam] = useState<number | null>(null);
  const [edge, setEdge] = useState<number | null>(null);
  const onEdge = useCallback((id: number) => setEdge(id), []);
  if (!run || !graph) return <Status error={error} what="lần chạy" />;
  const epoch = run.epochs[ei], name = algo ?? run.algorithms[0], res = epoch.algorithms[name];
  const plan = res.plans[Math.min(sel, res.plans.length - 1)];
  const info = edge != null ? epoch.edges[edge] : undefined;
  return (
    <>
      <RunHeader run={run} />
      <div className="controls">
        <EpochPicker run={run} value={ei} onChange={(i) => { setEpoch(i); setSel(0); }} />
        <label>Thuật toán <select value={name} onChange={(e) => { setAlgo(e.target.value); setSel(0); }}>
          {run.algorithms.map((a) => <option key={a} value={a}>{ALGO[a]}</option>)}</select></label>
        <label>Khả thông theo <select value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
          <option value="">phương tiện bị ảnh hưởng nặng nhất</option>
          {Object.entries(run.vehicles).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <div className="split">
        <MapView graph={graph} run={run} epoch={epoch} plan={plan} vehicle={vehicle || undefined} team={team} onEdge={onEdge} />
        <div className="stack">
          <section className="panel">
            <h2>{res.plans.length} phương án không trội nhau</h2>
            <ParetoChart plans={res.plans} selected={Math.min(sel, res.plans.length - 1)} onSelect={setSel} maxUnserved={run.sites.length} />
          </section>
          <section className="panel">
            <h2>Phân công của phương án đang chọn</h2>
            <TeamTable run={run} epoch={epoch} plan={plan} team={team} onTeam={setTeam} />
          </section>
          {info ? <EdgePanel run={run} edge={graph.edges[edge!]} info={info} onClose={() => setEdge(null)} />
            : <p className="lead">Bấm vào một đoạn đường tô màu để xem hệ chuyên gia đã kết luận như thế nào.</p>}
        </div>
      </div>
    </>
  );
}
