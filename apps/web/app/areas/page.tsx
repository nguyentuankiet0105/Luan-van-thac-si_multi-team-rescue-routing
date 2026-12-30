"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AreaMap, AreaSetup, type Draft, NO_PHOTO, Notes, Progress, STEPS, type Work } from "@/components/AreaSetup";
import { AreaError, cancel, makePlace, makePlan } from "@/lib/area/client";
import { type Found, readCoords, search } from "@/lib/area/search";
import { type Head, dropArea, fromFile, getArea, listAreas, newId, putArea, toFile } from "@/lib/area/store";
import { type AreaFile, DEFAULTS, type LatLon, type Mark, type Step } from "@/lib/area/types";
import { num, useJson } from "@/lib/data";
import type { Evaluation } from "@/lib/types";

const PRESETS: (LatLon & { name: string })[] = [
  { name: "Phố cổ Hội An", lat: 15.879, lon: 108.3275 }, { name: "Bờ nam sông Hương, Huế", lat: 16.4637, lon: 107.5905 },
  { name: "Liên Chiểu, Đà Nẵng", lat: 16.0735, lon: 108.1505 }, { name: "Trung tâm Quảng Ngãi", lat: 15.1205, lon: 108.7995 },
];
const SIZES = [[1000, "1 km"], [1400, "1,4 km"], [2000, "2 km"]] as const, NO_MARK: Mark[] = [], nothing = () => {};

export default function Areas() {
  const router = useRouter(), conf = useJson<Evaluation>("/api/uav/evaluation").data?.conf ?? 0.1;
  const [heads, setHeads] = useState<Head[]>([]), [at, setAt] = useState<LatLon & { name: string }>(PRESETS[0]), [size, setSize] = useState<number>(1400), [draft, setDraft] = useState<Draft | null>(null);
  const [step, setStep] = useState<Work>(null), [note, setNote] = useState(""), [failed, setFailed] = useState(""), file = useRef<HTMLInputElement>(null), turn = useRef(0);
  const reload = useCallback(() => { listAreas().then(setHeads, () => setFailed("Trình duyệt đang chặn lưu trữ nên không giữ được địa bàn. Hãy tắt chế độ ẩn danh rồi tải lại trang.")); }, []);
  useEffect(reload, [reload]);
  useEffect(() => cancel, []);

  /** Chạy một việc: hiện lỗi dễ hiểu, và bỏ qua kết quả nếu người dùng đã bấm Hủy. */
  const guard = async (what: string, f: (alive: () => boolean) => Promise<void>) => {
    const me = ++turn.current, alive = () => me === turn.current; setFailed(""); setNote("");
    try { await f(alive); } catch (e) { if (alive()) { console.error(e); setFailed(e instanceof AreaError ? e.message : what); } }
    if (alive()) setStep(null);
  };
  const tell = (alive: () => boolean) => (s: Step, mb = 0) => { if (alive()) setStep({ s, mb }); };
  const build = () => guard("Không dựng được khu này. Kiểm tra kết nối mạng rồi thử lại.", async (alive) => {
    const id = newId(), name = at.name.trim() || "Địa bàn mới"; setStep({ s: "data", mb: 0 });
    const place = await makePlace({ id, name, lat: at.lat, lon: at.lon, size }, tell(alive));
    if (alive()) setDraft({ schema: 1, id, name, center: [at.lat, at.lon], size, saved: 0, options: DEFAULTS, marks: [], inputs: [], photos: {}, uav: null, ...place });
  });
  const stop = () => { turn.current++; cancel(); setStep(null); };
  const plan = (d: Draft, go: boolean) => guard("Không lập được kế hoạch. Hãy đổi lựa chọn rồi thử lại.", async (alive) => {
    const done = await makePlan({ graph: d.graph, name: d.name, options: d.options, marks: d.marks, photos: d.inputs }, tell(alive)); if (!alive()) return;
    const area: AreaFile = { ...d, ...done, saved: Date.now() }; setDraft(area);
    try { await putArea(area); } catch { throw new AreaError("Trình duyệt không còn chỗ để lưu địa bàn này. Hãy xóa bớt địa bàn cũ."); }
    reload(); if (go) { router.push(`/mission/?area=${area.id}`); return; }
    const out = done.uav?.outside?.length ?? 0; setNote(`Đã lưu.${out ? ` ${out} ảnh chụp ngoài khu này hoặc xa đường nên không được dùng.` : ""}`);
  });
  const edit = (id: string) => guard("Không mở được địa bàn này.", async () => { const a = await getArea(id); if (a) setDraft(a); });
  const save = (id: string) => guard("Không lưu được file.", async () => {
    const a = await getArea(id); if (!a) return;
    const url = URL.createObjectURL(await toFile(a)), l = document.createElement("a"); l.href = url; l.download = `${a.name.replace(/[\\/:*?"<>|]/g, "").slice(0, 60)}.diaban.json.gz`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
  const load = (f: File) => guard("Không mở được file này.", async () => {
    let a = await fromFile(f).catch((e: Error) => { throw new AreaError(e.message); });
    if (await getArea(a.id)) a = { ...a, id: newId() }; // không ghi đè bản đang có
    await putArea(a); reload(); setNote(`Đã mở "${a.name}".`);
  });

  if (draft) return <AreaSetup d={draft} set={setDraft} conf={conf} step={step} note={note} failed={failed} plan={(go) => void plan(draft, go)} fail={setFailed} back={() => { stop(); setDraft(null); setNote(""); setFailed(""); }} />;
  return (
    <div className="stack">
      <div><h1>Chọn địa bàn cứu hộ</h1>
        <p className="lead">Chọn một khu bất kỳ, trang sẽ dựng phố 3D từ dữ liệu bản đồ mở rồi tìm tuyến cho các đội. Mọi việc tính ngay trên máy bạn.</p></div>
      <div className="sim">
        <AreaMap lat={at.lat} lon={at.lon} size={size} marks={NO_MARK} photos={NO_PHOTO} onPick={(p) => { if (!step) setAt({ ...p, name: PRESETS.some((q) => q.name === at.name) ? "" : at.name }); }} onDrop={nothing} />
        <aside className="side">
          <section className="panel" aria-label="Địa bàn đang có">
            <div className="shothead"><h2>Địa bàn đang có</h2><button className="btn" onClick={() => file.current?.click()}>Mở file</button></div>
            <input ref={file} type="file" accept=".json,.gz" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f); e.target.value = ""; }} />
            <ul className="arealist">
              <li><div><b>Đường Hàm Nghi, Đà Nẵng</b><small>Địa bàn mặc định, có ảnh YOLO</small></div><span className="acts"><Link className="btn primary" href="/mission">Vào 3D</Link></span></li>
              {heads.map((h) => <li key={h.id}><div><b>{h.name}</b><small>{h.buildings.toLocaleString("vi-VN")} nhà, {h.people} người cần cứu{h.photos > 0 && `, ${h.photos} ảnh UAV`}</small></div>
                <span className="acts"><Link className="btn primary" href={`/mission/?area=${h.id}`}>Vào 3D</Link><Link className="btn" href={`/command/?area=${h.id}`}>Chỉ huy</Link><button className="btn" onClick={() => void edit(h.id)}>Sửa</button><button className="btn" onClick={() => void save(h.id)}>Lưu file</button><Remove onYes={() => void dropArea(h.id).then(reload)} /></span></li>)}
            </ul>
            <p className="muted">Địa bàn bạn tạo nằm trong trình duyệt này. Lưu thành file để mở ở máy khác hoặc gửi cho người khác.</p>
          </section>
          <section className="panel form">
            <h2>Tạo địa bàn mới</h2>
            <Finder onFound={setAt} />
            <div className="picks">{PRESETS.map((p) => <button key={p.name} className="btn" aria-pressed={p.name === at.name} disabled={!!step} onClick={() => setAt(p)}>{p.name}</button>)}</div>
            <p className="muted">Hoặc bấm lên bản đồ để dời khung. Tâm khung: {num(at.lat, 4)}; {num(at.lon, 4)}</p>
            <label>Tên địa bàn<input type="text" value={at.name} maxLength={60} placeholder="Địa bàn mới" onChange={(e) => setAt({ ...at, name: e.target.value })} /></label>
            <div><span className="lab">Cạnh khung</span><div className="seg" role="group" aria-label="Cạnh khung">{SIZES.map(([m, t]) => <button key={m} aria-pressed={size === m} disabled={!!step} onClick={() => setSize(m)}>{t}</button>)}</div></div>
            {step ? <Progress step={step} steps={STEPS.slice(0, 3)} onStop={stop} /> : <button className="btn primary big" onClick={() => void build()}>Dựng khu này</button>}
            <p className="muted">Tải khoảng 30 đến 80 MB và mất chừng một phút, máy yếu thì lâu hơn. Khung càng rộng, cảnh 3D càng nặng.</p>
            <Notes note={note} failed={failed} />
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Nút xóa hỏi lại ngay tại chỗ. */
function Remove({ onYes }: { onYes: () => void }) {
  const [sure, setSure] = useState(false);
  return sure ? <><button className="btn danger" onClick={onYes}>Xóa hẳn</button><button className="btn" onClick={() => setSure(false)}>Giữ lại</button></> : <button className="btn" onClick={() => setSure(true)}>Xóa</button>;
}

function Finder({ onFound }: { onFound: (p: LatLon & { name: string }) => void }) {
  const [q, setQ] = useState(""), [list, setList] = useState<Found[]>([]), [bad, setBad] = useState("");
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBad(""); setList([]); if (!q.trim()) return;
    const p = readCoords(q); if (p) { onFound({ ...p, name: "" }); return; }
    try { const l = await search(q); setList(l); if (!l.length) setBad("Không thấy nơi này. Thử tên khác, hoặc nhập tọa độ như 16.46, 107.59."); } catch { setBad("Chưa tìm được lúc này. Hãy bấm lên bản đồ hoặc nhập tọa độ như 16.46, 107.59."); }
  };
  return (
    <form onSubmit={go} className="finder">
      <label>Tìm nơi<span><input type="search" value={q} placeholder="Tên phố, phường, hoặc tọa độ" onChange={(e) => setQ(e.target.value)} /><button className="btn">Tìm</button></span></label>
      {list.length > 0 && <ul>{list.map((f, i) => <li key={i}><button type="button" onClick={() => { onFound(f); setList([]); }}><b>{f.name}</b><small>{f.detail}</small></button></li>)}</ul>}
      {bad && <p className="error">{bad}</p>}
    </form>
  );
}
