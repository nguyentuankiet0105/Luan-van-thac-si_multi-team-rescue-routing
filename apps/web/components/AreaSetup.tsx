"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { type Plea, read } from "@/lib/area/messages";
import { readPhoto } from "@/lib/area/photos";
import { type AreaFile, type LatLon, type Mark, type Options, type PhotoInput, REPORTS, type ReportKind, type Step } from "@/lib/area/types";
import { num } from "@/lib/data";
import type { UavImage } from "@/lib/types";
import { BLOCK } from "@/lib/yolo";

export const AreaMap = dynamic(() => import("@/components/AreaMap"), { ssr: false, loading: () => <div className="mapwrap" /> });
export const STEPS: [Step, string][] = [["data", "Tải dữ liệu bản đồ mở"], ["python", "Khởi động bộ tính trên máy bạn"], ["place", "Dựng nhà và đường"], ["plan", "Đàn kiến tìm tuyến"]];
export type Work = { s: Step; mb: number } | null;
/** Địa bàn đang soạn: đã dựng xong phố nhưng có thể chưa có kế hoạch. */
export type Draft = Omit<AreaFile, "run"> & { run?: AreaFile["run"] };
type Tool = "site" | "station" | "report";
const VEHICLES = [["heavy", "Xe hạng nặng"], ["pickup", "Bán tải"], ["motorbike", "Xe máy"], ["boat", "Xuồng"]] as const, MAX_TEAMS = 6, SNAP = 60;
const LEVELS = ["Chờ được", "Cần sớm", "Nguy kịch"];
export const NO_PHOTO: UavImage[] = [];

export const Notes = ({ note, failed }: { note: string; failed: string }) => <div aria-live="polite">{note && <p className="okay">{note}</p>}{failed && <p className="error" role="alert">{failed}</p>}</div>;

export function Progress({ step, steps, onStop }: { step: NonNullable<Work>; steps: [Step, string][]; onStop?: () => void }) {
  const now = steps.findIndex(([s]) => s === step.s);
  return (
    <div className="work" role="status">
      <ol>{steps.map(([s, t], i) => <li key={s} data-state={i < now ? "done" : i === now ? "on" : "off"}>{t}{s === "data" && step.mb > 0 && `, ${num(step.mb, 0)} MB`}</li>)}</ol>
      {onStop && <button className="btn" onClick={onStop}>Hủy</button>}
    </div>
  );
}

/** Điền dữ liệu của địa bàn: ảnh UAV, người cần cứu, trạm, đường có vấn đề, đội xe. Bỏ trống thì mô phỏng. */
export function AreaSetup({ d, set, conf, step, note, failed, plan, fail, back }: {
  d: Draft; set: (d: Draft) => void; conf: number; step: Work; note: string; failed: string; plan: (go: boolean) => void; fail: (s: string) => void; back: () => void;
}) {
  const [tool, setTool] = useState<Tool>("site"), [people, setPeople] = useState(3), [kind, setKind] = useState<ReportKind>("flood_m"), [depth, setDepth] = useState(0.6);
  const pick = useRef<HTMLInputElement>(null), latest = useRef(d); latest.current = d;
  const [reading, setReading] = useState<[number, number] | null>(null), [seen, setSeen] = useState("");
  const o = d.options, opt = (x: Partial<Options>) => set({ ...d, options: { ...o, ...x } }), count = (t: Tool) => d.marks.filter((m) => m.type === t).length, busy = !!step || !!reading;

  const [raw, setRaw] = useState(""), [pleas, setPleas] = useState<Plea[] | null>(null), [placing, setPlacing] = useState<number | null>(null);
  const edit = (i: number, x: Partial<Plea>) => setPleas((l) => l!.map((p, k) => (k === i ? { ...p, ...x } : p))), drop = (i: number) => { setPleas((l) => l!.filter((_, k) => k !== i)); setPlacing(null); };
  const accept = (i: number, p: LatLon) => {
    const near = snap(d, p), m = pleas![i]; fail(near ? "" : "Chỗ này không nằm sát đường nào trong khung. Hãy chọn chỗ khác trên bản đồ."); if (!near) return;
    set({ ...d, marks: [...d.marks, { type: "site", ...near, people: m.people, urgency: m.urgency, ...(m.signs.length ? { note: m.signs.join(", ") } : {}) }] }); drop(i);
  };
  const put = (p: LatLon) => {
    if (busy) return; if (placing != null) { accept(placing, p); return; }
    const near = snap(d, p); fail(near ? "" : `Chỗ này cách đường quá ${SNAP} m. Hãy bấm sát một con đường trong khung.`); if (!near) return;
    const m: Mark = tool === "site" ? { type: "site", ...near, people } : tool === "station" ? { type: "station", ...near } : { type: "report", ...near, kind, level: kind === "flood_m" ? depth : 0.9 };
    set({ ...d, marks: [...d.marks, m] });
  };
  const add = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/")); if (!list.length) return;
    fail(""); setSeen("");
    const inputs: PhotoInput[] = [], photos: Record<string, string> = {}, from = Date.now().toString(36); let bad = 0, oblique = 0;
    for (const [i, f] of list.entries()) {
      setReading([i + 1, list.length]);
      try { const r = await readPhoto(f, `anh-${from}-${i + 1}.jpg`, conf); inputs.push(r.input); photos[r.input.file] = r.src; if (r.oblique) oblique++; } catch { bad++; }
    }
    setReading(null); const now = latest.current; set({ ...now, inputs: [...now.inputs, ...inputs], photos: { ...now.photos, ...photos } });
    const blocked = inputs.filter((p) => (p.blocked ?? 0) >= BLOCK).length, loose = inputs.filter((p) => p.lat == null).length;
    setSeen([`YOLO đã đọc ${inputs.length} ảnh, ${blocked} ảnh có đường bị chặn.`, loose && `${loose} ảnh không ghi GPS nên sẽ được đặt mô phỏng vào đoạn đường còn trống.`,
      oblique && `${oblique} ảnh chụp xiên, kết quả kém tin cậy hơn ảnh chụp thẳng xuống.`, bad && `${bad} file không đọc được.`].filter(Boolean).join(" "));
  };
  const got = d.run && result(d.run);

  return (
    <div className="stack">
      <div className="shothead">
        <div><h1>{d.name}</h1><p className="lead">{d.scene.meta.buildings.toLocaleString("vi-VN")} nhà, {d.graph.edges.length} đoạn đường. Thêm dữ liệu của bạn, phần nào để trống thì trang mô phỏng.</p></div>
        <button className="btn" onClick={back}>Về danh sách</button>
      </div>
      <div className="sim">
        <div className="stage">
          <div className="player tools">
            <div className="seg" role="group" aria-label="Đặt lên bản đồ">{([["site", "Người cần cứu"], ["station", "Trạm"], ["report", "Đường có vấn đề"]] as const).map(([t, n]) => <button key={t} aria-pressed={tool === t} onClick={() => setTool(t)}>{n}</button>)}</div>
            {tool === "site" && <label>Số người <input type="number" min={1} max={200} value={people} onChange={(e) => setPeople(Math.min(200, Math.max(1, Math.round(+e.target.value) || 1)))} /></label>}
            {tool === "report" && <label>Loại <select value={kind} onChange={(e) => setKind(e.target.value as ReportKind)}>{Object.entries(REPORTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>}
            {tool === "report" && kind === "flood_m" && <label>Sâu <select value={depth} onChange={(e) => setDepth(+e.target.value)}>{[0.2, 0.4, 0.6, 1, 1.5].map((m) => <option key={m} value={m}>{num(m)} m</option>)}</select></label>}
            <span className="muted">{placing != null && <b>Đang chọn chỗ cho tin số {placing + 1}. </b>}Bấm lên đường để đặt, bấm vào ký hiệu để xóa.</span>
          </div>
          <AreaMap lat={d.center[0]} lon={d.center[1]} size={d.size} graph={d.graph} marks={d.marks} photos={d.uav?.images ?? NO_PHOTO} onPick={put} onDrop={(i) => { if (!busy) set({ ...d, marks: d.marks.filter((_, k) => k !== i) }); }} />
        </div>
        <aside className="side"><details className="panel form pleas"><summary>Đọc tin kêu cứu</summary>
          <label>Dán các tin vào đây, mỗi tin cách nhau một dòng trống<textarea rows={5} value={raw} placeholder={"Nhà em ở kiệt 385 Nguyễn Văn Linh, 5 người, có bà ngoại bị liệt, nước tới ngực"} onChange={(e) => setRaw(e.target.value)} /></label>
          <div className="row"><button className="btn primary" disabled={!raw.trim()} onClick={() => { setPleas(read(raw, d.graph)); setPlacing(null); }}>Đọc tin</button>{pleas && <button className="btn" onClick={() => { setRaw(""); setPleas(null); setPlacing(null); }}>Xóa các tin</button>}</div>
          <p className="muted">Trang chỉ gợi ý theo từ khóa và có thể đọc sai, nên bạn cần xem lại từng tin trước khi đặt. Tin không rời khỏi máy bạn; số điện thoại không được lưu.</p>
          {pleas && (pleas.length === 0 ? <p>Không còn tin nào chờ xem.</p> : <ol>{pleas.map((p, i) => <li key={p.text} data-on={placing === i}>
            <p>{p.text}</p>
            {p.doubt && <p className="warn">Tin này có thể không cần cứu.</p>}
            <div className="row"><label>Số người<input type="number" min={1} max={200} value={p.people} onChange={(e) => edit(i, { people: Math.min(200, Math.max(1, Math.round(+e.target.value) || 1)), counted: true })} /></label>
              <label>Mức<select value={p.urgency} onChange={(e) => edit(i, { urgency: +e.target.value as Plea["urgency"] })}>{LEVELS.map((t, k) => <option key={t} value={k}>{t}</option>)}</select></label></div>
            <small>{[!p.counted && "Tin không nói số người", p.signs.length > 0 && `Dấu hiệu: ${p.signs.join(", ")}`, p.copies > 0 && `đã gộp ${p.copies} tin trùng`].filter(Boolean).join(". ")}</small>
            <div className="row">{p.at && <button className="btn primary" disabled={busy} onClick={() => accept(i, p.at!)}>Đặt ở {p.street}{!p.sure && ", giữa đường"}</button>}<button className="btn" aria-pressed={placing === i} disabled={busy} onClick={() => setPlacing(placing === i ? null : i)}>{p.at ? "Chọn chỗ khác" : "Chọn chỗ trên bản đồ"}</button><button className="btn" onClick={() => drop(i)}>Bỏ qua</button></div>
          </li>)}</ol>)}
        </details><section className="panel form">
          <h2>Dữ liệu của địa bàn</h2>
          <dl className="have">
            <div><dt>Người cần cứu</dt><dd>{count("site") ? `${count("site")} điểm bạn đặt` : "Mô phỏng"}</dd></div>
            <div><dt>Trạm</dt><dd>{count("station") ? `${count("station")} trạm bạn đặt` : "Tự chọn trên đường lớn"}</dd></div>
            <div><dt>Đường có vấn đề</dt><dd>{[count("report") > 0 && `${count("report")} chỗ bạn báo`, o.simulate && "có mô phỏng"].filter(Boolean).join(", ") || "Không có"}</dd></div>
            <div><dt>Ảnh UAV</dt><dd>{d.inputs.length ? `${d.inputs.length} ảnh của bạn` : "Chưa có"}</dd></div>
          </dl>
          <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) void add([...e.dataTransfer.files]); }}>
            <button className="btn" disabled={busy} onClick={() => pick.current?.click()}>Thêm ảnh UAV</button>
            {d.inputs.length > 0 && <button className="btn" disabled={busy} onClick={() => { set({ ...d, inputs: [], photos: {}, uav: null }); setSeen(""); }}>Bỏ hết ảnh</button>}
            <input ref={pick} type="file" accept="image/*" multiple hidden onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ""; }} />
            <p className="muted">{reading ? `YOLO đang đọc ảnh ${reading[0]}/${reading[1]}…` : seen || "Ảnh chụp thẳng xuống, có GPS trong ảnh thì được đặt đúng chỗ. Ảnh không rời khỏi máy bạn."}</p>
          </div>
          <label className="check"><input type="checkbox" checked={o.simulate} onChange={(e) => opt({ simulate: e.target.checked })} /> Mô phỏng thêm ngập, cây đổ, nhà sập, cháy</label>
          {o.simulate && <div><span className="lab">Mức thiên tai</span>
            <div className="seg" role="group" aria-label="Mức thiên tai">{([["low", "Nhẹ"], ["medium", "Vừa"], ["high", "Nặng"]] as const).map(([v, t]) => <button key={v} aria-pressed={o.intensity === v} onClick={() => opt({ intensity: v })}>{t}</button>)}</div>{" "}
            <button className="btn" onClick={() => opt({ seed: Math.floor(Math.random() * 1e6) })}>Đổi tình huống</button></div>}
          <fieldset><legend>Đội cứu hộ</legend>{VEHICLES.map(([v, t]) => {
            const many = (w: string) => o.vehicles.filter((x) => x === w).length, n = many(v), turn = (k: number) => opt({ vehicles: VEHICLES.flatMap(([w]) => Array<string>(many(w) + (w === v ? k : 0)).fill(w)) });
            return <div key={v} className="count"><span>{t}</span><button className="btn" aria-label={`Bớt ${t}`} disabled={!n || o.vehicles.length < 2} onClick={() => turn(-1)}>−</button><b>{n}</b><button className="btn" aria-label={`Thêm ${t}`} disabled={o.vehicles.length >= MAX_TEAMS} onClick={() => turn(1)}>+</button></div>;
          })}</fieldset>
          <label>Thời gian mỗi đội<select value={o.minutes} onChange={(e) => opt({ minutes: +e.target.value })}>{[45, 65, 90, 120, 180].map((m) => <option key={m} value={m}>{m} phút</option>)}</select></label>
          {step ? <Progress step={step} steps={[STEPS[1], STEPS[3]]} /> : <>
            <button className="btn primary big" disabled={busy} onClick={() => plan(true)}>Tìm tuyến và vào 3D</button>
            <button className="btn" disabled={busy} onClick={() => plan(false)}>Chỉ tìm tuyến và lưu</button></>}
          {got && !step && <p className="muted">Lần tìm gần nhất: đón được {got.saved}/{got.total} người, dùng {got.teams} đội.</p>}
          <Notes note={note} failed={failed} />
        </section></aside>
      </div>
    </div>
  );
}

/** Kéo điểm bấm về con đường gần nhất, null nếu quá xa. */
function snap(d: Draft, p: LatLon): LatLon | null {
  const ky = 110650, kx = Math.cos((p.lat * Math.PI) / 180) * 111320; let best = SNAP, out: LatLon | null = null;
  for (const { geom } of d.graph.edges) for (let i = 1; i < geom.length; i++) {
    const ax = (geom[i - 1][1] - p.lon) * kx, ay = (geom[i - 1][0] - p.lat) * ky, dx = (geom[i][1] - p.lon) * kx - ax, dy = (geom[i][0] - p.lat) * ky - ay;
    const f = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), x = ax + dx * f, y = ay + dy * f, gap = Math.hypot(x, y);
    if (gap < best) { best = gap; out = { lat: p.lat + y / ky, lon: p.lon + x / kx }; }
  }
  return out;
}

/** Số người đón được khi các đội làm hết kế hoạch của mốc cuối. */
function result(run: AreaFile["run"]) {
  const K = run.teams.length, last = run.epochs.at(-1)!, best = (e: typeof last) => e.algorithms[run.algorithms[0]].plans[0], used = new Set<number>();
  for (const e of run.epochs) best(e).routes.forEach((r, k) => { if (r.length) used.add(k); });
  const later = new Set(best(last).visits.flat().map((j) => j - K)), total = run.sites.reduce((n, s) => n + s.people, 0);
  return { total, saved: total - last.left.reduce((n, x, i) => n + (later.has(i) || run.sites[i]?.source === "handover" ? 0 : x), 0), teams: used.size };
}
