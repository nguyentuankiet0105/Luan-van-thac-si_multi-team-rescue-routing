import type { Kind } from "./disasters";
import type { Job } from "./fleet";
import type { Report } from "./report";

type Ring = number[]; // x0, y0, x1, y1, … (dm)
export type Rings = Ring[]; // vòng ngoài, rồi các lỗ
type Pt = [number, number];

/** Cảnh khớp với ảnh vệ tinh tới đâu, xem scripts/satellite.py. `year` null là nơi này không có lưới vệ tinh. */
export interface Check { year: number | null; sources: Partial<Record<"osm" | "google" | "microsoft" | "raster", number>>; ghost: number; before?: Match; after?: Match; /** Ô 1 m nào là nhà trên ảnh: bit, nén deflate, base64, hàng đầu phía bắc. */ seen?: { w: number; h: number; bits: string } }
/** Tỉ lệ 0..1: nhà trên ảnh có trong cảnh, nhà trong cảnh có trên ảnh; `_near` cho lệch mép 1 m. */
export interface Match { covered: number; right: number; covered_near: number; right_near: number }
/** Do scripts/build_scene3d.py tạo. Tọa độ tính bằng decimet, x hướng đông, y hướng bắc. */
export interface SceneData {
  meta: {
    street: string; name?: string; origin: Pt; k: Pt; window: [number, number, number, number];
    buildings: number; known: number; signs: number; attribution: string;
    /** Các mục dưới không có trong địa bàn dựng trước 01/2027. `measured`: số nhà đo được chiều cao từ ảnh vệ tinh. */
    measured?: number; trees?: "canopy" | "drawn"; check?: Check;
  };
  street: Pt[];
  road: Rings[]; walk: Rings[]; green: Rings[]; land: Rings[]; ground: Rings[]; water: Rings[];
  marks: [width: number, line: Ring][];
  names: string[];
  /** Cạnh `front` quay ra đường; hạng đường 0 = kiệt, 1 = đường nhỏ, 2 = phố lớn. */
  buildings: [height: number, /** 0 ghi trên bản đồ, 1 ước lượng, 2 đo từ ảnh vệ tinh */ estimated: 0 | 1 | 2, name: number, front: number, rank: 0 | 1 | 2, ring: Ring][];
  ring: [x: number, y: number, w: number, d: number, deg: number, h: number][]; // khối hộp ngoài vùng quét, mét
  signs: [building: number, text: string][];
  trees: [x: number, y: number, h?: number, r?: number][]; lamps: Pt[]; // cây đo từ bản đồ tán lá có thêm chiều cao và bán kính tán
  landmarks: { name: string; at: [number, number, number] }[];
}

export type Phase = "ready" | "scan" | "incident" | "search" | "drive" | "end";
export type Cam = "uav" | "overview" | "street" | "focus" | `team:${number}`;
/** `load` trên `seats` chỗ; `people` là tổng số người đã đưa về trạm. */
export interface TeamHud { load: number; seats: number; people: number; again: boolean; tow: boolean; /** `hold`: tới sớm nên chờ người đi bộ hoặc xuồng; `launch`: hạ hoặc kéo xuồng; `drop`: đưa người từ xuồng lên bờ. */ doing: "go" | "serve" | "home" | "wait" | "done" | "hold" | "launch" | "drop"; site?: number; back: boolean; /** người đang lên hoặc xuống xe */ board?: { down: boolean; done: number; of: number } }
/** Đồng hồ của xe đang xem gần, km/h. `limit` là mức mà thuật toán dùng cho đoạn này; `lapse`: hình đang chạy nhanh gấp mấy lần thật. */
export interface Dash { team: number; kmh: number; top: number; limit: number | null; state: "go" | "care" | "back" | "turn" | "stop"; note: string; lapse: number | null }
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
  dash: Dash | null;
  focus: Report | null; // nơi đang xem gần
  fleet: { smart: boolean; size: number; lead: number; jobs: Job[] }; lanes: { done: number; total: number; latest: number | null }; layer: boolean; // đội UAV; kiệt hẻm đã quét, đoạn vừa quét xong; có đang tô màu kiệt không
  shot: number | null; shots: number; // ảnh UAV thật đang hiện, và số ảnh đã chụp
}
export interface Toast { id: number; text: string; tone: "find" | "bad" | "good" | "warn" }
/** Giờ trong cảnh: buổi sáng, hoàng hôn, đêm. */
export type Hour = "day" | "dusk" | "night";
