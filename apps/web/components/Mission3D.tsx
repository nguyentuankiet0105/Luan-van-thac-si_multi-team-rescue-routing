"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { num, placeNames } from "@/lib/data";
import { ORIGIN, SIZES, type Spec, csv, fit, fitText, largest, specs, streetOf, table, tone } from "@/lib/passages";
import { KINDS, type Kind } from "@/lib/scene3d/disasters";
import { MissionEngine, TEAM_TONES } from "@/lib/scene3d/engine";
import { MOST } from "@/lib/scene3d/fleet";
import { FX, type FxSet, LEVELS, type Level, levelOf, readFx } from "@/lib/scene3d/fx";
import type { Report } from "@/lib/scene3d/report";
import { meeting } from "@/lib/hubs";
import type { Cam, Dash, Hour, Hud, SceneData, TeamHud, Toast } from "@/lib/scene3d/types";
import type { Graph, Run, UavImage } from "@/lib/types";
import { verdict } from "@/lib/yolo";
import { SatCheck } from "./SatCheck";
import { UavShot } from "./UavShot";
import { VehicleIcon } from "./ui";

const STEPS = [["scan", "UAV quét khu phố"], ["search", "Đàn kiến tìm tuyến"], ["drive", "Các đội đi cứu"]] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const saved = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* trình duyệt chặn lưu trữ */ } };

export default function Mission3D({ scene, run, graph, photos }: { scene: SceneData; run: Run; graph: Graph; photos: UavImage[] }) {
  const stage = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), pip = useRef<HTMLCanvasElement>(null), map = useRef<HTMLCanvasElement>(null);
  const engine = useRef<MissionEngine | null>(null), count = useRef(0);
  const [load, setLoad] = useState(0), [failed, setFailed] = useState<"" | "gpu" | "scene">(""), [hud, setHud] = useState<Hud | null>(null), [toasts, setToasts] = useState<Toast[]>([]);
  const [speed, setSpeed] = useState(1), [playing, setPlaying] = useState(true), [hour, setHour] = useState<Hour>("day"), [fx, setFx] = useState<FxSet>(() => readFx(saved("mission-fx")) ?? LEVELS.medium), [own3d, setOwn3d] = useState(() => !!readFx(saved("mission-fx"))), [plain, setPlain] = useState(false), [muted, setMuted] = useState(() => saved("mission-muted") === "1"), [tried, setTried] = useState(false), [best, setBest] = useState<number | null>(null);
  const stage0 = hud?.epoch ?? 0, places = useMemo(() => placeNames(run, graph), [run, graph]), spots = useMemo(() => meeting(run, run.epochs[stage0] ?? run.epochs[0], places), [run, stage0, places]), total = useMemo(() => run.sites.reduce((n, s) => n + (s.source === "handover" ? 0 : s.people), 0), [run]), replay = !!run.notes;
  const name = scene.meta.name ?? "Đường Hàm Nghi, Đà Nẵng", bestKey = scene.meta.name ? `mission-best-${run.id}` : "mission-best";
  const street = scene.meta.street.replace(/^(Đường|Phố) /i, "");
  // Dữ liệu người dùng tự nhập (`source` là "user") và ảnh của họ được nói rõ, không gộp với phần mô phỏng.
  const state = useMemo(() => situation(run), [run]), typed = run.sites.some((s) => s.source === "user"), own = photos.filter((p) => p.src), placed = own.filter((p) => !p.pose.simulated).length;

  useEffect(() => {
    let off = false;
    const toast = (t: Omit<Toast, "id">) => { const id = ++count.current; setToasts((l) => [...l.slice(-2), { ...t, id }]); setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 4200); };
    MissionEngine.create({ box: box.current!, pip: pip.current!, map: map.current! }, scene, run, graph, photos, { onHud: setHud, onToast: toast, onFx: setFx }, setLoad, () => off)
      .then((e) => { if (off) e.dispose(); else { engine.current = e; if (location.hash === "#thu") Object.assign(window, { mission: e }); } }, (x) => { console.error(x); if (!off) setFailed(/webgl/i.test(String(x)) ? "gpu" : "scene"); });
    return () => { off = true; engine.current?.dispose(); engine.current = null; };
  }, [scene, run, graph, photos]);
  const ready = !!hud;
  useEffect(() => engine.current?.setSpeed(speed), [speed, ready]);
  useEffect(() => engine.current?.setPlaying(playing), [playing, ready]);
  useEffect(() => { if (ready) engine.current?.setHour(hour); }, [hour, ready]);
  // Người dùng chưa tự chọn thì máy chậm được tự bỏ bớt kỹ thuật; đã chọn thì giữ đúng lựa chọn.
  useEffect(() => { engine.current?.setFx(plain ? LEVELS.light : fx, !own3d && !plain); }, [fx, plain, own3d, ready]);
  const pickFx = (f: FxSet) => { setFx(f); setOwn3d(true); setPlain(false); save("mission-fx", JSON.stringify(f)); }, level = levelOf(fx);

  useEffect(() => { engine.current?.setMuted(muted); save("mission-muted", muted ? "1" : "0"); }, [muted, ready]);
  const mine = hud?.phase === "end" && hud.byHand ? hud.time : 0;
  useEffect(() => { if (!mine) return; const old = Number(saved(bestKey)) || Infinity; if (mine < old) save(bestKey, String(mine)); setBest(old); }, [mine]);
  const phase = hud?.phase, act = (f: (e: MissionEngine) => void) => () => { if (engine.current) f(engine.current); };
  const again = act((e) => { setToasts([]); setPlaying(true); e.restart(); });
  const flying = phase === "scan" || phase === "incident", manual = !!hud && hud.cam === "uav" && !hud.auto && phase !== "ready" && phase !== "end";
  const playable = !!hud && phase !== "ready" && phase !== "end";
  const near = !!hud?.focus; useEffect(() => { if (near) setTried(true); }, [near]);
  const step = phase === "scan" ? 0 : phase === "search" ? 1 : 2;
  const show = useCallback((id: number) => { engine.current?.look({ kind: "road", id }); stage.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, []);
  const here = useCallback((): [number, number] | null => { const p = engine.current?.camera.position; return p ? [p.x, -p.z] : null; }, []);
  const cam = (c: Cam, name: string) => <button aria-pressed={hud?.cam === c} onClick={act((e) => e.setCam(c))}>{name}</button>;

  return (
    <div className="game" ref={stage} onClick={(e) => { if (e.detail && (e.target as HTMLElement).closest("button")) box.current?.querySelector("canvas")?.focus({ preventScroll: true }); /* để phím Space không bấm lại nút vừa bấm */ }}>
      <div className="world" ref={box}>
        {failed && <div className="cover"><div className="card"><h1>{failed === "gpu" ? "Không bật được đồ họa 3D" : "Không dựng được cảnh 3D"}</h1><p>{failed === "gpu" ? "Trình duyệt này không chạy được WebGL. Hãy thử Chrome hoặc Edge bản mới, hoặc bật tăng tốc phần cứng." : "Dữ liệu của địa bàn này có chỗ không vẽ được. Hãy dựng lại địa bàn, hoặc chọn khung nhỏ hơn."}</p></div></div>}
        {!failed && !hud && <div className="cover"><div className="card"><h1>Đang dựng {name}</h1><p>{scene.meta.buildings.toLocaleString("vi-VN")} căn nhà, chờ vài giây.</p><div className="meter"><i style={{ width: `${load * 100}%` }} /></div></div></div>}

        {phase === "ready" && (
          <div className="cover"><div className="card">
            <p className="eyebrow">{name}</p>
            <h1>{replay ? "Phát lại diễn tập" : "Nhiệm vụ cứu hộ"}</h1>
            {replay ? <p>Đây là lần diễn tập bạn vừa chạy ở Phòng chỉ huy. UAV quét khu phố trước, sau đó các đội đi đúng như trong diễn tập, kể cả những lần gặp đường bị chặn.</p> : <p>{state} Điều khiển UAV quét để tìm {total} người đang kẹt và các đoạn đường bị chặn, rồi xem các đội cứu hộ lên đường đón người và đưa về trạm.</p>}
            {hud && <FleetPick run={run} size={hud.fleet.size} onSize={(n) => engine.current?.setFleet(n)} smart={hud.fleet.smart} onSmart={(on) => engine.current?.setSmart(on)} />}
            <div className="row"><button className="go" onClick={act((e) => e.begin(false))}>Tự lái UAV</button><button className="go ghost" onClick={act((e) => e.begin(true))}>Để UAV tự bay</button></div>
            <p className="keys"><span><kbd>W</kbd><kbd>S</kbd> tiến, lùi</span><span><kbd>A</kbd><kbd>D</kbd> xoay</span><span><kbd>E</kbd><kbd>Q</kbd> lên, xuống</span><span><kbd>Shift</kbd> tăng tốc</span></p>
          </div></div>)}

        {hud && phase !== "ready" && phase !== "end" && !hud.focus && (
          <section className="hud goal" aria-live="polite">
            <ol>{STEPS.map(([k, name], i) => <li key={k} data-state={phase === "incident" ? "off" : i < step ? "done" : i === step ? "on" : "off"}>{name}</li>)}</ol>
            {phase === "scan" && <>
              <div className="meter"><i style={{ width: `${hud.scanned * 100}%` }} /></div>
              {hud.lanes.total > 0 && <div className="meter lanes"><i style={{ width: `${(hud.lanes.done / hud.lanes.total) * 100}%` }} /></div>}
              <div className="stats"><span><b>{num(hud.scanned * 100, 0)}%</b> khu phố</span>{hud.lanes.total > 0 && <span><b>{hud.lanes.done}/{hud.lanes.total}</b> kiệt</span>}<span><b>{hud.people}/{total}</b> người</span><span><b>{clock(hud.time)}</b></span></div>
              {!hud.auto && <p className="wide">{hud.people < total ? "Bay tới vòng cam nhấp nháy trên bản đồ nhỏ: đó là tín hiệu kêu cứu gần nhất." : hud.scanned < 0.7 ? "Đã tìm đủ người. Quét thêm vùng tối tới khi đạt 70%." : "Hạ thấp dưới 80 m và bay dọc các kiệt để đo bề rộng."}</p>}
              <div className="wings" role="group" aria-label="Chọn UAV để theo dõi">{hud.fleet.jobs.map((j, i) => <button key={i} aria-pressed={hud.fleet.lead === i} onClick={act((e) => e.setLead(i))}>UAV {i + 1}<small>{!hud.auto && hud.fleet.lead === i ? "bạn lái" : JOB[j]}</small></button>)}</div>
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
            <ul className="chips">{(Object.keys(KINDS) as Kind[]).map((k) => <li key={k} data-none={!hud.hazards[k]}><i style={{ background: KINDS[k].color }} />{KINDS[k].name} <b>{hud.hazards[k]}</b></li>)}{photos.length > 0 && <li data-none={!hud.shots}><i className="snapped" />Ảnh YOLO <b>{hud.shots}</b></li>}<li><i className="wet" />Nước ngập</li><li><i className="home" />Trạm</li><li><i className="meet" />Điểm tập kết</li></ul>
          </section>)}

        {hud?.focus && <Brief f={hud.focus} photo={hud.focus.shot != null ? photos[hud.focus.shot] : undefined} onClose={act((e) => e.leave())} onTeam={(k) => engine.current?.setCam(`team:${k}`)} />}
        {hud?.cam === "overview" && (phase === "search" || phase === "drive" || (phase === "scan" && hud.lanes.latest == null)) && !tried && <p className="hint3d">Bấm vào nhãn, đoạn đường hoặc bản đồ nhỏ để xem gần</p>}

        <canvas className="hud radar" ref={map} width={420} height={390} hidden={!hud || phase === "ready"} aria-label="Bản đồ nhỏ" />

        <figure className="hud eye" hidden={!flying || !!hud?.focus}>
          <canvas ref={pip} aria-label="Hình từ camera UAV" />
          <figcaption><span className="rec">Camera UAV mô phỏng</span><span>cao {num(hud?.alt ?? 0, 0)} m</span></figcaption>
        </figure>

        {flying && !hud?.focus && hud?.shot != null && photos[hud.shot] && <div className="hud snap" key={hud.shot}><Photo img={photos[hud.shot]} /></div>}

        {phase === "scan" && hud?.lanes.latest != null && hud.shot == null && !hud.focus && <Lane run={run} graph={graph} id={hud.lanes.latest} />}
        {hud?.layer && hud.lanes.total > 0 && phase !== "ready" && phase !== "end" && <ul className="hud lanekey" aria-label="Màu của kiệt hẻm">{SIZES.map((v, k) => <li key={v.id}><i style={{ background: v.color }} />{fitText(k)}</li>)}</ul>}

        <ul className="toasts" aria-live="polite">{toasts.map((t) => <li key={t.id} className={t.tone}>{t.text}</li>)}</ul>

        {hud && (phase === "drive" || phase === "search") && (
          <ul className="hud squad">{hud.teams.map((t, k) => (
            <li key={k}><button aria-pressed={hud.cam === `team:${k}`} style={{ "--tone": TEAM_TONES[k] } as React.CSSProperties} onClick={act((e) => e.setCam(`team:${k}`))}>
              <span className="dot"><VehicleIcon vehicle={run.teams[k].vehicle} /></span>
              <span><b>{run.vehicles[run.teams[k].vehicle]}</b><small>{phase === "drive" ? status(t, spots, run.teams[k].vehicle === "boat") : "Chờ tuyến mới"}</small></span>
              <em title="Số người trên xe / số chỗ">{t.load}/{t.seats}</em></button></li>))}</ul>)}

        {hud?.dash && <Speed d={hud.dash} name={run.vehicles[run.teams[hud.dash.team].vehicle]} />}

        {phase === "end" && hud && !hud.focus && (
          <div className="cover low"><div className="card">
            <p className="eyebrow">Hoàn thành nhiệm vụ</p>
            <h1>{hud.home === hud.saved ? `${hud.saved}/${total} người đã về trạm an toàn` : `${hud.saved}/${total} người đã được đón`}</h1>
            <p>Sau {num(hud.minute, 0)} phút mô phỏng{run.epochs.length > 1 && ` và ${run.epochs.length - 1} lần nước lên`}. {hud.saved < total ? "Số còn lại nằm sau các đoạn đường bị chặn, hoặc đội không còn đủ thời gian và nhiên liệu." : "Không ai bị bỏ lại."}{hud.home < hud.saved && ` ${hud.saved - hud.home} người ${hud.shore ? `còn chờ xe ở điểm tập kết${hud.saved - hud.home > hud.shore ? " hoặc ở cùng đội" : ""}` : "còn ở cùng đội vì mọi lối về trạm đều bị chặn"}.`}</p>
            <ul className="score">{hud.teams.map((t, k) => <li key={k}><i style={{ background: TEAM_TONES[k] }} />{run.vehicles[run.teams[k].vehicle]}<b>{t.people} người{run.teams[k].vehicle === "boat" && t.people > 0 && " tới điểm tập kết"}</b></li>)}</ul>
            {hud.byHand && <p>Bạn tự lái quét xong khu phố trong <b>{clock(hud.time)}</b>. {best && best < hud.time ? `Kỷ lục trên máy này là ${clock(best)}.` : "Đây là kỷ lục mới trên máy này."}</p>}
            <div className="row"><button className="go" onClick={again}>Chơi lại</button><Link className="go ghost" href={scene.meta.name ? `/command/?area=${run.id.replace(/-dien-tap$/, "")}` : "/command"}>{replay ? "Về Phòng chỉ huy" : "Tự làm chỉ huy"}</Link></div>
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
        {phase === "scan" && hud && <div className="seg step" role="group" aria-label="Số UAV"><button aria-label="Bớt một UAV" disabled={hud.fleet.size <= 1} onClick={act((e) => e.setFleet(hud.fleet.size - 1))}>−</button><span>{hud.fleet.size} UAV</span><button aria-label="Thêm một UAV" disabled={hud.fleet.size >= MOST} onClick={act((e) => e.setFleet(hud.fleet.size + 1))}>+</button></div>}
        {playable && hud && hud.lanes.total > 0 && <button className="btn" aria-pressed={hud.layer} onClick={act((e) => e.setLayer(!hud.layer))}>{hud.layer ? "Ẩn màu kiệt" : "Hiện màu kiệt"}</button>}
        <span className="grow" />
        <Link className="btn" href={scene.meta.name ? `/command/?area=${run.id.replace(/-dien-tap$/, "")}` : "/command"}>Phòng chỉ huy</Link>
        <Link className="btn" href="/areas">Đổi địa bàn</Link>
        <div className="seg" role="group" aria-label="Thời điểm">{([["day", "Ngày"], ["dusk", "Hoàng hôn"], ["night", "Đêm"]] as const).map(([h, n]) => <button key={h} aria-pressed={hour === h} onClick={() => setHour(h)}>{n}</button>)}</div>
        <button className="btn" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? "Bật tiếng" : "Tắt tiếng"}</button>
        <button className="btn full3d" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.())}>Toàn màn hình</button>
      </div>

      <details className="panel looks">
        <summary>Hình ảnh: {plain ? "đang xem bản trước" : level ? LEVEL[level].toLowerCase() : "tự chọn"}</summary>
        <div className="tryrow">
          <div className="seg" role="group" aria-label="Mức hình ảnh">{(Object.keys(LEVELS) as Level[]).map((l) => <button key={l} aria-pressed={!plain && level === l} onClick={() => pickFx({ ...LEVELS[l] })}>{LEVEL[l]}</button>)}</div>
          <button className="btn" aria-pressed={plain} onClick={() => setPlain(!plain)}>{plain ? "Xem bản sau" : "Xem bản trước"}</button>
        </div>
        <ul className="fxlist">{FX.map((f) => <li key={f.id}><label><input type="checkbox" checked={!plain && fx[f.id]} onChange={(e) => pickFx({ ...fx, [f.id]: e.target.checked })} /><span><b>{f.name}</b>{f.heavy && <em>nặng máy</em>}<small>{f.hint}</small></span></label></li>)}</ul>
        <p className="muted">Các kỹ thuật này chỉ đổi cách vẽ, không đổi dữ liệu, mực nước hay tuyến cứu hộ. Vết vá, nắp cống và độ bóng của đường là minh họa. Ý tưởng theo bài <a href="https://annguyen.work/kol/series/saigon-drive/" target="_blank" rel="noreferrer">12 prompt của An À Ha</a>.</p>
      </details>
      <SatCheck scene={scene} here={here} />
      {hud && hud.lanes.total > 0 && <Lanes run={run} graph={graph} done={hud.lanes.done} ids={() => engine.current?.scannedLanes() ?? []} onShow={show} />}
      <details className="panel about">
        <summary>Phần nào là thật?</summary>
        <ul>
          <li>Thật, theo dữ liệu bản đồ mở: vị trí nhà, đường, hồ và tên {scene.meta.signs} cửa hàng dọc {street ? `đường ${street}` : "phố chính"}.</li>
          <li>{scene.meta.measured ? `Đo từ ảnh vệ tinh: chiều cao ${scene.meta.measured.toLocaleString("vi-VN")} nhà, sai số nguồn công bố trung bình 1,5 m, xem mục So với ảnh vệ tinh.` : `Ước lượng: chiều cao nhà, trừ ${scene.meta.known} công trình có ghi.`} Ước lượng: bề rộng lòng đường, và dãy nhà rộng được chia thành từng căn nhà ống.</li>
          {run.fleet && <li>Kiệt hẻm: vị trí và khoảng hở giữa hai dãy nhà đo trên bản đồ dấu nhà thật, chưa đối chiếu ngoài thực địa. Lòng đường xe đi được là ước lượng từ khoảng hở đó. Khoảng trống phía trên (dây điện, mái hiên, cổng) là giả định, vì chưa có dữ liệu nào ghi lại.</li>}
          {run.fleet && <li>Số UAV chỉ làm thay đổi thời gian quét, không làm thay đổi tuyến cứu hộ. Thời gian bay thật là ước tính: bay cao {num(run.fleet.spec.sweep_mps, 0)} m/s, bay dọc kiệt {num(run.fleet.spec.alley_mps, 0)} m/s, mỗi viên pin {num(run.fleet.spec.battery_min, 0)} phút.</li>}
          <li>Minh họa: mặt tiền, màu sơn, biển hiệu ở các phố khác, {scene.meta.trees === "canopy" ? "" : "cây, "}đèn, xe đỗ, khung trên hình camera UAV mô phỏng.</li>
          {own.length > 0 ? <li>YOLO thật: {own.length} ảnh UAV của bạn, {placed} ảnh đặt theo GPS trong ảnh{placed < own.length && `, ${own.length - placed} ảnh không có GPS nên chỗ đặt là mô phỏng`}. Đoạn nào YOLO báo bị chặn thì có đất đá trong cảnh và được tính khi tìm tuyến.</li>
            : photos.length > 0 && <li>YOLO thật: {photos.length} ảnh chụp từ UAV ở Florida sau bão Michael (2018), được YOLO nhận diện. Đoạn nào YOLO báo bị chặn thì có đất đá trong cảnh và được tính khi tìm tuyến. Chỗ đặt ảnh ở Đà Nẵng là mô phỏng.</li>}
          {typed && <li>Bạn nhập: vị trí và số người cần cứu.</li>}
          <li>Mô phỏng: {typed ? "" : "người gặp nạn, "}mực nước, cây đổ, nhà sập, đám cháy và rò điện do bộ sinh kịch bản tạo ra{scene.meta.name && ", trừ những chỗ bạn tự báo"}. Mặt đất coi như phẳng.</li>
          <li>Giả định: mỗi chuyến {run.teams.map((t) => `${run.vehicles[t.vehicle].toLowerCase()} chở ${t.seats} người`).join(", ")}, thời gian tăng giảm tốc, lùi, quay đầu và cho người lên xuống xe đã nằm trong lịch của thuật toán, tính theo bề rộng đường. Cảnh 3D xét thêm dấu nhà thật nên vài chỗ phải lùi lâu hơn lịch một chút, khi đó hình được chiếu nhanh hơn để giờ tới nơi vẫn khớp. Người đi bộ 60 m mỗi phút, tối đa 400 m.</li>
          <li>Tốc độ của xe: mức trung bình từng đoạn lấy đúng số mà thuật toán dùng (cấp đường, loại xe, ngập, đất đá, vật cản). Tăng giảm tốc, vào cua, khổ xe, bán kính quay và tốc độ lùi là ước lượng. Xe chỉ quay tại chỗ khi thân xe không chạm dấu nhà trên bản đồ, không thì lùi tới ngã rẽ gần nhất.</li>
          {run.schema === 4 && run.teams.some((t) => t.vehicle === "boat") && <li>Xuồng chỉ tự đi ở nơi nước sâu từ 35 cm. Trên đường khô, một xe kéo chở xuồng tới mép nước, mất 3 phút để hạ xuống. Xuồng trả người ở điểm tập kết, xe đường bộ đón tiếp về trạm.</li>}
          {run.schema === 4 && <li>Người chờ cứu chỉ được hướng dẫn đi bộ theo những đoạn không có nguy cơ nào được ghi nhận và không sát đám cháy, dây điện đứt hay nhà sập. Không có lối như vậy thì ở yên chờ đón. Đây là mô phỏng, không dùng để hướng dẫn người dân thật.</li>}
          {replay && <li>Diễn tập: tuyến của các đội lấy từ Phòng chỉ huy. Ngoài đời, UAV quét và các đội đi cùng lúc; ở đây chiếu lần lượt cho dễ theo dõi.</li>}
          <li>Từ kết quả của đề tài: đường nào xe nào đi được, quá trình đàn kiến tìm phương án và lịch chạy của từng đội, kể cả lúc nào xe đầy phải về trạm. Quét nhanh hay chậm không làm thay đổi phương án, chỉ ảnh hưởng thời gian quét của bạn.</li>
        </ul>
      </details>
    </div>
  );
}

/** Ảnh UAV thật và kết luận của YOLO về mặt đường. */
function Photo({ img }: { img: UavImage }) {
  const v = verdict(img.blocked);
  return <div className="photo"><UavShot img={img} /><p><b data-state={v.state}>YOLO: {v.text.replace(/^Đ/, "đ").replace(/^K/, "k")}</b>{img.road_width_m != null && <span>Mặt đường trong ảnh rộng khoảng {num(img.road_width_m)} m</span>}<small>{!img.src ? "Ảnh thật sau bão Michael, đặt vào phố mô phỏng" : img.pose.simulated ? "Ảnh của bạn, không có GPS nên chỗ đặt là mô phỏng" : "Ảnh của bạn, đặt theo GPS"}</small></p></div>;
}
/** Một câu về tình hình lúc bắt đầu, theo đúng những gì có trong kịch bản. */
function situation(run: Run) {
  const has = (k: string, least = 0.05) => run.epochs.some((e) => Object.values(e.edges).some((x) => (x.h[k] ?? 0) >= least));
  const list = [has("flood_m") && "ngập", has("tree") && "cây đổ", has("collapse") && "nhà sập", has("fire") && "cháy", has("electric") && "rò điện", has("debris") && "đất đá trên đường"].filter(Boolean) as string[];
  return list.length ? `Khu này đang có ${list.length > 1 ? `${list.slice(0, -1).join(", ")} và ${list.at(-1)}` : list[0]}.` : "Đường trong khu này còn thông thoáng.";
}
const LEVEL: Record<Level, string> = { light: "Nhẹ", medium: "Vừa", high: "Cao" };
const JOB = { sweep: "bay cao", alley: "quét kiệt", idle: "chờ" } as const;

/** Chọn số UAV trước khi bay, kèm thời gian bay thật ước tính. */
function FleetPick({ run, size, onSize, smart, onSmart }: { run: Run; size: number; onSize: (n: number) => void; smart: boolean; onSmart: (on: boolean) => void }) {
  const f = run.fleet?.fleets[size - 1], one = run.fleet?.fleets[0];
  return (
    <div className="fleet">
      <span id="uavs">Số UAV</span>
      <div className="seg" role="group" aria-labelledby="uavs">{Array.from({ length: MOST }, (_, i) => <button key={i} aria-pressed={size === i + 1} onClick={() => onSize(i + 1)}>{i + 1}</button>)}</div>
      {f && one && <p>Bay thật ước chừng <b>{num(f.minutes, 0)} phút</b>{size > 1 && ` (một UAV mất ${num(one.minutes, 0)} phút)`}, dùng {f.uavs.reduce((n, u) => n + u.batteries, 0)} viên pin, để quét khu phố và {num(run.fleet!.alley_km, 0)} km kiệt hẻm.</p>}
      <span id="order">Cách quét</span>
      <div className="seg" role="group" aria-labelledby="order">{([[false, "Quét đều"], [true, "Ưu tiên (thử nghiệm)"]] as const).map(([on, name]) => <button key={name} aria-pressed={smart === on} onClick={() => onSmart(on)}>{name}</button>)}</div>
      {smart && <p>UAV tới trước những đoạn đường có thể làm đổi tuyến cứu hộ, đổi lại quét kín cả khu lâu hơn.</p>}
    </div>
  );
}
function Specs({ list }: { list: Spec[] }) {
  return <dl className="specs">{list.map((s) => <div key={s.name}><dt>{s.name}</dt><dd><b>{s.value}</b>{/\d/.test(s.value) && <> <small data-origin={s.origin}>{ORIGIN[s.origin]}</small></>}</dd></div>)}</dl>;
}
/** Đoạn kiệt vừa quét xong. */
function Lane({ run, graph, id }: { run: Run; graph: Graph; id: number }) {
  const k = largest(run, id);
  return (
    <section className="hud lane" style={{ "--tone": tone(k) } as React.CSSProperties} aria-label="Đoạn kiệt vừa quét">
      <h2>{streetOf(graph, id)}</h2><Specs list={specs(graph, id)} />
      <ul className="fits">{SIZES.map((v) => { const s = fit(run, id, v.id).state; return <li key={v.id} data-state={s} title={`${v.name}: ${PASS[s].toLowerCase()}`}>{v.id === "foot" ? "Đi bộ" : <VehicleIcon vehicle={v.id} />}</li>; })}</ul>
    </section>
  );
}
/** Bảng thông số mọi đoạn kiệt đã quét. */
const Lanes = memo(function Lanes({ run, graph, done, ids, onShow }: { run: Run; graph: Graph; done: number; ids: () => number[]; onShow: (id: number) => void }) {
  const all = useMemo(() => table(run, graph), [run, graph]), [open, setOpen] = useState(false), [size, setSize] = useState(-1), [word, setWord] = useState(""), [most, setMost] = useState(50);
  const seen = open ? new Set(ids()) : null, rows = seen ? all.filter((r) => seen.has(r.id)) : [], q = word.trim().toLowerCase();
  const shown = rows.filter((r) => (size < 0 || r.size === size) && (!q || r.name.toLowerCase().includes(q))).sort((a, b) => a.width - b.width || a.name.localeCompare(b.name, "vi", { numeric: true }));
  const save = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv(run, graph, shown)], { type: "text/csv;charset=utf-8" })); a.download = `ho-so-kiet-hem-${run.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  return (
    <details className="panel lanes3d" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Hồ sơ kiệt hẻm: đã quét {done}/{all.length} đoạn</summary>
      {open && (rows.length === 0 ? <p className="muted">Chưa quét đoạn nào. Bắt đầu nhiệm vụ để UAV bay dọc các kiệt.</p> : <>
        <div className="tryrow">
          <label className="find">Tìm theo tên <input type="search" value={word} placeholder="Kiệt 299" onChange={(e) => setWord(e.target.value)} /></label>
          <label className="find">Xe vào được <select value={size} onChange={(e) => setSize(+e.target.value)}><option value={-1}>Tất cả</option>{[...SIZES.keys(), SIZES.length].map((k) => { const n = rows.filter((r) => r.size === k).length; return n > 0 && <option key={k} value={k}>{fitText(k)} ({n})</option>; })}</select></label>
          <button className="btn" disabled={!shown.length} onClick={save}>Tải bảng (CSV)</button>
        </div>
        {shown.length === 0 ? <p className="muted">Không có đoạn nào khớp.</p> : <div className="scroll"><table>
          <thead><tr><th>Đoạn</th><th>Dài</th><th>Giữa hai dãy nhà<small>đo trên bản đồ</small></th><th>Lòng đường<small>ước lượng hoặc giả định</small></th><th>Trống phía trên<small>giả định</small></th><th>Xe vào được</th></tr></thead>
          <tbody>{shown.slice(0, most).map((r) => <tr key={r.id}><td><button className="linkish" onClick={() => onShow(r.id)}>{r.name}</button></td><td>{num(r.len, 0)} m</td><td>{r.wall == null ? "chưa đo được" : `${num(r.wall)} m`}</td><td>{num(r.width)} m</td><td>{r.clear == null ? "" : `${num(r.clear)} m`}</td><td><span className="swatch"><i style={{ background: tone(r.size) }} />{fitText(r.size)}</span></td></tr>)}</tbody>
        </table></div>}
        {shown.length > most && <button className="btn" onClick={() => setMost(most + 100)}>Xem thêm {shown.length - most} đoạn</button>}
        <p className="muted">Chưa tính ngập và sự cố; bấm vào tên đoạn để xem tình trạng lúc này. Trước khi cho xe lớn vào kiệt hẹp, cần người kiểm tra tại chỗ.</p>
      </>)}
    </details>
  );
}, (a, b) => a.done === b.done && a.run === b.run && a.graph === b.graph);

const PASS = { AVAILABLE: "Đi được", CONDITIONAL: "Đi chậm", BLOCKED: "Không qua được" } as const;
/** Hiện trạng và cảnh báo của nơi vừa bấm vào. */
function Brief({ f, photo, onClose, onTeam }: { f: Report; photo?: UavImage; onClose: () => void; onTeam: (k: number) => void }) {
  return (
    <section className="hud brief" style={{ "--tone": f.tone } as React.CSSProperties} aria-label="Cảnh báo khu vực">
      <button className="shut" onClick={onClose} aria-label="Đóng, quay lại góc nhìn trước"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <h2>{f.title}</h2><p className="where">{f.place}</p>
      <p className="level" data-level={f.level}>{f.verdict}</p>
      {photo && <Photo img={photo} />}
      {f.specs && <><p className="suits">Khi không có sự cố: <b>{f.suits}</b></p><Specs list={f.specs} /></>}
      {f.alerts.length > 0 && <ul>{f.alerts.map((a) => <li key={a}>{a}</li>)}</ul>}
      {f.status && <p className="aid">{f.status} {f.team != null && <button onClick={() => onTeam(f.team!)}>Đi theo đội này</button>}</p>}
      {f.roads.length > 0 && <><h3>{f.roadsOf}</h3><dl>{f.roads.map((r) => <div key={r.state + r.why}><dt>{r.vehicles.join(", ")}</dt><dd data-state={r.state}><b>{PASS[r.state]}</b>{r.why && <small>{r.why}</small>}</dd></div>)}</dl></>}
    </section>
  );
}

function status(t: TeamHud, places: string[], boat: boolean) {
  if (t.board) return `Người đang ${t.board.down ? "xuống" : "lên"} ${boat ? "xuồng" : "xe"}: ${t.board.done}/${t.board.of}`;
  if (t.doing === "wait") return "Chưa được giao điểm nào";
  if (t.doing === "done") return !t.back ? "Giữ người trên xe, chưa có lối về" : boat ? "Đã xong việc, chờ ở điểm tập kết" : `Đã về trạm, chở được ${t.people} người`;
  const at = t.site == null ? "" : places[t.site].replace(/^Đường /, "");
  if (t.doing === "launch") return "Đang hạ hoặc kéo xuồng ở mép nước";
  if (t.doing === "hold") return `Chờ người tới ${at}`;
  if (t.doing === "drop") return `Đang đưa người lên ${at}`;
  if (t.tow) return at ? `Xe kéo đang chở xuồng, để tới ${at}` : "Xe kéo đang chở xuồng ra mép nước";
  if (t.doing === "home" && at) return `Đang đưa ${t.load} người tới ${at}`;
  if (t.doing === "home") return t.load ? `Đang đưa ${t.load} người về trạm` : "Đang về trạm";
  return t.site == null ? "Đang tìm chỗ dừng" : `${t.doing === "serve" ? "Đang đón người ở" : t.again ? "Quay lại đón tiếp ở" : "Đang tới"} ${places[t.site].replace(/^Đường /, "")}`;
}

const GEAR = { go: "Đang chạy", care: "Đi cẩn thận", back: "Đang lùi", turn: "Đang quay đầu", stop: "Dừng" } as const;
/** Thanh tốc độ của phương tiện đang xem gần. Vạch trắng là mức mà thuật toán dùng để tính giờ trên đoạn đường này. */
function Speed({ d, name }: { d: Dash; name: string }) {
  const at = (x: number) => `${Math.min(100, (x / d.top) * 100)}%`, kmh = Math.round(d.kmh);
  return (
    <section className="hud dash" data-state={d.state} style={{ "--tone": TEAM_TONES[d.team] } as React.CSSProperties} aria-label="Tốc độ phương tiện">
      <p className="top"><b>{name}</b><span>{GEAR[d.state]}</span></p>
      <p className="kmh"><b>{kmh}</b> km/h{d.limit != null && <small>mức của đoạn này {num(d.limit, 0)} km/h</small>}</p>
      <div className="bar" role="meter" aria-label={`Tốc độ ${name}`} aria-valuemin={0} aria-valuemax={d.top} aria-valuenow={kmh}><i style={{ width: at(d.kmh) }} />{d.limit != null && <s style={{ left: at(d.limit) }} />}</div>
      <p className="scale"><span>0</span><span>{d.top}</span></p>
      <p className="note">{d.note}</p>
      {d.lapse != null && <p className="lapse">Hình chạy nhanh gấp {num(d.lapse, d.lapse % 1 ? 1 : 0)} lần thật</p>}
    </section>
  );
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
