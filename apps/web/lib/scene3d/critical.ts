import type { Epoch, Graph, Run } from "../types";

/** Một đoạn đường mà nếu mất thêm thì có người không còn xe đường bộ nào tới được. */
export interface Lifeline { id: number; people: number; sites: number }
export interface Critical { lifelines: Lifeline[]; /** Điểm hiện đã không còn đường bộ. */ cut: boolean[] }

/** Thử bỏ từng đoạn đường rồi xem từ các trạm còn tới được những điểm nào. Chỉ xét xe chạy trên cạn, vì xuồng đi theo mặt nước. */
export function critical(run: Run, graph: Graph, epoch: Epoch, left: number[]): Critical {
  const kinds = [...new Set(run.teams.map((t) => t.vehicle))].filter((v) => v !== "boat");
  const links = kinds.map((v) => {
    const out: [number, number][][] = graph.nodes.map(() => []);
    graph.edges.forEach((e, id) => { if (epoch.edges[id]?.s[v] !== "BLOCKED") { out[e.u].push([e.v, id]); out[e.v].push([e.u, id]); } });
    return out;
  });
  const reach = (without: number) => {
    const seen = new Set<number>();
    for (const out of links) {
      const mine = new Set(run.stations), todo = [...run.stations];
      while (todo.length) for (const [n, id] of out[todo.pop()!]) if (id !== without && !mine.has(n)) { mine.add(n); todo.push(n); }
      mine.forEach((n) => seen.add(n));
    }
    return seen;
  };
  const now = reach(-1), wait = run.sites.map((s, i) => ({ node: epoch.guides?.[i]?.node ?? s.node, people: left[i] })).filter((s) => s.people > 0 && now.has(s.node)), lifelines: Lifeline[] = [];
  graph.edges.forEach((_, id) => {
    const still = reach(id), lost = wait.filter((s) => !still.has(s.node));
    if (lost.length) lifelines.push({ id, people: lost.reduce((n, s) => n + s.people, 0), sites: lost.length });
  });
  return { lifelines: lifelines.sort((a, b) => b.people - a.people), cut: run.sites.map((s, i) => !now.has(epoch.guides?.[i]?.node ?? s.node)) };
}
