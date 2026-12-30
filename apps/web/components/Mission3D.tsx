"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { num, placeNames } from "@/lib/data";
import { KINDS, type Kind } from "@/lib/scene3d/disasters";
import { MissionEngine, TEAM_TONES } from "@/lib/scene3d/engine";
import type { Report } from "@/lib/scene3d/report";
import type { Cam, Hud, SceneData, TeamHud, Toast } from "@/lib/scene3d/types";
import type { Graph, Run, UavImage } from "@/lib/types";
import { verdict } from "@/lib/yolo";
import { UavShot } from "./UavShot";
import { VehicleIcon } from "./ui";

const STEPS = [["scan", "UAV quét khu phố"], ["search", "Đàn kiến tìm tuyến"], ["drive", "Các đội đi cứu"]] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const saved = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* trình duyệt chặn lưu trữ */ } };

export default function Mission3D({ scene, run, graph, photos }: { scene: SceneData; run: Run; graph: Graph; photos: UavImage[] }) {
  const stage = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), pip = useRef<HTMLCanvasElement>(null), map = useRef<HTMLCanvasElement>(null);
  const engine = useRef<MissionEngine | null>(null), count = useRef(0);
  const [load, setLoad] = useState(0), [failed, setFailed] = useState<"" | "gpu" | "scene">(""), [hud, setHud] = useState<Hud | null>(null), [toasts, setToasts] = useState<Toast[]>([]);
  const [speed, setSpeed] = useState(1), [playing, setPlaying] = useState(true), [night, setNight] = useState(false), [muted, setMuted] = useState(() => saved("mission-muted") === "1"), [tried, setTried] = useState(false), [best, setBest] = useState<number | null>(null);
  const places = useMemo(() => placeNames(run, graph), [run, graph]), total = useMemo(() => run.sites.reduce((n, s) => n + s.people, 0), [run]);
  const name = scene.meta.name ?? "Đường Hàm Nghi, Đà Nẵng", bestKey = scene.meta.name ? `mission-best-${run.id}` : "mission-best";
  const street = scene.meta.street.replace(/^(Đường|Phố) /i, "");
  // Dữ liệu người dùng tự nhập (`source` là "user") và ảnh của họ được nói rõ, không gộp với phần mô phỏng.
  const state = useMemo(() => situation(run), [run]), typed = run.sites.some((s) => s.source === "user"), own = photos.filter((p) => p.src), placed = own.filter((p) => !p.pose.simulated).length;

  useEffect(() => {
    let off = false;
    const toast = (t: Omit<Toast, "id">) => { const id = ++count.current; setToasts((l) => [...l.slice(-2), { ...t, id }]); setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 4200); };
    MissionEngine.create({ box: box.current!, pip: pip.current!, map: map.current! }, scene, run, graph, photos, { onHud: setHud, onToast: toast }, setLoad, () => off)
      .then((e) => { if (off) e.dispose(); else { engine.current = e; if (location.hash === "#thu") Object.assign(window, { mission: e }); } }, (x) => { console.error(x); if (!off) setFailed(/webgl/i.test(String(x)) ? "gpu" : "scene"); });
    return () => { off = true; engine.current?.dispose(); engine.current = null; };
  }, [scene, run, graph, photos]);
  const ready = !!hud;
  useEffect(() => engine.current?.setSpeed(speed), [speed, ready]);
  useEffect(() => engine.current?.setPlaying(playing), [playing, ready]);
  useEffect(() => { if (ready) engine.current?.setNight(night); }, [night, ready]);

  useEffect(() => { engine.current?.setMuted(muted); save("mission-muted", muted ? "1" : "0"); }, [muted, ready]);
  const mine = hud?.phase === "end" && hud.byHand ? hud.time : 0;
  useEffect(() => { if (!mine) return; const old = Number(saved(bestKey)) || Infinity; if (mine < old) save(bestKey, String(mine)); setBest(old); }, [mine]);
  const phase = hud?.phase, act = (f: (e: MissionEngine) => void) => () => { if (engine.current) f(engine.current); };
  const again = act((e) => { setToasts([]); setPlaying(true); e.restart(); });
  const flying = phase === "scan" || phase === "incident", manual = !!hud && hud.cam === "uav" && !hud.auto && phase !== "ready" && phase !== "end";
  const playable = !!hud && phase !== "ready" && phase !== "end";
  const near = !!hud?.focus; useEffect(() => { if (near) setTried(true); }, [near]);
  const step = phase === "scan" ? 0 : phase === "search" ? 1 : 2;
  const cam = (c: Cam, name: string) => <button aria-pressed={hud?.cam === c} onClick={act((e) => e.setCam(c))}>{name}</button>;

  return (
    <div className="game" ref={stage} onClick={(e) => { if (e.detail && (e.target as HTMLElement).closest("button")) box.current?.querySelector("canvas")?.focus({ preventScroll: true }); /* để phím Space không bấm lại nút vừa bấm */ }}>
      <div className="world" ref={box}>
        {failed && <div className="cover"><div className="card"><h1>{failed === "gpu" ? "Không bật được đồ họa 3D" : "Không dựng được cảnh 3D"}</h1><p>{failed === "gpu" ? "Trình duyệt này không chạy được WebGL. Hãy thử Chrome hoặc Edge bản mới, hoặc bật tăng tốc phần cứng." : "Dữ liệu của địa bàn này có chỗ không vẽ được. Hãy dựng lại địa bàn, hoặc chọn khung nhỏ hơn."}</p></div></div>}
        {!failed && !hud && <div className="cover"><div className="card"><h1>Đang dựng {name}</h1><p>{scene.meta.buildings.toLocaleString("vi-VN")} căn nhà, chờ vài giây.</p><div className="meter"><i style={{ width: `${load * 100}%` }} /></div></div></div>}

        {phase === "ready" && (
          <div className="cover"><div className="card">
            <p className="eyebrow">{name}</p>
            <h1>Nhiệm vụ cứu hộ</h1>
            <p>{state} Điều khiển UAV quét để tìm {total} người đang kẹt và các đoạn đường bị chặn, rồi xem các đội cứu hộ lên đường đón người và đưa về trạm.</p>
            <div className="row"><button className="go" onClick={act((e) => e.begin(false))}>Tự lái UAV</button><button className="go ghost" onClick={act((e) => e.begin(true))}>Để UAV tự bay</button></div>
            <p className="keys"><span><kbd>W</kbd><kbd>S</kbd> tiến, lùi</span><span><kbd>A</kbd><kbd>D</kbd> xoay</span><span><kbd>E</kbd><kbd>Q</kbd> lên, xuống</span><span><kbd>Shift</kbd> tăng tốc</span></p>
          </div></div>)}

        {hud && phase !== "ready" && phase !== "end" && !hud.focus && (
          <section className="hud goal" aria-live="polite">
            <ol>{STEPS.map(([k, name], i) => <li key={k} data-state={phase === "incident" ? "off" : i < step ? "done" : i === step ? "on" : "off"}>{name}</li>)}</ol>
            {phase === "scan" && <>
              <div className="meter"><i style={{ width: `${hud.scanned * 100}%` }} /></div>
              <div className="stats"><span><b>{num(hud.scanned * 100, 0)}%</b> đã quét</span><span><b>{hud.people}/{total}</b> người</span><span><b>{clock(hud.time)}</b></span></div>
              {!hud.auto && <p className="wide">{hud.people < total ? "Bay tới vòng cam nhấp nháy trên bản đồ nhỏ: đó là tín hiệu kêu cứu gần nhất." : "Đã tìm đủ người. Quét thêm vùng tối tới khi đạt 70%."}</p>}
            </>}
            {phase === "incident" && <p><b>Nước lên thêm.</b> {hud.auto ? "UAV quét lại vùng vừa thay đổi." : "Lái UAV tới vòng cam nhấp nháy trên bản đồ nhỏ để quét lại."}</p>}
            {phase === "search" && <>
              <div className="meter"><i style={{ width: `${(hud.iter / hud.iters) * 100}%` }} /></div>
              <div className="stats"><span>Vòng <b>{hud.iter}/{hud.iters}</b></span><span>đang giữ <b>{hud.kept}</b> phương án tốt</span></div>
              <p className="wide">Đốm vàng là các tuyến đàn kiến đang thử, dải màu là phương án tốt nhất lúc này.</p>
            </>}
            {phase === "drive" && <>
              <div className="meter good"><i style={{ width: `${(hud.saved / total) * 100}%` }} /></div>
              <div className="stats"><span><b>{hud.saved}/{total}</b> người đã đón</span><span><b>{hud.home}</b> đã về trạm</span><span>phút <b>{num(hud.minute, 0)}</b></span></div>
            </>}
            <ul className="chips">{(Object.keys(KINDS) as Kind[]).map((k) => <li key={k} data-none={!hud.hazards[k]}><i style={{ background: KINDS[k].color }} />{KINDS[k].name} <b>{hud.hazards[k]}</b></li>)}{photos.length > 0 && <li data-none={!hud.shots}><i className="snapped" />Ảnh YOLO <b>{hud.shots}</b></li>}<li><i className="wet" />Nước ngập</li><li><i className="home" />Trạm</li></ul>
          </section>)}

        {hud?.focus && <Brief f={hud.focus} photo={hud.focus.shot != null ? photos[hud.focus.shot] : undefined} onClose={act((e) => e.leave())} onTeam={(k) => engine.current?.setCam(`team:${k}`)} />}
        {hud?.cam === "overview" && phase !== "ready" && phase !== "end" && !tried && <p className="hint3d">Bấm vào nhãn, đoạn đường hoặc bản đồ nhỏ để xem gần</p>}

        <canvas className="hud radar" ref={map} width={420} height={390} hidden={!hud || phase === "ready"} aria-label="Bản đồ nhỏ" />

        <figure className="hud eye" hidden={!flying || !!hud?.focus}>
          <canvas ref={pip} aria-label="Hình từ camera UAV" />
          <figcaption><span className="rec">Camera UAV mô phỏng</span><span>cao {num(hud?.alt ?? 0, 0)} m</span></figcaption>
        </figure>

        {flying && !hud?.focus && hud?.shot != null && photos[hud.shot] && <div className="hud snap" key={hud.shot}><Photo img={photos[hud.shot]} /></div>}

        <ul className="toasts" aria-live="polite">{toasts.map((t) => <li key={t.id} className={t.tone}>{t.text}</li>)}</ul>

        {hud && (phase === "drive" || phase === "search") && (
          <ul className="hud squad">{hud.teams.map((t, k) => (
            <li key={k}><button aria-pressed={hud.cam === `team:${k}`} style={{ "--tone": TEAM_TONES[k] } as React.CSSProperties} onClick={act((e) => e.setCam(`team:${k}`))}>
              <span className="dot"><VehicleIcon vehicle={run.teams[k].vehicle} /></span>
              <span><b>{run.vehicles[run.teams[k].vehicle]}</b><small>{phase === "drive" ? status(t, places) : "Chờ tuyến mới"}</small></span>
              <em title="Số người trên xe / số chỗ">{t.load}/{t.seats}</em></button></li>))}</ul>)}

        {phase === "end" && hud && !hud.focus && (
          <div className="cover low"><div className="card">
            <p className="eyebrow">Hoàn thành nhiệm vụ</p>
            <h1>{hud.home === hud.saved ? `${hud.saved}/${total} người đã về trạm an toàn` : `${hud.saved}/${total} người đã được đón`}</h1>
            <p>Sau {num(hud.minute, 0)} phút mô phỏng{run.epochs.length > 1 && ` và ${run.epochs.length - 1} lần nước lên`}. {hud.saved < total ? "Số còn lại nằm sau các đoạn đường bị chặn, hoặc đội không còn đủ thời gian và nhiên liệu." : "Không ai bị bỏ lại."}{hud.home < hud.saved && ` ${hud.saved - hud.home} người còn ở cùng đội vì mọi lối về trạm đều bị chặn.`}</p>
            <ul className="score">{hud.teams.map((t, k) => <li key={k}><i style={{ background: TEAM_TONES[k] }} />{run.vehicles[run.teams[k].vehicle]}<b>{t.people} người</b></li>)}</ul>
            {hud.byHand && <p>Bạn tự lái quét xong khu phố trong <b>{clock(hud.time)}</b>. {best && best < hud.time ? `Kỷ lục trên máy này là ${clock(best)}.` : "Đây là kỷ lục mới trên máy này."}</p>}
            <div className="row"><button className="go" onClick={again}>Chơi lại</button></div>
          </div></div>)}

        {!playing && phase !== "ready" && phase !== "end" && <button className="paused" onClick={() => setPlaying(true)}>Đang tạm dừng. Bấm để chơi tiếp</button>}
        {manual && flying && <Pad on={(i) => engine.current?.setInput(i)} />}
        <p className="credit3d">{scene.meta.attribution}</p>
      </div>

      <div className="deck">
        {playable && <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Tạm dừng" : "Chạy tiếp"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z"} /></svg></button>}
        {phase !== "ready" && <div className="seg" role="group" aria-label="Góc nhìn">{cam("uav", "UAV")}{cam("overview", "Toàn cảnh")}{cam("street", street ? `Đường ${street}` : "Dưới phố")}</div>}
        {playable && hud && <>
          <div className="seg" role="group" aria-label="Cách lái UAV"><button aria-pressed={hud.auto} onClick={act((e) => e.setAuto(true))}>UAV tự bay</button><button aria-pressed={!hud.auto} onClick={act((e) => e.setAuto(false))}>Tự lái</button></div>
          {!(phase === "scan" && !hud.auto) && <div className="seg" role="group" aria-label="Tốc độ">{[1, 2, 4].map((k) => <button key={k} aria-pressed={speed === k} onClick={() => setSpeed(k)}>{k}×</button>)}</div>}
          <button className="btn" onClick={act((e) => { setPlaying(true); e.skip(); })}>{phase === "scan" ? "Quét xong ngay" : "Bỏ qua bước này"}</button></>}
        <span className="grow" />
        <Link className="btn" href="/areas">Đổi địa bàn</Link>
        <div className="seg" role="group" aria-label="Thời điểm"><button aria-pressed={!night} onClick={() => setNight(false)}>Ngày</button><button aria-pressed={night} onClick={() => setNight(true)}>Đêm</button></div>
        <button className="btn" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? "Bật tiếng" : "Tắt tiếng"}</button>
        <button className="btn full3d" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.())}>Toàn màn hình</button>
      </div>

      <details className="panel about">
        <summary>Phần nào là thật?</summary>
        <ul>
          <li>Thật, theo dữ liệu bản đồ mở: vị trí nhà, đường, hồ và tên {scene.meta.signs} cửa hàng dọc {street ? `đường ${street}` : "phố chính"}.</li>
          <li>Ước lượng: chiều cao nhà, trừ {scene.meta.known} công trình có ghi. Dãy nhà rộng được chia thành từng căn nhà ống.</li>
          <li>Minh họa: mặt tiền, màu sơn, biển hiệu ở các phố khác, cây, đèn, xe đỗ, khung trên hình camera UAV mô phỏng.</li>
          {own.length > 0 ? <li>YOLO thật: {own.length} ảnh UAV của bạn, {placed} ảnh đặt theo GPS trong ảnh{placed < own.length && `, ${own.length - placed} ảnh không có GPS nên chỗ đặt là mô phỏng`}. Đoạn nào YOLO báo bị chặn thì có đất đá trong cảnh và được tính khi tìm tuyến.</li>
            : photos.length > 0 && <li>YOLO thật: {photos.length} ảnh chụp từ UAV ở Florida sau bão Michael (2018), được YOLO nhận diện. Đoạn nào YOLO báo bị chặn thì có đất đá trong cảnh và được tính khi tìm tuyến. Chỗ đặt ảnh ở Đà Nẵng là mô phỏng.</li>}
          {typed && <li>Bạn nhập: vị trí và số người cần cứu.</li>}
          <li>Mô phỏng: {typed ? "" : "người gặp nạn, "}mực nước, cây đổ, nhà sập, đám cháy và rò điện do bộ sinh kịch bản tạo ra{scene.meta.name && ", trừ những chỗ bạn tự báo"}. Mặt đất coi như phẳng.</li>
          <li>Giả định: mỗi chuyến {run.teams.map((t) => `${run.vehicles[t.vehicle].toLowerCase()} chở ${t.seats} người`).join(", ")}, chưa tính thời gian cho người xuống xe ở trạm.</li>
          <li>Từ kết quả của đề tài: đường nào xe nào đi được, quá trình đàn kiến tìm phương án và lịch chạy của từng đội, kể cả lúc nào xe đầy phải về trạm. Quét nhanh hay chậm không làm thay đổi phương án, chỉ ảnh hưởng thời gian quét của bạn.</li>
        </ul>
      </details>
    </div>
  );
}

/** Ảnh UAV thật và kết luận của YOLO về mặt đường. */
function Photo({ img }: { img: UavImage }) {
  const v = verdict(img.blocked);
  return <div className="photo"><UavShot img={img} /><p><b data-state={v.state}>YOLO: {v.text.replace(/^Đ/, "đ").replace(/^K/, "k")}</b><small>{!img.src ? "Ảnh thật sau bão Michael, đặt vào phố mô phỏng" : img.pose.simulated ? "Ảnh của bạn, không có GPS nên chỗ đặt là mô phỏng" : "Ảnh của bạn, đặt theo GPS"}</small></p></div>;
}
/** Một câu về tình hình lúc bắt đầu, theo đúng những gì có trong kịch bản. */
function situation(run: Run) {
  const has = (k: string, least = 0.05) => run.epochs.some((e) => Object.values(e.edges).some((x) => (x.h[k] ?? 0) >= least));
  const list = [has("flood_m") && "ngập", has("tree") && "cây đổ", has("collapse") && "nhà sập", has("fire") && "cháy", has("electric") && "rò điện", has("debris") && "đất đá trên đường"].filter(Boolean) as string[];
  return list.length ? `Khu này đang có ${list.length > 1 ? `${list.slice(0, -1).join(", ")} và ${list.at(-1)}` : list[0]}.` : "Đường trong khu này còn thông thoáng.";
}
const PASS = { AVAILABLE: "Đi được", CONDITIONAL: "Đi chậm", BLOCKED: "Không qua được" } as const;
/** Hiện trạng và cảnh báo của nơi vừa bấm vào. */
function Brief({ f, photo, onClose, onTeam }: { f: Report; photo?: UavImage; onClose: () => void; onTeam: (k: number) => void }) {
  return (
    <section className="hud brief" style={{ "--tone": f.tone } as React.CSSProperties} aria-label="Cảnh báo khu vực">
      <button className="shut" onClick={onClose} aria-label="Đóng, quay lại góc nhìn trước"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <h2>{f.title}</h2><p className="where">{f.place}</p>
      <p className="level" data-level={f.level}>{f.verdict}</p>
      {photo && <Photo img={photo} />}
      {f.alerts.length > 0 && <ul>{f.alerts.map((a) => <li key={a}>{a}</li>)}</ul>}
      {f.status && <p className="aid">{f.status} {f.team != null && <button onClick={() => onTeam(f.team!)}>Đi theo đội này</button>}</p>}
      {f.roads.length > 0 && <><h3>{f.roadsOf}</h3><dl>{f.roads.map((r) => <div key={r.state + r.why}><dt>{r.vehicles.join(", ")}</dt><dd data-state={r.state}><b>{PASS[r.state]}</b>{r.why && <small>{r.why}</small>}</dd></div>)}</dl></>}
    </section>
  );
}

function status(t: TeamHud, places: string[]) {
  if (t.doing === "wait") return "Chưa được giao điểm nào";
  if (t.doing === "done") return t.back ? `Đã về trạm, chở được ${t.people} người` : "Giữ người trên xe, chưa có lối về";
  if (t.doing === "home") return t.load ? `Đang đưa ${t.load} người về trạm` : "Đang về trạm";
  return t.site == null ? "Đang tìm chỗ dừng" : `${t.doing === "serve" ? "Đang đón người ở" : t.again ? "Quay lại đón tiếp ở" : "Đang tới"} ${places[t.site].replace(/^Đường /, "")}`;
}

/** Cần lái cho màn hình cảm ứng. */
function Pad({ on }: { on: (i: { x?: number; y?: number; up?: number }) => void }) {
  const knob = useRef<HTMLSpanElement>(null);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l;
    knob.current!.style.transform = `translate(${x * 34}px, ${y * 34}px)`; on({ x, y: -y });
  };
  const stop = () => { knob.current!.style.transform = ""; on({ x: 0, y: 0 }); };
  const hold = (up: number) => ({ onPointerDown: () => on({ up }), onPointerUp: () => on({ up: 0 }), onPointerLeave: () => on({ up: 0 }) });
  return (
    <div className="pad">
      <div className="stick" aria-label="Cần lái" onPointerDown={move} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}><span ref={knob} /></div>
      <div className="lift"><button aria-label="Bay lên" {...hold(1)}>Lên</button><button aria-label="Hạ xuống" {...hold(-1)}>Xuống</button></div>
    </div>
  );
}
