"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AreaError, cancel, makeBrief, makeField } from "@/lib/area/client";
import { dataUrl, num, placeNames } from "@/lib/data";
import { type Brief, type Field, type FieldOptions, type Metrics, START, handTo3D, lastMinute, story } from "@/lib/field";
import type { SceneData } from "@/lib/scene3d/types";
import { type Shelter, findShelters } from "@/lib/shelter";
import type { Graph, Run } from "@/lib/types";
import CommandMap from "./CommandMap";
import { VehicleBadge } from "./ui";

const EXTRA = [["heavy", "Xe hạng nặng"], ["pickup", "Bán tải"], ["motorbike", "Xe máy"], ["boat", "Xuồng"]] as const, MOST_TEAMS = 6;
type Who = "mine" | "ants";
const NONE: Shelter[] = [];

/** Phòng chỉ huy: người chơi giao điểm cho từng đội, đổi tình huống, rồi so với phương án của đàn kiến. */
export default function Command({ run: full, graph, name, area, scene }: { run: Run; graph: Graph; name: string; area?: string; scene?: SceneData }) {
  // Bỏ các chỗ dành sẵn cho bến của xuồng: mỗi lần diễn tập tự tìm bến riêng.
  const run = useMemo(() => ({ ...full, sites: full.sites.filter((s) => s.source !== "handover") }), [full]);
  const router = useRouter(), [o, setO] = useState<FieldOptions>(START), [rethink, setRethink] = useState(false);
  const [team, setTeam] = useState(0), [mine, setMine] = useState<number[][]>(() => run.teams.map(() => []));
  const [done, setDone] = useState<Partial<Record<Who, Field>>>({}), [view, setView] = useState<Who | null>(null), [busy, setBusy] = useState(""), [failed, setFailed] = useState("");
  const [minute, setMinute] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(1), [shelters, setShelters] = useState<Shelter[]>(NONE), [brief, setBrief] = useState<Brief | null>(null);
  const turn = useRef(0), field = view ? done[view] ?? null : null, end = field ? lastMinute(field) : 0;
  const first = useRef<Promise<void> | null>(null);
  useEffect(() => { let live = true; first.current = makeBrief({ graph, run }).then((b) => { if (live) setBrief(b); }, (e) => console.error(e)); return () => { live = false; turn.current++; cancel(); }; }, [graph, run]);

  // Mức cấp cứu do lõi gán có seed, hỏi một lần ngay khi mở trang để người chơi thấy trong lúc giao việc.
  const base = useMemo<Run>(() => {
    const teams = [...run.teams], minutes = run.teams.reduce((n, t) => n + t.time_budget, 0) / run.teams.length;
    for (const v of o.extra) teams.push({ id: `D${teams.length + 1}`, vehicle: v, node: run.stations[0], time_budget: minutes, fuel_budget: 0, seats: { heavy: 16, pickup: 6, motorbike: 1, boat: 6 }[v] ?? 1 });
    const names = { heavy: "Xe hạng nặng", pickup: "Bán tải", motorbike: "Xe máy", boat: "Xuồng" }, sites = run.sites.map((s, i) => ({ ...s, urgency: brief?.sites[i].urgency ?? s.urgency, deadline: brief?.sites[i].deadline ?? s.deadline }));
    return { ...run, teams, sites, vehicles: { ...names, ...run.vehicles } };
  }, [run, o.extra, brief]);
  const places = useMemo(() => placeNames(base, graph), [base, graph]), fog = o.info !== "full";
  const change = (x: Partial<FieldOptions>) => { setO({ ...o, ...x }); setDone({}); setView(null); setPlay(false); setMinute(0); if (x.extra) setMine((m) => [...run.teams, ...x.extra!].map((_, k) => m[k] ?? [])); };
  const back = () => { setView(null); setPlay(false); setMinute(0); };

  const go = async (who: Who) => {
    const me = ++turn.current, alive = () => me === turn.current; setFailed(""); setPlay(false);
    const ask = (options: FieldOptions, what: string) => { setBusy(what); return makeField({ graph, run, options }); };
    try {
      setBusy("Đang khởi động bộ tính"); await first.current; if (!alive()) return;
      const got: Partial<Record<Who, Field>> = { ...done };
      if (!got.ants) { got.ants = await ask(o, o.robust ? "Đang thử các phương án trên nhiều diễn biến" : "Đàn kiến đang lập kế hoạch"); if (!alive()) return; }
      if (who === "mine") { got.mine = await ask({ ...o, robust: false, mine, rethink }, "Đang diễn tập phương án của bạn"); if (!alive()) return; }
      for (const f of Object.values(got)) if (f) { f.run.access = run.access; f.run.fleet = run.fleet; }
      setDone(got); setView(who); setMinute(0); setPlay(true);
    } catch (e) { if (alive()) { console.error(e); setFailed(e instanceof AreaError ? e.message : "Chưa chạy được bộ tính. Hãy thử lại, hoặc tải lại trang."); } }
    if (alive()) setBusy("");
  };
  const stop = () => { turn.current++; cancel(); first.current = null; setBusy(""); };

  // Thời gian chạy: một giây thật là một phút diễn tập ở tốc độ 1×.
  useEffect(() => {
    if (!play || !field) return; let raf = 0, last = performance.now();
    const step = (t: number) => { const dt = Math.min(0.1, (t - last) / 1000); if (t - last > 32) { last = t; setMinute((m) => Math.min(end, m + dt * speed)); } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [play, field, speed, end]);
  useEffect(() => { if (play && field && minute >= end) setPlay(false); }, [play, field, minute, end]);

  const toggle = useCallback((i: number) => { if (view || busy) return; setMine((m) => { const had = m[team]?.includes(i); return m.map((r, k) => (k === team && !had ? [...r, i] : r.filter((s) => s !== i))); }); setDone((d) => ({ ants: d.ants })); }, [team, view, busy]);
  const given = mine.reduce((n, r) => n + r.length, 0), log = useMemo(() => (field ? story(field, graph, placeNames(field.run, graph)) : []), [field, graph]);
  const high = async () => {
    if (shelters.length) { setShelters(NONE); return; }
    setFailed("");
    try {
      const s = scene ?? ((await (await fetch(dataUrl("/scene3d/ham-nghi.json"))).json()) as SceneData), reach = (brief ?? (setBusy("Đang tìm nhà cao gần từng điểm"), await first.current, await makeBrief({ graph, run }))).shelters;
      const got = findShelters(s, graph, reach); setShelters(got); if (!got.length) setFailed("Không thấy nhà cao nào đi bộ tới được từ các điểm này.");
    } catch (e) { console.error(e); setFailed("Chưa tìm được nhà cao. Hãy thử lại."); } setBusy("");
  };

  return (
    <div className="stack commandroom">
      <div className="shothead"><div><h1>Phòng chỉ huy</h1><p className="lead">{name}. Bạn giao điểm cho từng đội, đàn kiến cũng làm việc đó, rồi cả hai cùng diễn tập trong một tình huống.</p></div>{area && <Link className="btn" href="/command">Về khu Hàm Nghi</Link>}</div>
      <div className="sim">
        <div className="stage">
          {!field && <p className="hint">{given ? `Đã giao ${given}/${run.sites.length} điểm. Bấm lại vào một điểm để bỏ.` : "Chọn một đội trong bảng Giao việc, rồi bấm lần lượt vào các điểm trên bản đồ theo thứ tự muốn đội đó đi."}</p>}
          <CommandMap graph={graph} run={base} places={places} field={field} minute={minute} routes={mine} team={team} foggy={fog} shelters={shelters} onSite={toggle} />
          {field && <>
            <div className="player">
              <button className="play" aria-label={play ? "Tạm dừng" : "Chạy"} onClick={() => { if (minute >= end) setMinute(0); setPlay(!play); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={play ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z"} /></svg></button>
              <div className="scrub"><input type="range" min={0} max={end} step={0.1} value={minute} aria-label="Phút diễn tập" style={{ "--done": `${(minute / end) * 100}%` } as React.CSSProperties} onChange={(e) => { setPlay(false); setMinute(+e.target.value); }} /></div>
              <b className="clock">Phút {num(minute, 0)}/{num(end, 0)}</b>
              <div className="seg" role="group" aria-label="Tốc độ">{[1, 3].map((k) => <button key={k} aria-pressed={speed === k} onClick={() => setSpeed(k)}>{k}×</button>)}</div>
            </div>
            <Log items={log} minute={minute} />
          </>}
        </div>

        <aside className="side">
          {busy ? <section className="panel" role="status"><p><b>{busy}…</b></p><p className="muted">Bộ tính chạy ngay trên máy bạn. Lần đầu mất thêm vài giây để khởi động.</p><button className="btn" onClick={stop}>Hủy</button></section>
            : field ? <Result done={done} view={view!} onView={(w) => { setView(w); setMinute(0); setPlay(true); }} onBack={back} on3D={() => { if (handTo3D(field)) router.push(`/mission/?replay=1${area ? `&area=${area}` : ""}`); else setFailed("Trình duyệt không còn chỗ để chuyển sang trang 3D."); }} onMine={given ? () => void go("mine") : undefined} />
              : <section className="panel">
                <h2>Giao việc</h2>
                <ul className="teams orders">{base.teams.map((t, k) => <li key={t.id}><button aria-pressed={team === k} onClick={() => setTeam(k)}><VehicleBadge vehicle={t.vehicle} k={k} /><span><b>{base.vehicles[t.vehicle]}</b><small>{t.seats} chỗ{mine[k]?.length ? `, đi ${mine[k].map((s) => places[s].replace(/^Đường /, "")).join(", ")}` : ", chưa có việc"}</small></span></button></li>)}</ul>
                <label className="check"><input type="checkbox" checked={rethink} onChange={(e) => { setRethink(e.target.checked); setDone({ ants: done.ants }); }} /> Khi tình hình đổi, để đàn kiến lập lại kế hoạch giúp tôi</label>
                <div className="row"><button className="btn primary big" disabled={!given} onClick={() => void go("mine")}>Diễn tập phương án của tôi</button></div>
                <div className="row"><button className="btn" onClick={() => void go("ants")}>Xem đàn kiến làm</button>{done.ants && <button className="btn" onClick={() => setMine(base.teams.map((_, k) => done.ants!.routes[k]?.filter((s) => s < run.sites.length) ?? []))}>Chép phương án đàn kiến</button>}{given > 0 && <button className="btn" onClick={() => setMine(base.teams.map(() => []))}>Xóa hết</button>}</div>
              </section>}
          {failed && <p className="error" role="alert">{failed}</p>}
          <details className="panel form" open><summary>Tình huống</summary>
            <fieldset disabled={!!busy}>
              <Pick label="Chỉ huy biết đường bị chặn nhờ đâu" value={o.info} onPick={(info) => change({ info, ...(info !== "uav" ? { find: "known" as const } : {}) })} list={[["full", "Biết hết ngay"], ["uav", "UAV báo về"], ["none", "Xe tới mới biết"]]} />
              {o.info === "uav" && <Pick label="Số UAV" value={o.uavs} onPick={(uavs) => change({ uavs })} list={[1, 2, 3, 4, 5, 6].map((n) => [n, String(n)])} />}
              {o.info === "uav" && <Pick label="Vị trí người kẹt" value={o.find} onPick={(find) => change({ find })} list={[["known", "Đã có tin báo"], ["camera", "UAV phải nhìn thấy"], ["phone", "Dò thêm điện thoại"]]} />}
              <Check on={o.urgent} set={(urgent) => change({ urgent })} text="Ưu tiên người nguy cấp" note="Đàn kiến tính theo số người, mức cấp cứu và hạn nên đón, thay vì đếm điểm." />
              <Check on={o.supply} set={(supply) => change({ supply })} text="Một UAV chở thuốc và nước" note="Thả cho nơi còn phải chờ lâu." />
              <Check on={o.robust} set={(robust) => change({ robust })} text="Chọn phương án chịu được bất ngờ" note="Thử mỗi phương án trên 8 diễn biến nước lên khác nhau rồi mới chọn. Lâu hơn vài giây." />
              <div><span className="lab">Xin thêm phương tiện</span><div className="picks">{EXTRA.map(([v, t]) => <button type="button" key={v} className="btn" disabled={base.teams.length >= MOST_TEAMS} onClick={() => change({ extra: [...o.extra, v] })}>+ {t}</button>)}{o.extra.length > 0 && <button type="button" className="btn" onClick={() => { setTeam(0); change({ extra: o.extra.slice(0, -1) }); }}>Bớt {base.vehicles[o.extra.at(-1)!].toLowerCase()}</button>}</div></div>
            </fieldset>
          </details>
          <section className="panel"><h2>Lên chỗ cao trong lúc chờ</h2>
            {shelters.length > 0 && <ul className="high">{shelters.map((s) => <li key={s.site}><b>{places[s.site]}</b> nhà cao khoảng {num(s.height, 0)} m, đi bộ {s.minutes < 1 ? "dưới 1" : num(s.minutes, 0)} phút</li>)}</ul>}
            {shelters.length > 0 && <p className="muted">{run.sites.length - shelters.length > 0 && `${run.sites.length - shelters.length} điểm không có nhà cao nào đi bộ tới được. `}Chiều cao nhà đo từ ảnh vệ tinh hoặc ước lượng, có thể lệch vài mét, và chưa biết nhà nào mở cửa. Không dùng để hướng dẫn người dân thật.</p>}
            <button className="btn" disabled={!!busy} onClick={() => void high()}>{shelters.length ? "Ẩn" : "Tìm nhà cao gần nhất"}</button>
          </section>
        </aside>
      </div>
      <details className="panel about"><summary>Phần nào là giả định?</summary><ul>
        <li>Đường và nhà lấy từ bản đồ mở. Nước ngập, sự cố{run.sites.some((s) => s.source === "user") ? "" : ", người gặp nạn"} và mức cấp cứu{run.sites.some((s) => s.urgency) ? " (trừ mức bạn đã nhập)" : ""} là mô phỏng.</li>
        <li>Lúc bắt đầu, chỉ huy đã có bản đồ ngập. Cây đổ, nhà sập, vật cản và nước lên thêm chỉ biết khi UAV hoặc xe tới nơi.</li>
        <li>Xuồng chỉ tự đi ở nơi nước sâu từ 35 cm; trên đường khô có xe kéo chở, hạ xuồng mất 3 phút. Xuồng trả người ở điểm tập kết sát mép nước để xe đường bộ đón về trạm.</li>
        <li>Người chờ cứu chỉ được hướng dẫn đi bộ (60 m mỗi phút, tối đa 400 m) theo lối đã xác nhận an toàn tới điểm tập kết được chỉ định. Chưa có lối như vậy thì ở yên chờ đón.</li>
        <li>Mức cấp cứu: một người nguy kịch được tính bằng 4 người chờ được, người cần sớm bằng 2; nên đón trước phút 25 và 45. Đây là quy ước của trang, cần ngành y tế góp ý.</li>
        <li>Dò điện thoại: 8 trong 10 điểm còn máy có pin, bắt được trong 150 m, mất 3 phút mỗi máy. Làm thật cần thiết bị riêng và sự cho phép của cơ quan quản lý.</li>
        <li>UAV chở hàng: một chiếc bay riêng, 12 m/s, mỗi chuyến một điểm. Giờ đội tới nơi coi như biết trước.</li>
      </ul></details>
    </div>
  );
}

function Pick<T extends string | number>({ label, value, onPick, list }: { label: string; value: T; onPick: (v: T) => void; list: readonly (readonly [T, string])[] }) {
  return <div><span className="lab">{label}</span><div className="seg" role="group" aria-label={label}>{list.map(([v, t]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onPick(v)}>{t}</button>)}</div></div>;
}
const Check = ({ on, off, set, text, note }: { on: boolean; off?: boolean; set: (v: boolean) => void; text: string; note: string }) => <label className="check wide"><input type="checkbox" checked={on} disabled={off} onChange={(e) => set(e.target.checked)} /><span>{text}<small>{note}</small></span></label>;

function Log({ items, minute }: { items: ReturnType<typeof story>; minute: number }) {
  const past = items.filter((x) => x.t <= minute).slice(-4).reverse();
  return <ol className="journal" aria-label="Nhật ký">{past.length ? past.map((x, i) => <li key={`${x.t}-${x.text}-${i}`} data-tone={x.tone}><time>Phút {num(x.t, 0)}</time>{x.text}</li>) : <li>Các đội bắt đầu lên đường.</li>}</ol>;
}

const ROWS: [string, (m: Metrics) => string, (m: Metrics) => number][] = [
  ["Người được đón", (m) => `${m.saved}/${m.people}`, (m) => m.saved], ["Đã về tới trạm", (m) => `${m.home}`, (m) => m.home],
  ["Chờ trung bình", (m) => `${num(m.wait, 0)} phút`, (m) => -Math.round(m.wait)], ["Đón kịp hạn, trong số người cần gấp", (m) => `${m.in_time}/${m.due}`, (m) => m.in_time],
  ["Lần xe gặp đường chặn bất ngờ", (m) => `${m.surprises}`, (m) => -m.surprises],
];
function Result({ done, view, onView, onBack, on3D, onMine }: { done: Partial<Record<Who, Field>>; view: Who; onView: (w: Who) => void; onBack: () => void; on3D: () => void; onMine?: () => void }) {
  const cols = ([["mine", "Của bạn"], ["ants", "Đàn kiến"]] as const).filter(([w]) => done[w]), f = done[view]!, moved = f.notes.reduce((n, x) => n + (x.kind === "handover" ? x.people ?? 0 : 0), 0), a = done.mine?.metrics, b = done.ants?.metrics, r = done.ants?.robust;
  const verdict = !a || !b ? `Đàn kiến đón được ${b!.saved}/${b!.people} người` : a.saved !== b.saved ? (a.saved > b.saved ? `Bạn đón được nhiều hơn đàn kiến ${a.saved - b.saved} người` : `Đàn kiến đón được nhiều hơn bạn ${b.saved - a.saved} người`) : Math.round(a.wait) !== Math.round(b.wait) ? `Đón được số người như nhau, ${a.wait < b.wait ? "phương án của bạn" : "đàn kiến"} đón nhanh hơn` : "Hai phương án ngang nhau";
  return (
    <section className="panel" aria-live="polite">
      <h2>{verdict}</h2>
      {cols.length > 1 && <div className="seg" role="group" aria-label="Đang xem">{cols.map(([w, t]) => <button key={w} aria-pressed={view === w} onClick={() => onView(w)}>Xem {t.toLowerCase()}</button>)}</div>}
      <table className="versus"><thead><tr><th />{cols.map(([w, t]) => <th key={w}>{t}</th>)}</tr></thead>
        <tbody>{ROWS.map(([name, text, rank]) => { const best = Math.max(...cols.map(([w]) => rank(done[w]!.metrics))); return <tr key={name}><td>{name}</td>{cols.map(([w]) => <td key={w} data-best={cols.length > 1 && rank(done[w]!.metrics) === best && cols.some(([x]) => rank(done[x]!.metrics) !== best)}>{text(done[w]!.metrics)}</td>)}</tr>; })}</tbody></table>
      {r && <p className="muted">{r.changed ? `Đàn kiến đã đổi sang phương án khác. Trong những diễn biến xấu nhất, phương án này đón được ${num(r.robust.tail)} người, phương án thường đón được ${num(r.plain.tail)}.` : "Phương án thường cũng là phương án chịu bất ngờ tốt nhất."}</p>}
      {f.drops.length > 0 && <p className="muted">UAV chở hàng đã tới {f.drops.length} điểm trước khi đội cứu hộ tới, sớm hơn trung bình {num(f.drops.reduce((n, d) => n + d.until - d.t, 0) / f.drops.length, 0)} phút.</p>}
      {moved > 0 && <p className="muted">Xuồng đã đưa {moved} người tới điểm tập kết để xe đường bộ đón tiếp.</p>}
      {done.ants && done.ants.sweep > 0 && <p className="muted">UAV cần {num(done.ants.sweep, 0)} phút để quét hết khu một vòng.</p>}
      <div className="row"><button className="btn primary" onClick={on3D}>Phát lại trong 3D</button>{onMine && !done.mine && <button className="btn" onClick={onMine}>Diễn tập phương án của tôi</button>}<button className="btn" onClick={onBack}>Giao việc lại</button></div>
    </section>
  );
}
