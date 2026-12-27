"use client";
import { use, useEffect, useState } from "react";
import { LineChart } from "@/components/charts";
import { EpochPicker, MapView, RunHeader, Status, TeamTable, useRun } from "@/components/ui";
import { ALGO, BRANCH, num } from "@/lib/data";

const COLORS = ["#257de0", "#f47230", "#00b894"];

export default function Replay({ params }: { params: Promise<{ id: string }> }) {
  const { run, graph, error } = useRun(decodeURIComponent(use(params).id));
  const [ei, setEpoch] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [before, setBefore] = useState(false);
  const [team, setTeam] = useState<number | null>(null);
  const last = (run?.epochs.length ?? 1) - 1;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => (ei < last ? setEpoch(ei + 1) : setPlaying(false)), 2500);
    return () => clearTimeout(t);
  }, [playing, ei, last]);
  if (!run || !graph) return <Status error={error} what="lần chạy" />;
  const main = run.algorithms[0], epoch = run.epochs[ei], prev = run.epochs[Math.max(ei - 1, 0)];
  const shown = before && ei ? prev : epoch;
  const res = epoch.algorithms[main];
  // Màu gắn với thuật toán, không gắn với thứ hạng.
  const series = run.algorithms.slice(0, 3).map((a, i) => ({ name: ALGO[a], color: COLORS[i], values: epoch.algorithms[a].history.hv }));
  return (
    <>
      <RunHeader run={run} />
      <div className="controls">
        <button className="btn" onClick={() => { if (ei === last) setEpoch(0); setPlaying(!playing); }}>{playing ? "Tạm dừng" : "Phát"}</button>
        <EpochPicker run={run} value={ei} onChange={(i) => { setPlaying(false); setEpoch(i); }} />
        <div className="seg" role="group" aria-label="Trước hoặc sau sự cố">
          <button aria-pressed={before} disabled={!ei} onClick={() => setBefore(true)}>Trước sự cố</button>
          <button aria-pressed={!before} onClick={() => setBefore(false)}>Sau sự cố</button>
        </div>
      </div>
      <div className="split">
        <MapView graph={graph} run={run} epoch={shown} plan={shown.algorithms[main].plans[0]} team={team} />
        <div className="stack">
          <section className="panel">
            <h2>{epoch.label}, phút {epoch.t}</h2>
            <dl className="facts">
              <dt>Đoạn đường đổi tình trạng</dt><dd>{epoch.changed}</dd>
              {ei > 0 && <><dt>Cặp chi phí phải tính lại</dt><dd>{epoch.dirty_pairs} trên {epoch.total_pairs}, mất {num(epoch.oracle_ms, 0)} ms</dd>
                <dt>Xử lý kế hoạch cũ</dt><dd>{BRANCH[res.info.branch ?? "scratch"]}</dd></>}
              {res.info.gamma_mean != null && <><dt>Cường độ reset trung bình</dt><dd>γ = {num(res.info.gamma_mean, 2)}</dd></>}
              <dt>Thời gian tối ưu</dt><dd>{num(res.ms, 0)} ms</dd>
            </dl>
          </section>
          <section className="panel">
            <h2>Chất lượng tập phương án theo vòng lặp</h2>
            <LineChart series={series} xLabel="Vòng lặp" yLabel="Hypervolume, cao hơn là tốt hơn" />
          </section>
          <section className="panel">
            <h2>Kế hoạch cân bằng {before && ei ? "trước" : "sau"} sự cố</h2>
            <TeamTable run={run} epoch={shown} plan={shown.algorithms[main].plans[0]} team={team} onTeam={setTeam} />
          </section>
        </div>
      </div>
    </>
  );
}
