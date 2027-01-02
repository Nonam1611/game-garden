import React, { useState } from 'react';
import type { ExperimentDataPoint } from '../game/types';

interface LineChartProps {
  points: ExperimentDataPoint[];
  xLabel: string;
  yLabel: string;
  color?: string;
  secondaryColor?: string;
  secondaryLabel?: string;
  maxY?: number;
}

export const ScientificLineChart: React.FC<LineChartProps> = ({
  points,
  xLabel,
  yLabel,
  color = '#2e7d32',
  secondaryColor = '#d97706',
  secondaryLabel,
  maxY = 100,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length === 0) return null;

  const w = 520;
  const h = 230;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 38;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const peakY = Math.max(maxY, ...points.map((p) => Math.max(p.y, p.ySecondary ?? 0)));

  const px = (i: number) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const py = (val: number) => padT + innerH - (Math.max(0, val) / Math.max(1, peakY)) * innerH;

  const mainPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(i).toFixed(1)} ${py(p.y).toFixed(1)}`).join(' ');
  const hasSecondary = points.some((p) => typeof p.ySecondary === 'number');
  const secPath = hasSecondary
    ? points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(i).toFixed(1)} ${py(p.ySecondary ?? 0).toFixed(1)}`)
        .join(' ')
    : '';
  const active = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--ink)]">{yLabel}</span>
        {active && (
          <span className="tabular-nums text-[var(--mut)]">
            {active.xLabel}: <strong className="text-[var(--ink)]">{active.y}</strong>
            {typeof active.ySecondary === 'number' && secondaryLabel
              ? ` · ${secondaryLabel}: ${active.ySecondary}`
              : ''}
            {active.note ? ` · ${active.note}` : ''}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto rounded-xl bg-[var(--paper-alt)] border border-[var(--line)]">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          const v = Math.round(peakY * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--mut)">
                {v}
              </text>
            </g>
          );
        })}

        {hasSecondary && (
          <path d={secPath} fill="none" stroke={secondaryColor} strokeWidth="2" strokeDasharray="5 4" />
        )}
        <path d={mainPath} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p, i) => {
          const cx = px(i);
          const cy = py(p.y);
          const isSel = hoverIdx === i;
          return (
            <g key={`${p.xLabel}-${i}`} onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)} className="cursor-pointer">
              <circle cx={cx} cy={cy} r={isSel ? 5.5 : 3.8} fill={color} stroke="#fff" strokeWidth="1.5" />
              {typeof p.ySecondary === 'number' && (
                <circle cx={cx} cy={py(p.ySecondary)} r={3} fill={secondaryColor} stroke="#fff" strokeWidth="1" />
              )}
              <text x={cx} y={h - 14} textAnchor="middle" fontSize="9.5" fill="var(--mut)">
                {p.xLabel}
              </text>
            </g>
          );
        })}

        <text x={padL + innerW / 2} y={h - 2} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink)">
          {xLabel}
        </text>
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--mut)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: color }} />
            {yLabel}
          </span>
          {hasSecondary && secondaryLabel && (
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: secondaryColor }} />
              {secondaryLabel}
            </span>
          )}
        </div>
        <span>Dữ liệu mô phỏng trong game — không phải số liệu đo ngoài đời.</span>
      </div>
    </div>
  );
};

interface BarChartProps {
  points: ExperimentDataPoint[];
  yLabel: string;
  color?: string;
  maxY?: number;
}

export const ScientificBarChart: React.FC<BarChartProps> = ({
  points,
  yLabel,
  color = '#0f766e',
  maxY = 100,
}) => {
  if (points.length === 0) return null;
  const w = 520;
  const h = 215;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const peakY = Math.max(maxY, ...points.map((p) => p.y));
  const slot = innerW / points.length;
  const barW = Math.min(44, slot * 0.62);

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-[var(--ink)]">{yLabel}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto rounded-xl bg-[var(--paper-alt)] border border-[var(--line)]">
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--mut)">
                {Math.round(peakY * t)}
              </text>
            </g>
          );
        })}

        {points.map((p, i) => {
          const barH = (Math.max(0, p.y) / Math.max(1, peakY)) * innerH;
          const x = padL + i * slot + (slot - barW) / 2;
          const y = padT + innerH - barH;
          return (
            <g key={`${p.xLabel}-${i}`}>
              <rect x={x} y={y} width={barW} height={barH} rx="4" fill={color} opacity="0.88" />
              <text x={x + barW / 2} y={Math.max(padT + 10, y - 5)} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">
                {p.y}
              </text>
              <text x={x + barW / 2} y={h - 14} textAnchor="middle" fontSize="10" fill="var(--mut)">
                {p.xLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="text-[11px] text-[var(--mut)] text-right">
        Dữ liệu mô phỏng trong game — không phải số liệu đo ngoài đời.
      </div>
    </div>
  );
};

export const StomataDiagramSvg: React.FC<{ aperturePct: number }> = ({ aperturePct }) => {
  const gap = Math.max(1.5, Math.min(20, (aperturePct / 100) * 18));
  return (
    <svg viewBox="0 0 180 110" className="w-full max-w-[200px] h-auto rounded-xl bg-[#eef6ea] dark:bg-[#1e2a22] border border-[var(--line)]">
      <text x="90" y="16" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">
        Khí khổng ({aperturePct}% mở)
      </text>
      {/* Left guard cell */}
      <ellipse cx={72 - gap * 0.45} cy="62" rx="22" ry="32" fill="#4f9d59" stroke="#2f6b36" strokeWidth="2" />
      <circle cx={65 - gap * 0.4} cy="48" r="3" fill="#166534" />
      <circle cx={62 - gap * 0.4} cy="64" r="3" fill="#166534" />
      <circle cx={66 - gap * 0.4} cy="78" r="3" fill="#166534" />
      {/* Right guard cell */}
      <ellipse cx={108 + gap * 0.45} cy="62" rx="22" ry="32" fill="#4f9d59" stroke="#2f6b36" strokeWidth="2" />
      <circle cx={115 + gap * 0.4} cy="48" r="3" fill="#166534" />
      <circle cx={118 + gap * 0.4} cy="64" r="3" fill="#166534" />
      <circle cx={114 + gap * 0.4} cy="78" r="3" fill="#166534" />
      {/* Pore */}
      <ellipse cx="90" cy="62" rx={gap} ry="20" fill="#dbeafe" stroke="#0284c7" strokeWidth="1" opacity="0.92" />
      <text x="90" y="102" textAnchor="middle" fontSize="9" fill="var(--mut)">
        {aperturePct > 60 ? 'Thoát hơi & trao đổi CO₂ mạnh' : aperturePct > 25 ? 'Điều tiết trung bình' : 'Gần đóng để giữ nước'}
      </text>
    </svg>
  );
};
