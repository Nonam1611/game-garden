import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Droplets,
  FlaskConical,
  Leaf,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_ECOSYSTEM_CONFIG,
  SOIL_TYPES,
  SOIL_TYPE_KEYS,
  evaluatePlotCompatibility,
  getClimateForecast24h,
  getEnvironmentState,
  getPlantEnvironmentProfile,
  getPlotSoil,
} from '../game/ecosystem';
import type { GameState, SoilTypeKey } from '../game/types';

function scoreColorClass(score: number): string {
  if (score >= 90) return 'text-emerald-700 dark:text-emerald-400';
  if (score >= 75) return 'text-teal-700 dark:text-teal-400';
  if (score >= 50) return 'text-amber-700 dark:text-amber-400';
  if (score >= 25) return 'text-orange-700 dark:text-orange-400';
  return 'text-rose-700 dark:text-rose-400';
}

function barColorClass(val: number, warnHigh = 90, warnLow = 30): string {
  if (val < warnLow) return 'bg-amber-500';
  if (val > warnHigh) return 'bg-rose-500';
  return 'bg-[var(--green)]';
}

interface SeasonDashboardProps {
  state: GameState;
}

export const SeasonDashboard: React.FC<SeasonDashboardProps> = ({ state }) => {
  const [showForecast, setShowForecast] = useState(false);
  const env = useMemo(() => getEnvironmentState(state.t), [state.t]);
  const forecast = useMemo(() => (showForecast ? getClimateForecast24h(state.t) : []), [showForecast, state.t]);
  const s = env.currentSeason;
  const waterToday = state.eco?.waterConsumedToday || 0;
  const waterTotal = state.eco?.waterConsumedTotal || 0;
  const daysLeft = Math.max(0, Math.floor(s.hoursUntilNextSeason / 24));
  const hoursLeft = s.hoursUntilNextSeason % 24;
  const inGrace = (state.eco?.migrationGraceUntil || 0) > state.t;

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="font-display font-bold text-base text-[var(--ink)]" style={{ color: s.accentColor }}>
              {s.name} · Năm {s.yearNumber}
            </h3>
            <span className="text-xs text-[var(--mut)] tabular-nums">
              Ngày {s.dayInSeason}/{DEFAULT_ECOSYSTEM_CONFIG.seasonDurationDays} · Chuyển mùa sau {daysLeft}n {hoursLeft}g
            </span>
          </div>
          <p className="text-xs text-[var(--mut)]">
            {s.summary}
            {inGrace ? ' (Đang trong giai đoạn ổn định đất sau cập nhật)' : ''}
          </p>
        </div>

        <button
          onClick={() => setShowForecast((v) => !v)}
          className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer whitespace-nowrap"
        >
          <span>Dự báo 24 giờ</span>
          {showForecast ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2.5 border-t border-[var(--line)] text-xs tabular-nums">
        <div className="flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{env.currentTemperature}°C</div>
            <div className="text-[11px] text-[var(--mut)]">{env.weatherName}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{env.humidity}%</div>
            <div className="text-[11px] text-[var(--mut)]">Độ ẩm khí</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-yellow-600 dark:text-yellow-400 shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{env.sunlight}%</div>
            <div className="text-[11px] text-[var(--mut)]">Ánh sáng</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CloudRain className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{env.rainfall} mm/g</div>
            <div className="text-[11px] text-[var(--mut)]">Lượng mưa</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Wind className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{env.windSpeed} km/g</div>
            <div className="text-[11px] text-[var(--mut)]">Bốc hơi {env.evaporation}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-[var(--green)] shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">{waterToday} giọt</div>
            <div className="text-[11px] text-[var(--mut)]">Đã dùng (tổng {waterTotal})</div>
          </div>
        </div>
      </div>

      {showForecast && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 border-t border-[var(--line)]">
          {forecast.map((slot) => (
            <div
              key={slot.hourLabel}
              className="rounded-xl bg-[var(--paper-alt)] px-3 py-2 text-xs tabular-nums space-y-0.5"
            >
              <div className="font-semibold text-[var(--mut)]">{slot.hourLabel}</div>
              <div className="font-bold text-[var(--ink)]">{slot.env.weatherName}</div>
              <div className="text-[11px] text-[var(--mut)]">
                {slot.env.currentTemperature}°C · Ẩm {slot.env.humidity}% · Gió {slot.env.windSpeed}
              </div>
              {slot.env.rainfall > 0 && (
                <div className="text-[11px] text-sky-700 dark:text-sky-400 font-medium">
                  Mưa {slot.env.rainfall} mm/g
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

interface SoilRadarProps {
  values: Array<{ label: string; value: number }>;
}

const SoilRadarChart: React.FC<SoilRadarProps> = ({ values }) => {
  const cx = 86;
  const cy = 78;
  const r = 52;
  const n = values.length;

  const pt = (idx: number, scale: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return [cx + Math.cos(angle) * r * scale, cy + Math.sin(angle) * r * scale] as const;
  };

  const gridRings = [0.33, 0.66, 1];
  const polyPoints = values
    .map((v, idx) => {
      const [x, y] = pt(idx, Math.max(0.08, Math.min(1, v.value / 100)));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 172 156" className="w-[172px] h-[156px] shrink-0 mx-auto" role="img" aria-label="Biểu đồ cân bằng đất">
      {gridRings.map((ring) => (
        <polygon
          key={ring}
          points={values
            .map((_, idx) => {
              const [x, y] = pt(idx, ring);
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ')}
          fill="none"
          stroke="var(--line)"
          strokeWidth="1"
        />
      ))}
      {values.map((_, idx) => {
        const [x, y] = pt(idx, 1);
        return <line key={idx} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeWidth="1" />;
      })}
      <polygon points={polyPoints} fill="rgba(63,125,46,0.28)" stroke="var(--green)" strokeWidth="2" />
      {values.map((v, idx) => {
        const [lx, ly] = pt(idx, 1.24);
        return (
          <text
            key={v.label}
            x={lx}
            y={ly + 3}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="var(--mut)"
          >
            {v.label}
          </text>
        );
      })}
    </svg>
  );
};

interface SoilInspectorPanelProps {
  state: GameState;
  plotIndex: number;
  onSwitchSoil: (plotIdx: number, soilType: SoilTypeKey) => void;
}

export const SoilInspectorPanel: React.FC<SoilInspectorPanelProps> = ({
  state,
  plotIndex,
  onSwitchSoil,
}) => {
  const soil = useMemo(() => getPlotSoil(state, plotIndex), [state, plotIndex]);
  const soilDef = SOIL_TYPES[soil.soilType];
  const phNorm = Math.round(((soil.pH - 3.5) / 6) * 100);
  const phBalance = Math.max(0, Math.round(100 - Math.abs(soil.pH - 6.5) * 28));

  const radarValues = [
    { label: 'N', value: soil.nitrogen },
    { label: 'P', value: soil.phosphorus },
    { label: 'K', value: soil.potassium },
    { label: 'Mùn', value: soil.organicMatter },
    { label: 'pH', value: phBalance },
    { label: 'Thoát', value: soil.drainageEfficiency },
  ];

  const metrics: Array<{ label: string; value: number; text: string; barCls: string }> = [
    { label: 'Độ ẩm đất', value: soil.moisture, text: `${Math.round(soil.moisture)}%`, barCls: soil.moisture < 30 ? 'bg-amber-500' : soil.moisture > 92 ? 'bg-rose-500' : 'bg-sky-500' },
    { label: 'Độ màu mỡ', value: soil.fertility, text: `${soil.fertility}/100`, barCls: 'bg-[var(--green)]' },
    { label: 'Đạm (N)', value: soil.nitrogen, text: `${Math.round(soil.nitrogen)}`, barCls: barColorClass(soil.nitrogen, 90, 28) },
    { label: 'Lân (P)', value: soil.phosphorus, text: `${Math.round(soil.phosphorus)}`, barCls: barColorClass(soil.phosphorus, 90, 28) },
    { label: 'Kali (K)', value: soil.potassium, text: `${Math.round(soil.potassium)}`, barCls: barColorClass(soil.potassium, 90, 28) },
    { label: 'Hữu cơ', value: soil.organicMatter, text: `${Math.round(soil.organicMatter)}%`, barCls: 'bg-amber-700 dark:bg-amber-500' },
    { label: 'Thoát nước', value: soil.drainageEfficiency, text: `${soil.drainageEfficiency}%`, barCls: soil.drainageEfficiency < 45 ? 'bg-orange-500' : 'bg-teal-600' },
  ];

  const warnings: string[] = [];
  if (soil.nitrogen > 90) warnings.push('Đạm (N) vượt ngưỡng cao (>90).');
  if (soil.phosphorus > 90) warnings.push('Lân (P) vượt ngưỡng cao (>90).');
  if (soil.potassium > 90) warnings.push('Kali (K) vượt ngưỡng cao (>90).');
  if (soil.moisture > 92 && soil.drainageEfficiency < 72) {
    warnings.push(`Úng nước kéo dài (${soil.waterlogHours.toFixed(1)}g): nguy cơ thối rễ đất.`);
  }

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[var(--wood)]" />
          <h3 className="font-display font-bold text-lg text-[var(--ink)]">Phân tích đất · Ô #{plotIndex + 1}</h3>
        </div>
        <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
          {soilDef.name} · pH {soil.pH.toFixed(1)}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-12 items-center">
        <div className="sm:col-span-7 space-y-2">
          {metrics.map((m) => (
            <div key={m.label} className="space-y-1">
              <div className="flex justify-between text-xs tabular-nums">
                <span className="font-medium text-[var(--ink)]">{m.label}</span>
                <span className="font-bold text-[var(--mut)]">{m.text}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${m.barCls}`}
                  style={{ width: `${Math.min(100, Math.max(0, m.value))}%` }}
                />
              </div>
            </div>
          ))}
          <div className="space-y-1 pt-0.5">
            <div className="flex justify-between text-xs tabular-nums">
              <span className="font-medium text-[var(--ink)]">Độ pH (3.5 – 9.5)</span>
              <span className="font-bold text-[var(--mut)]">pH {soil.pH.toFixed(1)}</span>
            </div>
            <div className="relative h-2 rounded-full bg-gradient-to-r from-rose-400 via-emerald-500 to-sky-500">
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[var(--paper)] border-2 border-[var(--ink)]"
                style={{ left: `${Math.min(98, Math.max(2, phNorm))}%` }}
              />
            </div>
          </div>
        </div>

        <div className="sm:col-span-5 flex flex-col items-center gap-1.5">
          <SoilRadarChart values={radarValues} />
          <div className="text-[11px] text-[var(--mut)] text-center leading-snug">
            {soilDef.desc}
            {soil.harvestCount > 0 ? ` · Đã thu ${soil.harvestCount} vụ` : ''}
          </div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 space-y-1">
          {warnings.map((w) => (
            <div key={w} className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="pt-3 border-t border-[var(--line)] space-y-2">
        <div className="text-xs font-semibold text-[var(--mut)]">Cải tạo loại đất (giữ nguyên cây &amp; tiến độ):</div>
        <div className="flex flex-wrap gap-1.5">
          {SOIL_TYPE_KEYS.map((key) => {
            const def = SOIL_TYPES[key];
            const active = soil.soilType === key;
            return (
              <button
                key={key}
                onClick={() => onSwitchSoil(plotIndex, key)}
                disabled={active || state.coin < def.switchCostCoin}
                title={def.desc}
                className={`btn-tactile px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:cursor-default whitespace-nowrap ${
                  active
                    ? 'bg-[var(--green)] text-white border-[var(--green)]'
                    : 'bg-[var(--paper-alt)] text-[var(--ink)] border-[var(--line)] disabled:opacity-45'
                }`}
              >
                {def.shortName}
                {!active ? ` (${def.switchCostCoin} xu)` : ''}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface PlantCompatibilityPanelProps {
  state: GameState;
  plotIndex: number;
}

export const PlantCompatibilityPanel: React.FC<PlantCompatibilityPanelProps> = ({
  state,
  plotIndex,
}) => {
  const plot = state.plots[plotIndex];
  const env = useMemo(() => getEnvironmentState(state.t), [state.t]);
  const soil = useMemo(() => getPlotSoil(state, plotIndex), [state, plotIndex]);
  const report = useMemo(
    () => (plot ? evaluatePlotCompatibility(state, plotIndex, plot.id) : null),
    [state, plotIndex, plot]
  );

  if (!plot || !report) return null;
  const profile = getPlantEnvironmentProfile(plot.id);

  const rows = [
    {
      label: 'Mùa vụ',
      now: env.currentSeason.shortName,
      pref: DEFAULT_ECOSYSTEM_CONFIG.seasonParameters[profile.preferredSeason].shortName,
      score: report.breakdown.season,
    },
    {
      label: 'Nhiệt độ',
      now: `${env.currentTemperature}°C`,
      pref: `${profile.optimalTemperature}°C (±${profile.temperatureTolerance})`,
      score: report.breakdown.temperature,
    },
    {
      label: 'Loại đất',
      now: SOIL_TYPES[soil.soilType].shortName,
      pref: SOIL_TYPES[profile.preferredSoil].shortName,
      score: report.breakdown.soil,
    },
    {
      label: 'Độ pH',
      now: soil.pH.toFixed(1),
      pref: `${profile.optimalPH.toFixed(1)} (±${profile.phTolerance.toFixed(1)})`,
      score: report.breakdown.pH,
    },
    {
      label: 'Độ ẩm',
      now: `${Math.round(soil.moisture)}%`,
      pref: `${profile.optimalMoistureMin}–${profile.optimalMoistureMax}%`,
      score: report.breakdown.moisture,
    },
    {
      label: 'NPK đất',
      now: `${Math.round(soil.nitrogen)}-${Math.round(soil.phosphorus)}-${Math.round(soil.potassium)}`,
      pref: `${profile.nutrientRequirement.n}-${profile.nutrientRequirement.p}-${profile.nutrientRequirement.k}`,
      score: report.breakdown.nutrient,
    },
  ];

  return (
    <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-[var(--green)]" />
          <h3 className="font-display font-bold text-lg text-[var(--ink)]">Tương thích môi trường</h3>
        </div>
        <div className={`text-sm font-extrabold tabular-nums ${scoreColorClass(report.score)}`}>
          {report.score}% · {report.label}
        </div>
      </div>

      <div className="h-2.5 rounded-full bg-[var(--line)] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-teal-500 to-emerald-600 transition-all duration-300"
          style={{ width: `${report.score}%` }}
        />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--mut)] tabular-nums">
        <span>Hệ số lớn: <strong className="text-[var(--ink)]">x{report.growthMultiplier}</strong></span>
        <span>Chất lượng: <strong className="text-[var(--ink)]">{report.qualityScore}/100</strong></span>
        <span>Sản lượng: <strong className="text-[var(--ink)]">{report.yieldBonusPct >= 0 ? `+${report.yieldBonusPct}%` : `${report.yieldBonusPct}%`}</strong></span>
        <span>Ra hoa: <strong className="text-[var(--ink)]">x{report.bloomFactor}</strong></span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums border-collapse">
          <thead>
            <tr className="text-left text-[var(--mut)] border-b border-[var(--line)]">
              <th className="py-1.5 font-semibold">Yếu tố</th>
              <th className="py-1.5 font-semibold">Hiện tại</th>
              <th className="py-1.5 font-semibold">Ưa thích</th>
              <th className="py-1.5 font-semibold text-right">Điểm</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-[var(--line)]/50 last:border-b-0">
                <td className="py-1.5 font-medium text-[var(--ink)]">{r.label}</td>
                <td className="py-1.5 text-[var(--ink)]">{r.now}</td>
                <td className="py-1.5 text-[var(--mut)]">{r.pref}</td>
                <td className={`py-1.5 text-right font-bold ${scoreColorClass(r.score)}`}>{r.score}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {report.limitingFactors.length > 0 && (
        <div className="text-xs text-[var(--mut)]">
          Hạn chế chính: <strong className="text-rose-700 dark:text-rose-400">{report.limitingFactors.join(' · ')}</strong>
        </div>
      )}

      <div className="space-y-1 pt-2 border-t border-[var(--line)] text-xs text-[var(--ink)]">
        <div className="font-semibold text-[var(--mut)]">Đề xuất chăm sóc:</div>
        <ul className="space-y-1 list-disc list-inside text-[var(--ink)]">
          {report.warnings.map((w) => (
            <li key={w} className="text-rose-700 dark:text-rose-300 font-medium">{w}</li>
          ))}
          {report.recommendations.map((rec) => (
            <li key={rec}>{rec}</li>
          ))}
        </ul>
      </div>
    </section>
  );
};
