"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TEAM_COLORS, hazardText, num, placeNames, useJson, waiting } from "@/lib/data";
import { type Track, buildTracks, impactOf, planOptions, poseAt } from "@/lib/sim";
import type { Epoch, Graph, Plan, Run, RunSummary, TraceStep } from "@/lib/types";
import { meeting } from "@/lib/hubs";
import { LineChart, PlanCloud } from "./charts";
import { RoadCard, Status, VehicleBadge } from "./ui";

const SimMap = dynamic(() => import("./SimMap"), { ssr: false, loading: () => <div className="mapwrap" /> });

const EVENT_S = 5, S_PER_MIN = 0.9; // giây trên màn hình ở tốc độ 1×
type Obj = [number, number, number];
type Phase = "event" | "search" | "drive";

export default function Simulation({ id }: { id?: string }) {
  const list = useJson<RunSummary[]>("/api/runs");
  const runId = id ?? list.data?.[0]?.id;
  const run = useJson<Run>(runId ? `/api/runs/${encodeURIComponent(runId)}` : null);
  const graph = useJson<Graph>(run.data ? `/api/graphs/${run.data.graph}` : null);
  const error = list.error ?? run.error ?? graph.error;
  if (list.data?.length === 0) return <p className="status">Chưa có tình huống nào. Chạy lệnh <b>plan</b> trong README để tạo.</p>;
  if (!run.data || !graph.data) return <Status error={error} what="tình huống" />;
  return <Player key={run.data.id} run={run.data} graph={graph.data} list={list.data ?? []} />;
}

const epochName = (e: Epoch, i: number) => (i === 0 ? "Ban đầu" : e.source === "uav" ? "Ảnh UAV mới" : `Sự cố phút ${e.t}`);

function Player({ run, graph, list }: { run: Run; graph: Graph; list: RunSummary[] }) {
  const router = useRouter();
  const [ei, setEi] = useState(0);
  const [pick, setPick] = useState<number | Plan>(0); // số thứ tự lựa chọn gợi ý, hoặc một phương án tự chọn
  const [team, setTeam] = useState<number | null>(null);
  const [edge, setEdge] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [pos, setPos] = useState(0); // giây trong tình huống hiện tại; bản chính xác nằm ở posRef
  const posRef = useRef(0), minute = useRef(0), frame = useRef<(() => void) | null>(null);

  const epoch = run.epochs[ei], prev = ei ? run.epochs[ei - 1] : undefined;
  const result = epoch.algorithms[run.algorithms[0]], trace = result.trace;
  const real = run.sites.filter((s) => s.source !== "handover").length, remaining = real - Object.keys(epoch.done).filter((s) => +s < real).length, next = run.epochs[ei + 1] as Epoch | undefined;
  const places = useMemo(() => placeNames(run, graph), [run, graph]);
  const spots = useMemo(() => meeting(run, epoch, places), [run, epoch, places]);
  const options = useMemo(() => planOptions(result.plans, remaining), [result, remaining]);
  const plan = typeof pick === "number" ? options[pick].plan : pick;
  const tracks = useMemo(() => buildTracks(run, graph, epoch, plan), [run, graph, epoch, plan]);
  const oldTracks = useMemo(
    () => (prev ? buildTracks(run, graph, prev, prev.algorithms[run.algorithms[0]].plans[0]) : null), [run, graph, prev]);

  // Các mốc sau được tính theo phương án Cứu nhiều nhất, nên chỉ phương án đó mới chạy nối sang sự cố kế tiếp.
  const chained = !!next && pick === 0, searchS = ei ? 6 : 9;
  const a = prev ? EVENT_S : 0, b = a + (trace ? searchS : 0);
  const longest = chained ? next.t - epoch.t : Math.max(...tracks.map((t) => t.time)), end = b + longest * S_PER_MIN;
  const phase: Phase = pos < a ? "event" : pos < b ? "search" : "drive";
  const t = Math.max(0, (pos - b) / S_PER_MIN), over = pos >= end;

  const seek = useCallback((s: number) => {
    posRef.current = s;
    minute.current = Math.max(0, (s - b) / S_PER_MIN);
    setPos(s);
    frame.current?.();
  }, [b]);
  const goEpoch = (i: number) => {
    setEi(i); setPick(0); setEdge(null);
    posRef.current = 0; minute.current = 0; setPos(0); setPlaying(true);
  };

  const finish = useRef(() => {});
  finish.current = () => { if (chained) goEpoch(ei + 1); else setPlaying(false); };

  useEffect(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true); }, []);
  useEffect(() => {
    if (!playing) return;
    let id = 0, last = performance.now(), shown = 0;
    const loop = (now: number) => {
      // Tab bị ẩn thì trình duyệt ngừng gọi; giới hạn bước để không nhảy cóc khi quay lại.
      const s = Math.min(end, posRef.current + (Math.min(now - last, 100) / 1000) * speed);
      const crossed = (posRef.current < a && s >= a) || (posRef.current < b && s >= b);
      last = now; posRef.current = s; minute.current = Math.max(0, (s - b) / S_PER_MIN);
      frame.current?.();
      if (crossed || s >= end || now - shown > 100) { shown = now; setPos(s); }
      if (s >= end) finish.current(); else id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, a, b, end, ei]); // ei: hai mốc liền nhau có thể dài bằng nhau

  const choose = (p: number | Plan) => { setPick(p); seek(b); setPlaying(true); };
  const onEdge = useCallback((i: number) => setEdge(i), []);
  const onTeam = useCallback((k: number) => setTeam((c) => (c === k ? null : k)), []);

  const iter = trace ? Math.min(trace.length - 1, Math.floor(((pos - a) / searchS) * trace.length)) : 0;
  const best = useMemo(() => {
    for (let i = Math.max(iter, 0); trace && i >= 0; i--) if (trace[i].best) return trace[i].best;
  }, [trace, iter]);
  const searching = phase === "search";
  const stages: [Phase, string, number][] = [
    ...(prev ? [["event", "Sự cố", 0] as [Phase, string, number]] : []),
    ...(trace ? [["search", "Tìm phương án", a] as [Phase, string, number]] : []),
    ["drive", ei ? "Các đội đi tiếp" : "Các đội lên đường", b],
  ];
  const info = edge != null ? epoch.edges[edge] : undefined;

  return (
    <>
      <div className="simhead noprint">
        <label className="scenario"><span>Tình huống</span>
          <select value={run.id} onChange={(e) => router.push(`/runs/${e.target.value}`)}>
            {(list.length ? list : [run]).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select></label>
        <ol className="steps" aria-label="Diễn biến">
          {run.epochs.map((e, i) => (
            <li key={i}><button aria-current={i === ei ? "step" : undefined} onClick={() => goEpoch(i)}>{epochName(e, i)}</button></li>
          ))}
        </ol>
      </div>
      <div className="sim">
        <div className="stage noprint">
          <SimMap graph={graph} run={run} epoch={epoch} phase={phase} tracks={phase === "event" && oldTracks ? oldTracks : tracks}
            places={places} frozen={phase === "event" && prev ? epoch.t - prev.t : 0}
            best={searching ? best : undefined} tried={searching ? trace?.[iter].tried : undefined}
            team={team} minute={minute} frame={frame} onEdge={onEdge} onTeam={onTeam} />
          <div className="player">
            <button className="play" onClick={() => { if (over && chained) return goEpoch(ei + 1); if (over) seek(b); setPlaying(over || !playing); }}
              aria-label={playing ? "Tạm dừng" : over && !chained ? "Xem lại" : "Phát"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{playing ? <path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" />
                : over && !chained ? <path d="M12 5V1.500L6.500 6 12 10.500V7a5.500 5.500 0 11-5.500 5.500h-2A7.500 7.500 0 1012 5z" /> : <path d="M8 4.500v15l12-7.500z" />}</svg>
            </button>
            <div className="scrub">
              <div className="stages">{stages.map(([p, name, at]) => (
                <button key={p} aria-pressed={phase === p} onClick={() => { seek(at); setPlaying(true); }}>{name}</button>))}</div>
              <input type="range" min={0} max={end} step={0.05} value={pos} aria-label="Tua"
                style={{ "--done": `${(pos / end) * 100}%` } as React.CSSProperties}
                onChange={(e) => { setPlaying(false); seek(+e.target.value); }} />
            </div>
            <div className="seg" role="group" aria-label="Tốc độ">
              {[1, 2, 4].map((v) => <button key={v} aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v}×</button>)}
            </div>
          </div>
        </div>
        <aside className="side noprint">
          {info && <RoadCard run={run} edge={graph.edges[edge!]} info={info} onClose={() => setEdge(null)} />}
          {phase === "event" && prev && <EventPanel run={run} prev={prev} now={epoch} />}
          {searching && trace && <SearchPanel sites={remaining} epoch={epoch} trace={trace} iter={Math.max(iter, 0)} compare={ei > 0} />}
          {phase === "drive" && <>
            <DrivePanel run={run} epoch={epoch} places={spots} tracks={tracks} t={Math.min(t, longest)} left={plan.obj[2]} most={pick === 0} team={team} onTeam={onTeam} />
            {over && next && !chained && <button className="next" onClick={() => goEpoch(ei + 1)}>Quay về phương án cứu nhiều nhất, tới sự cố kế tiếp</button>}
            {over && !next && run.epochs.length > 1 && <button className="next" onClick={() => goEpoch(0)}>Đã hết diễn biến. Xem lại từ đầu</button>}
            {options.length > 1 && <section className="panel">
              <h2>Chọn cách phân công</h2>
              <div className="choices" role="group" aria-label="Cách phân công">
                {options.map((o, i) => <button key={o.name} aria-pressed={pick === i} onClick={() => choose(i)}>{o.name}
                  <small>{remaining - o.plan.obj[2]} điểm, tổng {num(o.plan.obj[0], 0)} phút</small></button>)}
              </div>
              {next && <p className="muted">Các sự cố sau được tính tiếp theo phương án cứu nhiều nhất.</p>}
              <details><summary>Xem cả {result.plans.length} phương án</summary>
                <PlanCloud points={result.plans.map((p) => p.obj)} domain={result.plans.map((p) => p.obj)} sites={remaining}
                  selected={result.plans.indexOf(plan)} onSelect={(i) => choose(result.plans[i])} />
              </details>
              <button className="btn" onClick={() => window.print()}>In lịch trình các đội</button>
            </section>}
          </>}
        </aside>
        <Itineraries run={run} graph={graph} places={spots} epoch={epoch} tracks={tracks} />
      </div>
    </>
  );
}

function EventPanel({ run, prev, now }: { run: Run; prev: Epoch; now: Epoch }) {
  const x = useMemo(() => impactOf(run, prev, now), [run, prev, now]);
  return (
    <section className="panel alert" role="status">
      <h2>{now.source === "uav" ? "Ảnh UAV vừa gửi về" : `Sự cố ở phút ${now.t}`}</h2>
      <ul className="big">
        {x.closed > 0 && <li><b>{x.closed}</b> đoạn đường vừa bị chặn với một số xe hoặc mọi xe</li>}
        {x.opened > 0 && <li className="good"><b>{x.opened}</b> đoạn đường thông trở lại</li>}
        {x.closed + x.opened === 0 && <li>Không đoạn đường nào đổi khả năng đi lại</li>}
      </ul>
      <p>{x.teams.length ? `Tuyến cũ của ${x.teams.map((k) => run.vehicles[run.teams[k].vehicle].toLowerCase()).join(", ")} bị chặn ở phía trước.` : "Phần tuyến còn lại của các đội vẫn đi được."} Hệ thống lập lại kế hoạch cho mọi đội.</p>
      <p className="muted">Mỗi đội làm nốt việc đang dở rồi đi tiếp từ chỗ đang đứng.</p>
    </section>
  );
}

const dominated = (a: Obj, all: Obj[]) =>
  all.some((b) => b !== a && b[0] <= a[0] && b[1] <= a[1] && b[2] <= a[2] && (b[0] < a[0] || b[1] < a[1] || b[2] < a[2]));

function SearchPanel({ sites, epoch, trace, iter, compare }: { sites: number; epoch: Epoch; trace: TraceStep[]; iter: number; compare: boolean }) {
  const all = useMemo(() => trace.flatMap((s) => s.found), [trace]);
  const [front, old] = useMemo(() => {
    const seen = trace.slice(0, iter + 1).flatMap((s) => s.found);
    const keep = seen.filter((o) => !dominated(o, seen)), set = new Set(keep);
    return [keep, seen.filter((o) => !set.has(o))];
  }, [trace, iter]);
  const warm = epoch.algorithms.mmas_warm?.history.hv, plain = epoch.algorithms.mmas_plain?.history.hv;
  const top = warm && plain ? Math.max(...warm, ...plain) : 1;
  const pct = (v: number[]) => v.map((x) => (x / top) * 100);
  return (
    <section className="panel">
      <h2>Đàn kiến đang tìm phương án</h2>
      <p><b>Vòng {iter}/{trace.length - 1}</b>, đang giữ {front.length} phương án tốt.</p>
      <PlanCloud points={front} faded={old} domain={all} sites={sites} />
      {compare && warm && plain && <>
        <h3>Kế thừa kế hoạch cũ hay tính lại từ đầu?</h3>
        <LineChart upto={iter} height={160} xLabel="Vòng lặp" unit="%" series={[
          { name: "Kế thừa", color: "#257de0", values: pct(warm) }, { name: "Từ đầu", color: "#f47230", values: pct(plain) }]} />
      </>}
      <p className="muted">Trên bản đồ, nét đứt là tuyến đang thử, nét liền là phương án tốt nhất lúc này.</p>
    </section>
  );
}

function DrivePanel({ run, epoch, places, tracks, t, left, most, team, onTeam }: {
  run: Run; epoch: Epoch; places: string[]; tracks: Track[]; t: number; left: number; most: boolean; team: number | null; onTeam: (k: number) => void;
}) {
  const poses = tracks.map((tr) => poseAt(tr, t)), sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const slot = (i?: number) => i != null && run.sites[i].source === "handover", wait = waiting(epoch), past = tracks.flatMap((tr, k) => tr.stops.slice(0, poses[k].served));
  const total = sum(run.sites.map((s) => s.people)), taken = sum(past.map((s) => (s.site != null && !slot(s.site) ? s.took : 0)));
  const saved = total - sum(wait.filter((_, i) => !slot(i))) + taken, shore = sum(wait.filter((_, i) => slot(i))) - sum(past.map((s) => (s.handover != null || slot(s.site) ? s.took : 0)));
  const home = saved - shore - sum(poses.map((p) => p.load)), moving = (epoch.guides ?? []).filter((g, i) => g.p?.length && (g.t ?? 0) > t && wait[i]).length, stay = (epoch.guides ?? []).filter((g, i) => g.why && wait[i] && !past.some((s) => s.site === i)).length;
  return (
    <section className="panel">
      <div className="counter">
        <div><b>{saved}</b><span>/{total} người đã được đón</span></div>
        <div><span>phút </span><b>{num(epoch.t + t, 0)}</b></div>
      </div>
      <div className="bar"><i style={{ width: `${(saved / total) * 100}%` }} /></div>
      <p className="muted">Trong đó {home} người đã về tới căn cứ{shore > 0 && `, ${shore} người đang chờ xe ở điểm tập kết`}.</p>
      {moving > 0 && <p>{moving} nhóm đang đi bộ theo lối an toàn tới điểm tập kết được chỉ định.</p>}
      {stay > 0 && <p>{stay} nhóm được dặn ở yên tại chỗ vì không có lối đi bộ an toàn, đội cứu hộ tới tận nơi đón.</p>}
      {left > 0 && <p className="warn">{left} điểm {most ? "chưa xếp được đội nào, do đường bị chặn hoặc thiếu thời gian, nhiên liệu" : "bị bỏ lại trong phương án này"}.</p>}
      <ul className="teams">
        {tracks.map((tr, k) => {
          const { seg, finished, load } = poses[k], seats = run.teams[k].seats, at = seg?.site, boat = run.teams[k].vehicle === "boat", back = tr.stops.length > 0 && tr.stops[tr.stops.length - 1].site == null, where = at == null ? "" : places[at];
          const doing = finished ? (back ? (boat ? "Đã xong việc, chờ ở điểm tập kết" : "Đã về căn cứ") : load ? "Đang giữ người trên xe, chưa có lối về" : "Không được giao điểm nào, đứng chờ")
            : seg!.kind === "launch" ? "Đang hạ hoặc kéo xuồng ở mép nước" : seg!.kind === "wait" ? `Chờ người tới ${where}` : seg!.kind === "drop" ? `Đang đưa người lên ${where}`
            : seg!.tow ? `Xe kéo đang chở xuồng${at == null ? " ra mép nước" : `, để tới ${where}`}` : seg!.kind === "home" && at != null ? `Đang đưa ${load} người tới ${where}` : seg!.kind === "home" ? (load ? `Đang đưa ${load} người về căn cứ` : "Đang về căn cứ") : at == null ? "Đang tìm chỗ dừng"
            : seg!.kind === "go" ? `${seg!.again ? "Quay lại đón tiếp ở" : "Đang tới"} ${places[at]}` : `Đang cứu người ở ${places[at]}`;
          return (
            <li key={k}>
              <button aria-pressed={team === k} onClick={() => onTeam(k)}>
                <VehicleBadge vehicle={run.teams[k].vehicle} k={k} />
                <span className="who"><b>{run.vehicles[run.teams[k].vehicle]}</b>
                  <span>{doing}</span>
                  <span className="bar"><i style={{ width: `${(load / seats) * 100}%`, background: TEAM_COLORS[k] }} /></span></span>
                <span className="count">{load}/{seats} chỗ</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted">Hết chỗ thì xe về căn cứ trả người rồi đi tiếp. Xuồng chỉ chạy trên nước và trả người ở điểm tập kết. Bấm vào một đội để chỉ xem tuyến của đội đó.</p>
    </section>
  );
}

const clock = (min: number) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, "0")}`;

/** Lịch trình chi tiết, chỉ hiện khi in. */
function Itineraries({ run, graph, places, epoch, tracks }: { run: Run; graph: Graph; places: string[]; epoch: Epoch; tracks: Track[] }) {
  return (
    <div className="printonly">
      <h1>{run.title}</h1><p>Giờ tính từ lúc bắt đầu chiến dịch, theo tình hình ở phút {epoch.t}. Gợi ý từ mô hình mô phỏng; người chỉ huy quyết định cuối cùng.</p>
      {tracks.map((tr, k) => {
        const v = run.teams[k].vehicle;
        return (
          <section key={k}><h2>Đội {run.teams[k].id}, {run.vehicles[v].toLowerCase()}: {new Set(tr.stops.flatMap((s) => (s.site == null || run.sites[s.site].source === "handover" ? [] : s.site))).size} điểm, {tr.stops.reduce((n, s) => n + Math.max(s.took, 0), 0)} người, {run.teams[k].seats} chỗ</h2>
            <ol>{tr.stops.map((s, i) => {
              if (s.launch) return <li key={i}>{clock(epoch.t + s.arrive)} {s.launch === "down" ? "xe kéo tới mép nước, hạ xuồng" : "đưa xuồng lên xe kéo"}</li>;
              if (s.handover != null) return <li key={i}>{clock(epoch.t + s.arrive)} tới {places[s.handover]}, đưa {-s.took} người lên bờ chờ xe</li>;
              if (s.site == null) return <li key={i}>{clock(epoch.t + s.arrive)} về căn cứ{s.took < 0 && `, trả ${-s.took} người`}</li>;
              const care = new Set(s.leg.p.flatMap((c) => {
                const id = Math.abs(c) - 1, x = epoch.edges[id];
                return x?.s[v] === "CONDITIONAL" && Object.keys(x.h).length ? [`${graph.edges[id].name || "đường không tên"} (${hazardText(x.h).toLowerCase()})`] : [];
              }));
              return <li key={i}>{s.leg.p.length ? `${clock(epoch.t + s.arrive)} tới` : "Đang cứu dở ở"} {places[s.site]} ({run.sites[s.site].id}), đón {s.took} người{care.size > 0 && `. Chú ý ${[...care].slice(0, 2).join(", ")}`}</li>;
            })}</ol></section>
        );
      })}
    </div>
  );
}
