"use client";
import { useEffect, useMemo, useState } from "react";
import { num } from "@/lib/data";

export interface Series { name: string; color: string; values: number[] }
type Obj = [number, number, number];

const ticks = (lo: number, hi: number, n = 4) => {
  const raw = (hi - lo || 1) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toPrecision(12));
  return out;
};

/** Biểu đồ đường; `upto` cho phép vẽ dần tới một vòng lặp. */
export function LineChart({ series, xLabel, unit = "", digits = 0, height = 200, upto = Infinity }: {
  series: Series[]; xLabel: string; unit?: string; digits?: number; height?: number; upto?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 460, H = height, m = { l: 44, r: 12, t: 10, b: 34 };
  const n = Math.max(...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values).filter((v) => v > 0);
  const hi = Math.max(...all), lo = Math.min(...all), pad = (hi - lo) * 0.08 || 0.01;
  const y0 = Math.max(0, lo - pad), y1 = hi + pad;
  const x = (i: number) => m.l + (i / Math.max(n - 1, 1)) * (W - m.l - m.r);
  const y = (v: number) => H - m.b - ((Math.max(v, y0) - y0) / (y1 - y0)) * (H - m.t - m.b);
  const end = Math.min(upto, n - 1), at = Math.min(hover ?? end, end);
  return (
    <figure className="chart">
      <ul className="legend">{series.map((s) => (
        <li key={s.name}><i style={{ background: s.color }} />{s.name} <b>{num(s.values[at] ?? 0, digits)}{unit}</b></li>))}</ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${series.map((s) => s.name).join(" và ")} theo ${xLabel.toLowerCase()}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (n - 1)))));
        }} onPointerLeave={() => setHover(null)}>
        {ticks(y0, y1).map((t) => (
          <g key={t}><line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end">{num(t, Number.isInteger(t) ? 0 : 1)}{unit}</text></g>
        ))}
        {ticks(0, n - 1, 5).filter(Number.isInteger).map((t) => <text key={t} x={x(t)} y={H - m.b + 16} textAnchor="middle">{t}</text>)}
        <text x={(W + m.l) / 2} y={H - 3} textAnchor="middle">{xLabel}</text>
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round"
            points={s.values.slice(0, end + 1).map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
        ))}
        {hover != null && <line x1={x(at)} x2={x(at)} y1={m.t} y2={H - m.b} className="cross" />}
        {series.map((s) => s.values[at] != null && (
          <circle key={s.name} cx={x(at)} cy={y(s.values[at])} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />
        ))}
      </svg>
    </figure>
  );
}

/** Biểu đồ đường tự chạy từ trái sang phải, có nút xem lại. */
export function PlayedLineChart(props: Omit<Parameters<typeof LineChart>[0], "upto">) {
  const n = Math.max(...props.series.map((s) => s.values.length));
  const [upto, setUpto] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setUpto(n - 1);
  }, [n]);
  useEffect(() => {
    if (upto >= n - 1) return;
    const t = setTimeout(() => setUpto(upto + 1), 90);
    return () => clearTimeout(t);
  }, [upto, n]);
  return <><LineChart {...props} upto={upto} /><button className="btn" onClick={() => setUpto(0)}>Chạy lại biểu đồ</button></>;
}

const RAMP = ["#9dc8f7", "#519ced", "#2370cd", "#0f4a96"];

/** Tập phương án: mỗi chấm là một cách phân công, càng lên cao càng cứu được nhiều điểm. */
export function PlanCloud({ points, faded = [], domain, sites, selected, onSelect }: {
  points: Obj[]; faded?: Obj[]; domain: Obj[]; sites: number; selected?: number; onSelect?: (i: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 460, H = 230, m = { l: 34, r: 12, t: 10, b: 36 };
  const [x1, r1] = useMemo(() => [Math.max(...domain.map((o) => o[0]), 1) * 1.04, Math.max(...domain.map((o) => o[1]), 0.001)], [domain]);
  const x = (v: number) => m.l + (v / x1) * (W - m.l - m.r), y = (u: number) => H - m.b - ((sites - u) / sites) * (H - m.t - m.b);
  const shade = (r: number) => RAMP[Math.min(RAMP.length - 1, Math.floor((r / r1) * RAMP.length))];
  const show = hover ?? selected;
  return (
    <figure className="chart">
      <ul className="legend"><li>Rủi ro:</li>{RAMP.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? "thấp" : i === 3 ? "cao" : ""}</li>)}</ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Tập phương án tìm được">
        {ticks(0, sites, 4).filter(Number.isInteger).map((t) => (
          <g key={t}><line x1={m.l} x2={W - m.r} y1={y(sites - t)} y2={y(sites - t)} className="grid" />
            <text x={m.l - 6} y={y(sites - t) + 4} textAnchor="end">{t}</text></g>
        ))}
        {ticks(0, x1, 5).map((t) => <text key={t} x={x(t)} y={H - m.b + 16} textAnchor="middle">{num(t, 0)}</text>)}
        <text x={(W + m.l) / 2} y={H - 3} textAnchor="middle">Tổng thời gian các đội (phút)</text>
        <text x={m.l + 6} y={m.t + 8} textAnchor="start">Số điểm cứu được</text>
        {faded.map((o, i) => <circle key={i} cx={x(o[0])} cy={y(o[2])} r={3} fill="#cdd3d8" />)}
        {points.map((o, i) => <circle key={i} cx={x(o[0])} cy={y(o[2])} r={4.5} fill={shade(o[1])} stroke="#fff" />)}
        {selected != null && points[selected] && (
          <circle cx={x(points[selected][0])} cy={y(points[selected][2])} r={8} fill={shade(points[selected][1])} stroke="#1b2126" strokeWidth={2.5} />)}
        {onSelect && points.map((o, i) => (
          <circle key={i} cx={x(o[0])} cy={y(o[2])} r={9} fill="transparent" className="hit"
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => onSelect(i)} />
        ))}
      </svg>
      <figcaption>{show != null && points[show]
        ? `Cứu ${sites - points[show][2]}/${sites} điểm, tổng ${num(points[show][0], 0)} phút, rủi ro ${num(points[show][1], 2)}`
        : "Mỗi chấm là một cách phân công. Càng lên cao, càng cứu được nhiều điểm."}</figcaption>
    </figure>
  );
}
