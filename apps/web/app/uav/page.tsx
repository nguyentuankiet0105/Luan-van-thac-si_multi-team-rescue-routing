"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Status } from "@/components/ui";
import { Legend, LiveShot, UavShot } from "@/components/UavShot";
import { dataUrl, num, useJson } from "@/lib/data";
import type { Evaluation, Graph, Observations } from "@/lib/types";
import { groundWidth, roadWidthPx } from "@/lib/width";
import { CLASSES, detect, type Live, MIN_ROAD, verdict } from "@/lib/yolo";

const UavMap = dynamic(() => import("@/components/UavMap"), { ssr: false, loading: () => <div className="mapwrap" /> });

export default function Uav() {
  const { data, error } = useJson<Observations>("/api/uav"), test = useJson<Evaluation>("/api/uav/evaluation").data;
  const graph = useJson<Graph>(data?.graph ? `/api/graphs/${data.graph}` : null);
  const [picked, setPicked] = useState<number>(), [plain, setPlain] = useState(false);
  const pick = useCallback((k: number) => setPicked(k), []);
  if (!data) return <Status error={error} what="ảnh UAV" />;
  const images = data.images ?? [];
  if (!images.length) return <p className="status">Chưa có kết quả nhận diện. Chạy lệnh <b>uav</b> trong README để tạo.</p>;
  const i = picked ?? Math.max(0, images.findIndex((m) => verdict(m.blocked).state === "BLOCKED")), img = images[i], said = verdict(img.blocked);
  const real = img.truth && verdict(img.truth.blocked).state, name = img.edge != null && graph.data?.edges[img.edge]?.name;
  return (
    <div className="stack">
      <div>
        <h1>Từ ảnh UAV thật tới bản đồ cứu hộ</h1>
        <p className="lead">YOLOv8 đọc ảnh chụp từ UAV sau bão và tìm mặt đường bị chặn. Kết quả đi vào hệ chuyên gia, rồi vào tuyến của các đội ở khu Hàm Nghi.</p>
      </div>
      <ul className="facts">
        <li><b>{images.length}</b> ảnh thật trên bản đồ</li>
        <li><b>{images.filter((m) => verdict(m.blocked).state === "BLOCKED").length}</b> đoạn đường YOLO báo bị chặn</li>
        {test && <li><b>{test.road_test.tp}/{test.road_test.tp + test.road_test.fn}</b> ảnh có đường bị chặn được YOLO tìm ra khi kiểm tra</li>}
      </ul>
      <div className="sim">
        {graph.data ? <UavMap graph={graph.data} images={images} selected={i} onPick={pick} /> : <Status error={graph.error} what="bản đồ" />}
        <aside className="side"><section className="panel">
          <div className="shothead"><h2>Ảnh {i + 1}{name && `, ${name}`}</h2>
            <span className="seg"><button aria-label="Ảnh trước" onClick={() => setPicked((i + images.length - 1) % images.length)}>‹</button><button aria-label="Ảnh sau" onClick={() => setPicked((i + 1) % images.length)}>›</button></span></div>
          <UavShot img={img} plain={plain} />
          <ul className="verdicts">
            <li><span>YOLO</span><span className={`state ${said.state}`}>{said.text}</span></li>
            {real && <li><span>Người gán nhãn</span><span className={`state ${real}`}>{verdict(img.truth!.blocked).text}</span></li>}
            {real && real !== said.state && <li><b>YOLO nhận sai ảnh này.</b></li>}
          </ul>
          {img.road_width_m != null && <p><b>Mặt đường rộng khoảng {num(img.road_width_m)} m.</b> <span className="muted">Ước lượng từ mặt nạ YOLO, với độ cao bay {num(img.pose.altitude_m, 0)} m cũng là ước lượng.</span></p>}
          <Legend only={[...new Set(img.detections.map((d) => d.cls))]} />
          <label className="check"><input type="checkbox" checked={plain} onChange={(e) => setPlain(e.target.checked)} /> Chỉ xem ảnh gốc</label>
          <p className="muted">Ảnh chụp ở Florida sau bão Michael (10/2018), không phải ở Đà Nẵng. Vị trí đặt trên bản đồ là mô phỏng. {data.source}</p>
        </section></aside>
      </div>
      <Try images={images.map((m) => m.file)} conf={test?.conf ?? 0.1} />
      {test && <Quality t={test} />}
    </div>
  );
}

/** Chạy mô hình ngay trong trình duyệt, trên ảnh có sẵn hoặc ảnh của người xem. */
function Try({ images, conf }: { images: string[]; conf: number }) {
  const [high, setHigh] = useState("55"), [fov, setFov] = useState("66");
  const [shot, setShot] = useState<{ src: string; own: boolean }>(), [live, setLive] = useState<Live | null>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState("");
  const file = useRef<HTMLInputElement>(null), turn = useRef(0), next = useRef(0), own = useRef("");
  useEffect(() => () => URL.revokeObjectURL(own.current), []);
  const run = async (src: string, get: () => Promise<Blob>, mine: boolean) => {
    const me = ++turn.current; setShot({ src, own: mine }); setLive(null); setFailed(""); setBusy(true);
    try { const r = await detect(await get(), conf); if (me === turn.current) setLive(r); }
    catch { if (me === turn.current) setFailed("Không đọc được ảnh hoặc trình duyệt không chạy được mô hình. Hãy thử ảnh JPG hoặc PNG khác."); }
    if (me === turn.current) setBusy(false);
  };
  const sample = () => { const src = dataUrl(`/api/uav/images/${images[next.current++ % images.length]}`); void run(src, () => fetch(src).then((r) => r.blob()), false); };
  const open = (f?: File) => { if (!f) return; URL.revokeObjectURL(own.current); own.current = URL.createObjectURL(f); void run(own.current, async () => f, true); };
  const count = new Map<string, number>(); for (const d of live?.detections ?? []) count.set(d.cls, (count.get(d.cls) ?? 0) + 1);
  const px = useMemo(() => live && live.road.seen >= MIN_ROAD ? roadWidthPx(Uint8Array.from(live.mask, (id) => +(id > 0 && ["road_clear", "road_blocked", "vehicle"].includes(live.detections[id - 1].cls))), live.maskWidth, live.maskHeight) : null, [live]);
  const alt = Number(high.replace(",", ".")), angle = Number(fov.replace(",", ".")), wide = live && px && alt > 0 && angle > 0 && angle < 170 ? (px * groundWidth(alt, angle)) / live.maskWidth : null;
  const said = live && verdict(live.road.seen >= MIN_ROAD ? live.road.blocked : null);
  return (
    <section className="panel" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
      <h2>Tự chạy YOLO trên máy bạn</h2>
      <p className="muted">Mô hình chạy ngay trong trình duyệt, ảnh của bạn không được gửi đi đâu. Lần đầu cần tải khoảng 30 MB. Hợp nhất với ảnh chụp thẳng từ trên xuống.</p>
      <div className="tryrow">
        <button className="btn primary" disabled={busy} onClick={() => file.current?.click()}>Chọn ảnh của bạn</button>
        <button className="btn" disabled={busy} onClick={sample}>{shot && !shot.own ? "Ảnh mẫu khác" : "Thử ảnh mẫu"}</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { open(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {shot && <div className="try">
        <LiveShot src={shot.src} live={live} />
        <div aria-live="polite">
          {busy && <p>Đang nhận diện…</p>}
          {failed && <p className="error">{failed}</p>}
          {live && said && <>
            <p><span className={`state ${said.state}`}>{said.text}</span></p>
            <div className="tryrow"><label className="find">Độ cao bay (m) <input inputMode="decimal" value={high} onChange={(e) => setHigh(e.target.value)} /></label><label className="find">Góc nhìn ngang (độ) <input inputMode="decimal" value={fov} onChange={(e) => setFov(e.target.value)} /></label></div>
            {wide ? <><p><b>Mặt đường rộng khoảng {num(wide)} m.</b> {wide >= 3.5 ? "Đủ rộng cho xe hạng nặng" : wide >= 2.4 ? "Vừa bán tải, xe hạng nặng không vào được" : wide >= 0.8 ? "Chỉ vừa xe máy" : "Chỉ đi bộ được"}, xét riêng bề rộng.</p><p className="muted">Độ cao nhập sai 10% thì bề rộng cũng sai 10%. Ảnh chụp từ trên không cho biết khoảng trống phía trên đường.</p></> : <p className="muted">Không đo được bề rộng: ảnh không thấy đủ mặt đường, hoặc độ cao và góc nhìn chưa hợp lệ.</p>}
            <ul className="verdicts">{count.size ? [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k}><span className="swatch"><i style={{ background: CLASSES[k].color }} />{CLASSES[k].name}</span><b>{n}</b></li>) : <li>Không nhận ra đối tượng nào.</li>}</ul>
            <p className="muted">Xử lý trong {num(live.ms / 1000, 1)} giây.</p></>}
        </div>
      </div>}
    </section>
  );
}

function Quality({ t }: { t: Evaluation }) {
  const r = t.road_test, bad = r.tp + r.fn;
  return (
    <section className="panel">
      <h2>YOLO đúng tới đâu?</h2>
      <p>Đo trên {t.split.test} ảnh chụp ở những khu vực mô hình chưa từng thấy. Trong {bad} ảnh có đường bị chặn, YOLO tìm ra {r.tp} và bỏ sót {r.fn}. Trong {r.images - bad} ảnh đường thông, YOLO báo nhầm {r.fp}. Vì còn bỏ sót, kết quả chỉ nên dùng để gợi ý cho người chỉ huy.</p>
      <div className="scroll"><table>
        <thead><tr><th>Đối tượng</th><th>Số lượng trong tập kiểm tra</th><th>AP50, khung</th><th>AP50, mặt nạ</th></tr></thead>
        <tbody>{Object.keys(CLASSES).filter((k) => t.classes[k]).map((k) => <tr key={k}><td><span className="swatch"><i style={{ background: CLASSES[k].color }} />{CLASSES[k].name}</span></td><td>{t.classes[k].objects}</td><td>{num(t.classes[k].box50, 3)}</td><td>{num(t.classes[k].mask50, 3)}</td></tr>)}
          <tr><td><b>Trung bình (mAP50)</b></td><td /><td><b>{num(t.box.map50, 3)}</b></td><td><b>{num(t.mask.map50, 3)}</b></td></tr></tbody>
      </table></div>
      <p className="muted">AP50 từ 0 đến 1, càng cao càng tốt. Dữ liệu: RescueNet, {num(t.split.train, 0)} ảnh để học, {t.split.val} ảnh để chọn mô hình. Ảnh kiểm tra không chụp chồng lên ảnh đã học.</p>
    </section>
  );
}
