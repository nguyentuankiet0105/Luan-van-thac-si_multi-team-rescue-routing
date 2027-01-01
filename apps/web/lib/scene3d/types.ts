import type { Kind } from "./disasters";
import type { Job } from "./fleet";
import type { Report } from "./report";

type Ring = number[]; // x0, y0, x1, y1, … (dm)
export type Rings = Ring[]; // vòng ngoài, rồi các lỗ
type Pt = [number, number];

/** Do scripts/build_scene3d.py tạo. Tọa độ tính bằng decimet, x hướng đông, y hướng bắc. */
export interface SceneData {
  meta: {
    street: string; name?: string; origin: Pt; k: Pt; window: [number, number, number, number];
    buildings: number; known: number; signs: number; attribution: string;
  };
  street: Pt[];
  road: Rings[]; walk: Rings[]; green: Rings[]; land: Rings[]; ground: Rings[]; water: Rings[];
  marks: [width: number, line: Ring][];
  names: string[];
  /** Cạnh `front` quay ra đường; hạng đường 0 = kiệt, 1 = đường nhỏ, 2 = phố lớn. */
  buildings: [height: number, estimated: 0 | 1, name: number, front: number, rank: 0 | 1 | 2, ring: Ring][];
  ring: [x: number, y: number, w: number, d: number, deg: number, h: number][]; // khối hộp ngoài vùng quét, mét
  signs: [building: number, text: string][];
  trees: Pt[]; lamps: Pt[];
  landmarks: { name: string; at: [number, number, number] }[];
}

export type Phase = "ready" | "scan" | "incident" | "search" | "drive" | "end";
export type Cam = "uav" | "overview" | "street" | "focus" | `team:${number}`;
/** `load` trên `seats` chỗ; `people` là tổng số người đã đưa về trạm. */
export interface TeamHud { load: number; seats: number; people: number; again: boolean; tow: boolean; /** `hold`: tới sớm nên chờ người đi bộ hoặc xuồng; `launch`: hạ hoặc kéo xuồng; `drop`: đưa người từ xuồng lên bờ. */ doing: "go" | "serve" | "home" | "wait" | "done" | "hold" | "launch" | "drop"; site?: number; back: boolean }
/** Ảnh chụp trạng thái nhiệm vụ, engine gửi cho giao diện vài lần mỗi giây. */
export interface Hud {
  phase: Phase; epoch: number; cam: Cam; auto: boolean;
  playing: boolean; time: number; byHand: boolean; // thời gian quét (giây), và có phải người chơi tự lái từ đầu tới cuối không
  scanned: number; sites: number; people: number; hazards: Record<Kind, number>; // những gì UAV đã thấy
  alt: number;
  iter: number; iters: number; kept: number;
  minute: number; saved: number; teams: TeamHud[];
  home: number; // số người đã được đưa về trạm
  shore: number; // số người xuồng đã đưa tới điểm tập kết, đang chờ xe
  focus: Report | null; // nơi đang xem gần
  fleet: { smart: boolean; size: number; lead: number; jobs: Job[] }; lanes: { done: number; total: number; latest: number | null }; layer: boolean; // đội UAV; kiệt hẻm đã quét, đoạn vừa quét xong; có đang tô màu kiệt không
  shot: number | null; shots: number; // ảnh UAV thật đang hiện, và số ảnh đã chụp
}
export interface Toast { id: number; text: string; tone: "find" | "bad" | "good" | "warn" }
