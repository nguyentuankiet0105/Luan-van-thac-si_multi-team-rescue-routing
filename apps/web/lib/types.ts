export type EdgeState = "AVAILABLE" | "CONDITIONAL" | "BLOCKED";

export interface RunSummary {
  id: string; title: string; note: string; graph: string; scenario_seed: number; algo_seed: number;
  iterations: number; intensity: string; algorithms: string[]; teams: number; sites: number; epochs: number;
  uav: boolean; hv: number[]; pareto_size: number;
}
export interface Plan { obj: [number, number, number]; routes: number[][] }
export interface Leg { p: number[]; t: number; r: number; f: number }
/** Một vòng lặp được ghi lại: nghiệm vừa thử, nghiệm tốt nhất (nếu đổi) và các phương án mới tìm thấy. */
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
/** Đội ở đầu một mốc: làm nốt việc dở trong `ready` phút rồi mới đi theo kế hoạch mới từ `node`. */
export interface TeamStart { node: number; ready: number; serving?: number; move?: [code: number, at: number] }
export interface Epoch {
  t: number; label: string; source: string; changed: number; changed_edges: number[];
  edges: Record<string, EdgeInfo>; legs: Record<string, Leg>; algorithms: Record<string, AlgoResult>;
  done: Record<string, number>; // điểm đã xong hoặc đang cứu dở lúc sự cố xảy ra -> đội
  teams: TeamStart[];
  home?: ({ p: number[]; t: number } | null)[]; // chặng về căn cứ của phương án đầu, chỉ có ở mốc cuối
}
export interface Team { id: string; vehicle: string; node: number; time_budget: number; fuel_budget: number }
export interface Site { id: string; node: number; people: number; service: number; source: string }
export interface Run {
  id: string; title: string; note: string; graph: string; scenario: string; scenario_seed: number;
  algo_seed: number; iterations: number; intensity: string; algorithms: string[];
  vehicles: Record<string, string>; teams: Team[]; sites: Site[]; epochs: Epoch[];
}
export interface GraphEdge {
  u: number; v: number; len: number; cls: string; width: number; speed: number; elev: number; slope: number;
  bridge: boolean; name: string; geom: [number, number][];
}
export interface Graph {
  id: string; nodes: [number, number, number][]; edges: GraphEdge[]; meta: Record<string, string>;
}
export interface UavDetection {
  cls: string; conf: number; bbox: [number, number, number, number]; lat: number; lon: number;
  edge?: number | null; node?: number | null;
}
export interface UavImage {
  file: string; width: number; height: number; footprint: [number, number][]; detections: UavDetection[];
  pose: { lat: number; lon: number; altitude_m: number; heading_deg: number; simulated: boolean };
}
export interface Observations {
  graph?: string; t_sim?: number; images?: UavImage[]; obstruction?: Record<string, number>;
  persons?: Record<string, number>; source?: string; model?: string;
}
