import type { Brief, Field, FieldOptions } from "../field";
import type { Graph, Run } from "../types";
import type { AskData, GotData, Mark, Options, PhotoInput, Place, Planned, Reply, Step } from "./types";

export class AreaError extends Error {}
type OnStep = (s: Step, mb?: number) => void;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
let python: Worker | undefined, loader: Worker | undefined, busy = false;
const engine = () => (python ??= new Worker(`${BASE}/area/python.js`, { type: "module" }));

function ask<T>(w: Worker, msg: unknown, on?: OnStep, move: Transferable[] = []): Promise<T> {
  return new Promise<T>((ok, fail) => {
    w.onmessage = ({ data }: MessageEvent<Reply<T>>) => {
      if ("step" in data) on?.(data.step, data.mb); else if ("error" in data) fail(data.known ? new AreaError(data.error) : new Error(data.error)); else ok(data.done);
    };
    w.onerror = (e) => fail(new Error(e.message || "worker"));
    w.postMessage(msg, move);
  });
}
/** Mỗi lúc chỉ làm một việc. */
async function alone<T>(f: () => Promise<T>): Promise<T> {
  if (busy) throw new AreaError("Đang làm dở một việc khác, chờ xong rồi thử lại.");
  busy = true; try { return await f(); } finally { busy = false; }
}

/** Tải dữ liệu mở của một khu rồi dựng cảnh 3D và mạng đường. */
export const makePlace = (a: { id: string; name: string } & AskData, on: OnStep) => alone(async () => {
  engine().postMessage({ do: "warm" }); // khởi động song song với việc tải dữ liệu
  loader = new Worker(new URL("./worker.ts", import.meta.url)); let got: GotData;
  try { got = await ask<GotData>(loader, { lat: a.lat, lon: a.lon, size: a.size }, on); } finally { loader?.terminate(); loader = undefined; }
  on("python"); const { release, rows, tiles, raster } = got;
  return ask<Place>(engine(), { do: "place", args: { ...a, release }, rows, tiles, raster }, on, [rows.buffer]);
});
/** Lập kế hoạch cứu hộ cho khu đã dựng. */
export const makePlan = (a: { graph: Place["graph"]; name: string; options: Options; marks: Mark[]; photos: PhotoInput[] }, on: OnStep) => alone(() => {
  const of = (t: Mark["type"]) => a.marks.filter((m) => m.type === t); on("python");
  return ask<Planned>(engine(), { do: "plan", args: { graph: a.graph, name: a.name, photos: a.photos, options: { ...a.options, sites: of("site"), stations: of("station"), reports: of("report") } } }, on);
});
/** Diễn tập thực địa trên một kế hoạch đã có. Chỉ gửi phần bộ tính cần, bỏ các tuyến và lịch sử tìm kiếm. */
const slim = ({ epochs, ...rest }: Run) => ({ ...rest, epochs: epochs.map(({ t, label, source, changed_edges, edges }) => ({ t, label, source, changed_edges, edges: Object.fromEntries(Object.entries(edges).map(([k, e]) => [k, { h: e.h }])) })) });
export const makeField = (a: { graph: Graph; run: Run; options: FieldOptions }) => alone(async () => {
  const out = await ask<Field>(engine(), { do: "field", args: { graph: a.graph, run: slim(a.run), options: a.options } });
  out.run.notes = out.notes; out.run.drops = out.drops; return out;
});
export const makeBrief = (a: { graph: Graph; run: Run }) => alone(() => ask<Brief>(engine(), { do: "field", args: { graph: a.graph, run: slim(a.run), options: { brief: true } } }));
/** Bỏ việc đang làm, ví dụ khi người dùng bấm Hủy lúc đang tải. */
export function cancel() { if (!busy) return; loader?.terminate(); python?.terminate(); loader = python = undefined; busy = false; }
