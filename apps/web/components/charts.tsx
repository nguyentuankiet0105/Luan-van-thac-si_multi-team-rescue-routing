"use client";
import { useState } from "react";
import { num } from "@/lib/data";
import type { Plan } from "@/lib/types";

export interface Series { name: string; color: string; values: number[] }

const ticks = (lo: number, hi: number, n = 4) => {
  const raw = (hi - lo || 1) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toPrecision(12));
  return out;
};

export function LineChart({ series, xLabel, yLabel, digits = 3, height = 220 }: {
  series: Series[]; xLabel: string; yLabel: string; digits?: number; height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 460, H = height, m = { l: 48, r: 12, t: 10, b: 34 };
  const n = Math.max(...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values).filter((v) => v > 0);
  const hi = Math.max(...all), lo = Math.min(...all), pad = (hi - lo) * 0.08 || 0.01;
  const y0 = Math.max(0, lo - pad), y1 = hi + pad;
  const x = (i: number) => m.l + (i / Math.max(n - 1, 1)) * (W - m.l - m.r);
  const y = (v: number) => H - m.b - ((Math.max(v, y0) - y0) / (y1 - y0)) * (H - m.t - m.b);
  return (
    <figure className="chart">
      <ul className="legend">{series.map((s) => <li key={s.name}><i style={{ background: s.color }} />{s.name}</li>)}</ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} theo ${xLabel}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (n - 1)))));
        }} onPointerLeave={() => setHover(null)}>
        {ticks(y0, y1).map((t) => (
          <g key={t}><line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={m.l - 6} y={y(t) + 3.5} textAnchor="end">{num(t, digits)}</text></g>
        ))}
        {ticks(0, n - 1, 5).filter(Number.isInteger).map((t) => <text key={t} x={x(t)} y={H - m.b + 15} textAnchor="middle">{t}</text>)}
        <text x={(W + m.l) / 2} y={H - 4} textAnchor="middle">{xLabel}</text>
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round"
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
        ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} className="cross" />}
        {hover != null && series.map((s) => s.values[hover] != null && (
          <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />
        ))}
      </svg>
      <figcaption>
        {hover == null ? yLabel : `Vòng ${hover}: ${series.map((s) => `${s.name} ${s.values[hover] == null ? "–" : num(s.values[hover], digits)}`).join(" · ")}`}
      </figcaption>
    </figure>
  );
}

/** Tập Pareto: thời gian × rủi ro, độ đậm thể hiện số điểm bỏ lại. */
export function ParetoChart({ plans, selected, onSelect, maxUnserved }: {
  plans: Plan[]; selected: number; onSelect: (i: number) => void; maxUnserved: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 460, H = 300, m = { l: 48, r: 12, t: 10, b: 36 };
  const x1 = Math.max(...plans.map((p) => p.obj[0]), 1) * 1.05, y1 = Math.max(...plans.map((p) => p.obj[1]), 0.01) * 1.08;
  const x = (v: number) => m.l + (v / x1) * (W - m.l - m.r), y = (v: number) => H - m.b - (v / y1) * (H - m.t - m.b);
  const ramp = ["#0f4a96", "#2370cd", "#519ced", "#9dc8f7"];
  const shade = (u: number) => ramp[Math.min(ramp.length - 1, Math.floor((u / Math.max(maxUnserved, 1)) * ramp.length))];
  const show = hover ?? selected;
  return (
    <figure className="chart">
      <ul className="legend"><li>Số điểm bỏ lại:</li>
        {ramp.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? "ít" : i === ramp.length - 1 ? "nhiều" : ""}</li>)}</ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Tập phương án Pareto">
        {ticks(0, y1).map((t) => (
          <g key={t}><line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={m.l - 6} y={y(t) + 3.5} textAnchor="end">{num(t, 2)}</text></g>
        ))}
        {ticks(0, x1, 5).map((t) => <text key={t} x={x(t)} y={H - m.b + 15} textAnchor="middle">{num(t, 0)}</text>)}
        <text x={(W + m.l) / 2} y={H - 4} textAnchor="middle">Tổng thời gian các đội (phút)</text>
        {plans.map((p, i) => i !== selected && (
          <circle key={i} cx={x(p.obj[0])} cy={y(p.obj[1])} r={5} fill={shade(p.obj[2])} stroke="#fff" strokeWidth={1.5} />
        ))}
        <circle cx={x(plans[selected].obj[0])} cy={y(plans[selected].obj[1])} r={8} fill={shade(plans[selected].obj[2])} stroke="#191919" strokeWidth={2.5} />
        {plans.map((p, i) => (
          <circle key={i} cx={x(p.obj[0])} cy={y(p.obj[1])} r={10} fill="transparent" className="hit"
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => onSelect(i)} />
        ))}
      </svg>
      <figcaption>Rủi ro theo thời gian. {hover != null ? "Đang trỏ" : "Đang chọn"}: {num(plans[show].obj[0], 0)} phút,
        rủi ro {num(plans[show].obj[1], 2)}, bỏ lại {plans[show].obj[2]} điểm.</figcaption>
    </figure>
  );
}
