import { hubName } from "./data";
import { type Pt, legPath, metres, restOfEdge } from "./sim";
import type { Epoch, Graph, Hub, Run } from "./types";

/** Đường đi bộ của một nhóm trong một mốc. Đứng yên thì `path` chỉ có một điểm. */
export interface Walk { path: Pt[]; cum: number[]; minutes: number }

export function walkOf(graph: Graph, run: Run, epoch: Epoch, i: number): Walk {
  const g = epoch.guides?.[i], n = graph.nodes[g?.node ?? run.sites[i].node], codes = g?.p ?? [];
  const path: Pt[] = codes.length ? [...restOfEdge(legPath(graph, codes.slice(0, 1)), g!.at ?? 0), ...legPath(graph, codes.slice(1))] : [[n[0], n[1]]], cum = [0];
  for (let k = 1; k < path.length; k++) cum.push(cum[k - 1] + metres(path[k - 1], path[k]));
  return { path, cum, minutes: g?.t ?? 0 };
}
/** Nhóm đang ở đâu sau t phút kể từ đầu mốc. */
export function walkerAt(w: Walk, t: number): Pt {
  const total = w.cum[w.cum.length - 1]; if (!total || t >= w.minutes) return w.path[w.path.length - 1];
  const d = (t / w.minutes) * total, k = Math.max(1, w.cum.findIndex((x) => x >= d)), a = w.path[k - 1], b = w.path[k], f = (d - w.cum[k - 1]) / (w.cum[k] - w.cum[k - 1] || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Điểm tập kết đáng vẽ: bến của xuồng, hoặc nơi có nhóm phải đi bộ tới hay nhiều nhóm cùng chờ. */
export function hubsOf(run: Run, epoch: Epoch): (Hub & { groups: number[] })[] {
  return (epoch.hubs ?? []).map((h) => ({ ...h, groups: (epoch.guides ?? []).flatMap((g, i) => (g.hub === h.name && (epoch.left[i] > 0 || epoch.teams.some((t) => t.serving === i)) ? [i] : [])) }))
    .filter((h) => h.water || h.groups.length > 1 || h.groups.some((i) => epoch.guides![i].p?.length));
}

/** Nơi đội tới đón từng nhóm trong mốc này: tên điểm tập kết nếu nhóm chờ ở đó, không thì tên đường. */
export function meeting(run: Run, epoch: Epoch, places: string[]): string[] {
  const shown = new Set(hubsOf(run, epoch).map((h) => h.name));
  return places.map((p, i) => { const h = epoch.guides?.[i]?.hub; return h && shown.has(h) ? `điểm tập kết ${h}` : p; });
}

/** Nhóm i được dặn gì, viết cho người đang chờ. */
export function advice(run: Run, epoch: Epoch, i: number, t = 0): string {
  const g = epoch.guides?.[i]; if (!g) return "";
  if (run.sites[i].source === "handover") return `Điểm tập kết ${hubName(run, g.node)}: xuồng trả người ở đây, xe đường bộ chở tiếp về trạm.`;
  if (g.hub) {
    const rest = (g.t ?? 0) - t;
    return !g.p?.length ? `Chờ xe ở điểm tập kết ${g.hub}, ngay tại chỗ.` : rest > 0 ? `Đi bộ theo lối an toàn tới điểm tập kết ${g.hub}, còn khoảng ${Math.max(1, Math.round(rest))} phút.` : `Đã tới điểm tập kết ${g.hub}, đang chờ xe.`;
  }
  if (g.why === "far") return "Ở yên tại chỗ: có lối ra an toàn nhưng điểm tập kết quá xa để đi bộ. Xe tới tận nơi đón.";
  if (g.why === "unsure") return "Ở yên tại chỗ: chưa ai xác nhận được lối đi bộ an toàn.";
  return "Ở yên tại chỗ: mọi lối đi bộ ra ngoài đều đang nguy hiểm. Đội cứu hộ tới tận nơi đón.";
}
