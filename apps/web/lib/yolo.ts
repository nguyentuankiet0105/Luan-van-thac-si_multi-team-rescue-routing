import type { UavDetection } from "./types";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Tên và màu các lớp của mô hình. Lớp đường xếp đầu vì đó là thứ quyết định tuyến. */
export const CLASSES: Record<string, { name: string; color: string }> = {
  road_blocked: { name: "Đường bị chặn", color: "#ff3b30" }, road_clear: { name: "Đường thông", color: "#2fd46b" },
  building_destroyed: { name: "Nhà sập", color: "#c04bff" }, building_damaged: { name: "Nhà hư hại", color: "#ff9f1a" },
  building: { name: "Nhà còn nguyên", color: "#38b6ff" }, vehicle: { name: "Xe", color: "#ffe03a" }, water: { name: "Nước", color: "#2458ff" },
};
export const MIN_ROAD = 0.02; // như detector.py: thấy ít mặt đường hơn mức này thì không kết luận
export const BLOCK = 0.3; // như evaluate.py: từ mức này trở lên thì coi là đường bị chặn

export interface Live {
  width: number; height: number; ms: number; detections: Pick<UavDetection, "cls" | "conf" | "bbox">[];
  road: { seen: number; blocked: number }; mask: Uint16Array; maskWidth: number; maskHeight: number;
}
let worker: Worker | undefined, last = 0;

/** Chạy mô hình trên một ảnh, ngay trên máy người xem. Lần đầu phải tải mô hình nên chậm hơn. */
export function detect(blob: Blob, roadConf: number): Promise<Live> {
  const w = (worker ??= new Worker(`${BASE}/yolo/worker.js`)), id = ++last;
  return new Promise((ok, fail) => {
    const done = () => { w.removeEventListener("message", got); w.removeEventListener("error", broke); };
    const got = (e: MessageEvent) => { if (e.data.id !== id) return; done(); if (e.data.error) fail(new Error(e.data.error)); else ok(e.data); };
    const broke = (e: ErrorEvent) => { done(); worker = undefined; fail(new Error(e.message || "Trình duyệt không chạy được mô hình")); };
    w.addEventListener("message", got); w.addEventListener("error", broke); w.postMessage({ id, blob, roadConf });
  });
}

/** Lời kết luận về mặt đường trong một ảnh. `blocked` là null khi ảnh không thấy đủ mặt đường. */
export function verdict(blocked: number | null): { text: string; state: "BLOCKED" | "AVAILABLE" | "NONE" } {
  if (blocked == null) return { text: "Không thấy đủ mặt đường để kết luận", state: "NONE" };
  return blocked >= BLOCK ? { text: `Đường bị chặn (${Math.round(blocked * 100)}% mặt đường)`, state: "BLOCKED" }
    : { text: blocked >= 0.1 ? `Đường còn đi được, ${Math.round(blocked * 100)}% mặt đường vướng` : "Đường thông", state: "AVAILABLE" };
}
