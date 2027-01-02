export type EdgeState = "AVAILABLE" | "CONDITIONAL" | "BLOCKED";

export interface RunSummary {
  id: string; title: string; note: string; graph: string; scenario_seed: number; algo_seed: number;
  iterations: number; intensity: string; algorithms: string[]; teams: number; sites: number; epochs: number;
  uav: boolean; hv: number[]; pareto_size: number;
}
/** `visits`: các đỉnh mỗi đội lần lượt ghé: từ K là điểm nạn nhân, từ K + n là trạm. */
export interface Plan { obj: [number, number, number]; routes: number[][]; visits: number[][]; stops?: Stop[][]; stranded?: Record<string, number> }
/** Một lần dừng: ở điểm `site` thì đón `took` người, về trạm (không có `site`) thì trả `-took` người. `load` là số người trên xe khi rời đi.
    `handover` là điểm tập kết nơi xuồng trả người lên bờ, `launch` là lúc hạ xuồng xuống nước hoặc đưa lên xe kéo, `begin` là lúc thôi chờ
    người tới. Artifact từ bản 4 ghi sẵn các lần dừng; bản cũ hơn thì suy ra từ `visits`. */
export interface Stop { site?: number; handover?: number; launch?: "down" | "up"; node?: number; leg: Leg; arrive: number; begin?: number; leave: number; took: number; load: number; again?: boolean }
/** Điểm tập kết của một mốc; `water` là bến ở mép nước, nơi xuồng trả người. */
export interface Hub { node: number; name: string; water?: boolean }
/** Chỉ dẫn cho một nhóm: chờ ở `node`. Có `hub` thì đi bộ theo `p` (mã cạnh, đã đi được `at` của cạnh đầu) trong `t` phút; không thì ở yên vì `why`. */
export interface Guide { node: number; hub?: string; p?: number[]; at?: number; t?: number; why?: "cut" | "far" | "unsure" }
/** Điều sở chỉ huy nhận được trong lúc diễn tập, `t` là phút kể từ đầu. */
export interface Note { t: number; kind: "event" | "plan" | "surprise" | "found" | "handover"; team?: number; edge?: number; site?: number; people?: number; edges?: number; sites?: number }
export interface Drop { site: number; leave: number; t: number; until: number; back: number }
export interface Leg { p: number[]; t: number; r: number; f: number; tow?: boolean }
/** Một vòng lặp được ghi lại, tuyến ghi theo kiểu `visits`: nghiệm vừa thử, nghiệm tốt nhất (nếu đổi) và các phương án mới tìm thấy. */
export interface TraceStep { tried: number[][][]; found: [number, number, number][]; best?: number[][] }
export interface AlgoResult {
  hv: number; ms: number; plans: Plan[];
  info: { branch?: string; gamma_mean?: number; gamma_full?: number };
  history: { hv: number[]; diversity?: number[] };
  trace?: TraceStep[];
}
export interface FiredRule { id: string; name: string; because: string[] }
export interface EdgeInfo {
  h: Record<string, number>;
  s: Record<string, EdgeState>;
  why: Record<string, FiredRule[]>;
}
/** `load` là số người trên xe sau việc dở, trong đó `boarding` người đang lên xe ở điểm `serving`; `dropping` người đang xuống xe ở trạm. Đội ở đầu một mốc: làm nốt việc dở trong `ready` phút rồi mới đi theo kế hoạch mới từ `node`. */
export interface TeamStart { node: number; ready: number; serving?: number; boarding?: number; dropping?: number; load?: number; afloat?: boolean; move?: [code: number, at: number] }
export interface Epoch {
  t: number; label: string; source: string; changed: number; changed_edges: number[];
  edges: Record<string, EdgeInfo>; legs: Record<string, Leg>; algorithms: Record<string, AlgoResult>;
  done: Record<string, number>; // điểm không còn ai chờ (kể cả nhóm cuối đang lên xe) -> đội
  left: number[]; // số người còn chờ ở mỗi điểm
  teams: TeamStart[];
  landings?: number[]; hubs?: Hub[]; guides?: Guide[]; // từ bản 4
}
export interface Team { id: string; vehicle: string; node: number; time_budget: number; fuel_budget: number; seats: number }
export interface Site { id: string; node: number; people: number; service: number; source: string; urgency?: number; deadline?: number }
export interface Run {
  schema?: number; id: string; title: string; note: string; graph: string; scenario: string; scenario_seed: number;
  algo_seed: number; iterations: number; intensity: string; algorithms: string[];
  vehicles: Record<string, string>; teams: Team[]; stations: number[]; sites: Site[]; epochs: Epoch[];
  /** Chỉ có khi đồ thị đã khảo sát kiệt hẻm: xe nào không đi bình thường được dù không có sự cố, và phương án bay quét. */
  access?: Record<string, Record<string, { s: EdgeState; why: string[] }>>;
  fleet?: FleetPlan;
  /** Chỉ có ở bản phát lại một lần diễn tập thực địa. */
  notes?: Note[]; drops?: Drop[];
}
/** `fleets[k - 1]` là phương án cho k UAV. `alleys`: ±(id cạnh + 1), dấu âm là bay ngược chiều cạnh. */
export interface FleetPlan {
  spec: Record<string, number>; alley_km: number; edges: number[];
  fleets: { minutes: number; sweep_min: number; uavs: { sweep: [[number, number], [number, number]][]; alleys: number[]; flight_min: number; batteries: number }[] }[];
}
export interface GraphEdge {
  u: number; v: number; len: number; cls: string; width: number; speed: number; elev: number; slope: number;
  bridge: boolean; name: string; geom: [number, number][];
  wall_m?: number; clearance_m?: number; width_source?: "map" | "class"; clearance_source?: "assumed" | "measured";
}
export interface Graph {
  id: string; nodes: [number, number, number][]; edges: GraphEdge[]; meta: Record<string, string>;
}
/** `outline`: các vòng của mặt nạ, mỗi vòng là x0, y0, x1, y1, …; tô theo luật chẵn lẻ. */
export interface UavDetection { cls: string; conf: number; bbox: [number, number, number, number]; outline: number[][]; lat: number; lon: number }
/** `blocked` là phần mặt đường bị chặn (null: không thấy đủ mặt đường); `truth` là nhãn người gán, chỉ để đối chiếu. */
export interface UavImage {
  file: string; width: number; height: number; footprint: [number, number][]; detections: UavDetection[];
  edge: number | null; road_seen: number; blocked: number | null; road_width_m?: number | null; truth?: { blocked: number };
  src?: string; // ảnh người dùng tự nạp, dạng data URL; không có thì lấy ảnh có sẵn của trang
  pose: { lat: number; lon: number; altitude_m: number; heading_deg: number; simulated: boolean };
}
export interface Observations { graph?: string; t_sim?: number; images?: UavImage[]; debris?: Record<string, number>; source?: string; model?: string }
export interface Evaluation {
  split: { train: number; val: number; test: number }; model: string; conf: number; block: number;
  box: { map50: number; map: number }; mask: { map50: number; map: number };
  classes: Record<string, { box50: number; mask50: number; objects: number }>;
  road_test: { images: number; tp: number; fp: number; fn: number; tn: number; unseen: number; precision: number; recall: number; f1: number; accuracy: number; iou_road_clear: number; iou_road_blocked: number };
}
