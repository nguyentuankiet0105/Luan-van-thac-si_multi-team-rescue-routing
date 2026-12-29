"use client";
import { useEffect, useRef, useState } from "react";
import { STATE, num } from "@/lib/data";
import { StreetEngine } from "@/lib/street3d/engine";
import type { Picked, StreetData, View } from "@/lib/street3d/types";
import { VehicleBadge } from "./ui";

export default function Street3D({ data }: { data: StreetData }) {
  const stage = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), engine = useRef<StreetEngine | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View | null>("overview");
  const [walk, setWalk] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [night, setNight] = useState(false);
  const [depth, setDepth] = useState(0);
  const [picked, setPicked] = useState<Picked | null>(null);

  useEffect(() => {
    try { engine.current = new StreetEngine(box.current!, data, { onPick: setPicked, onWalk: setWalk, onView: setView }); } catch { setFailed(true); return; }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    return () => { engine.current?.dispose(); engine.current = null; };
  }, [data]);
  useEffect(() => engine.current?.setPlaying(playing), [playing, data]);
  useEffect(() => engine.current?.setNight(night), [night, data]);
  useEffect(() => engine.current?.setDepth(depth), [depth, data]);

  const go = (v: View) => { setView(v); engine.current?.setView(v); };
  const vehicles = Object.entries(data.flood.vehicles), at = Math.round(depth / data.flood.step);
  const max = (vehicles[0][1].states.length - 1) * data.flood.step;
  return (
    <div className="sim">
      <div className="stage stage3d" ref={stage}>
        <div className="mapwrap scene3d" ref={box}>
          {failed && <p className="status error" role="alert">Trình duyệt này không bật được đồ họa 3D (WebGL). Hãy thử Chrome hoặc Edge bản mới, hoặc bật tăng tốc phần cứng.</p>}
          {picked && (
            <section className="panel picked3d" aria-label="Tòa nhà đã chọn">
              <div className="cardhead"><h2>{picked.name || "Nhà chưa có tên trên bản đồ"}</h2><button className="btn" onClick={() => setPicked(null)}>Đóng</button></div>
              <p>Cao {picked.estimated ? "khoảng " : ""}{num(picked.height, 0)} m{picked.estimated ? ", ước lượng từ diện tích nền" : ", theo dữ liệu bản đồ"}.</p>
            </section>)}
          <p className="credit3d">{data.meta.attribution}</p>
        </div>
        <div className="player">
          <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Tạm dừng" : "Chạy"}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
          </button>
          <div className="scrub">
            <div className="scrubtop">
              <div className="seg" role="group" aria-label="Góc nhìn">
                <button aria-pressed={view === "overview"} onClick={() => go("overview")}>Toàn cảnh</button>
                <button aria-pressed={view === "walk"} onClick={() => { setPlaying(true); go("walk"); }}>Đi dọc phố</button>
              </div>
              <span className="muted">{Math.round(walk * data.meta.length_m).toLocaleString("vi-VN")} / {data.meta.length_m.toLocaleString("vi-VN")} m</span>
            </div>
            <input type="range" min={0} max={1} step={0.001} value={walk} aria-label="Vị trí trên phố" aria-valuetext={`${Math.round(walk * data.meta.length_m)} m`}
              style={{ "--done": `${walk * 100}%` } as React.CSSProperties}
              onChange={(e) => { const f = Number(e.target.value); setWalk(f); engine.current?.setWalk(f); if (view !== "walk") go("walk"); }} />
          </div>
          <div className="seg" role="group" aria-label="Thời điểm">
            <button aria-pressed={!night} onClick={() => setNight(false)}>Ngày</button>
            <button aria-pressed={night} onClick={() => setNight(true)}>Đêm</button>
          </div>
          <button className="btn full3d" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.())}>Toàn màn hình</button>
        </div>
      </div>
      <aside className="side">
        <section className="panel">
          <h1>Đường Bạch Đằng, Đà Nẵng</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>{view === "walk" ? "Kéo để nhìn quanh, kéo thanh trượt để tới chỗ khác trên phố." : "Kéo để xoay, lăn chuột để phóng to. Bấm vào nhà để xem chiều cao, bấm tên để bay tới."}</p>
        </section>
        <section className="panel">
          <div className="counter"><span>Nước ngập trên mặt đường</span><b>{num(depth, 2)} m</b></div>
          <input type="range" min={0} max={max} step={data.flood.step} value={depth} aria-label="Mực nước ngập" aria-valuetext={`${num(depth, 2)} mét`}
            style={{ "--done": `${(depth / max) * 100}%` } as React.CSSProperties} onChange={(e) => setDepth(Number(e.target.value))} />
          <ul className="teams">
            {vehicles.map(([kind, v], k) => {
              const s = v.states[at], dry = kind === "boat" && s !== "AVAILABLE";
              return (
                <li key={kind}>
                  <button aria-pressed={view === `car:${kind}`} title={`Đi theo ${v.label.toLowerCase()}`} onClick={() => go(`car:${kind}`)}>
                    <VehicleBadge vehicle={kind} k={k} />
                    <span className="who"><b>{v.label}</b><span className={`state3d ${s}`}>{dry ? "Phố chưa đủ nước, chờ dưới sông" : s === "BLOCKED" ? "Bị chặn, chờ trên Cầu Rồng" : STATE[s]}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="muted">Kết luận lấy từ hệ chuyên gia của đề tài. Bấm vào một xe để đi theo.</p>
        </section>
        <details className="panel">
          <summary>Phần nào là thật?</summary>
          <ul>
            <li>Thật: vị trí và hình dạng {data.meta.buildings.toLocaleString("vi-VN")} khối nhà, đường, bờ sông, vị trí hai cây cầu.</li>
            <li>Ước lượng: chiều cao nhà. Dữ liệu chỉ ghi chiều cao của {data.meta.known} khối.</li>
            <li>Minh họa: mặt tiền, màu sơn, cây, đèn, hình dáng chi tiết của cầu.</li>
            <li>Giả định: nước ngập đều cả khu, mặt đất phẳng. Đây không phải mô phỏng thủy lực.</li>
          </ul>
        </details>
      </aside>
    </div>
  );
}
