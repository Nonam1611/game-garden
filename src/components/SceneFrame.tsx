import React, { useId, useMemo } from 'react';
import { PLANTS } from '../game/data';
import { buildPlantSvgMarkup } from '../game/plantSvg';
import { getSoilMoistureVisual, getSoilSurfaceColor } from '../game/ecosystem';
import type { HelperKey, MutationKey, RegionKey, SeasonKey, SoilTypeKey, WeatherKey } from '../game/types';

interface PlantArtProps {
  id: string;
  growth?: number;
  health?: number;
  watered?: boolean;
  locked?: boolean;
  className?: string;
  sway?: boolean;
  mutation?: MutationKey;
  leafHue?: number;
}

export const PlantArt: React.FC<PlantArtProps> = React.memo(({
  id,
  growth,
  health = 5,
  watered = true,
  locked = false,
  className = 'w-full h-full max-h-[210px]',
  sway = false,
  mutation = 'none',
  leafHue = 0,
}) => {
  const reactId = useId();
  const uid = reactId.replace(/[^a-zA-Z0-9]/g, '');
  const def = PLANTS[id];
  const actualGrowth = growth ?? def?.days ?? 10;
  const stageBucket = def
    ? actualGrowth >= def.days
      ? 20
      : Math.round(Math.min(1, Math.max(0, actualGrowth / def.days)) * 20)
    : 20;
  const isSick = health < 2;

  const svgBody = useMemo(
    () =>
      buildPlantSvgMarkup({
        id,
        growth: def ? (stageBucket / 20) * def.days : actualGrowth,
        health: isSick ? 1 : 5,
        watered,
        uid,
      }),
    [id, def, stageBucket, isSick, watered, uid, actualGrowth]
  );

  if (!def) return null;

  const tierGlow =
    !locked && def.tier === 6
      ? 'tier-glow-6'
      : !locked && def.tier === 5
        ? 'tier-glow-5'
        : !locked && def.tier === 4
          ? 'tier-glow-4'
          : '';

  const mutationClass =
    !locked && mutation === 'luminous'
      ? 'mutation-luminous'
      : !locked && mutation === 'crystal'
        ? 'mutation-crystal'
        : !locked && mutation === 'ancient'
          ? 'mutation-ancient'
          : '';

  const svgStyle =
    !locked && leafHue
      ? ({ filter: `hue-rotate(${leafHue}deg)` } as React.CSSProperties)
      : undefined;

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      <svg
        viewBox="0 0 300 304"
        role="img"
        aria-label={locked ? 'Cây chưa mở khóa' : def.n}
        style={svgStyle}
        className={`block mx-auto drop-shadow-sm ${tierGlow} ${mutationClass} ${locked ? 'plant-locked' : ''} ${sway && !locked ? 'plant-sway' : ''} ${className}`}
        dangerouslySetInnerHTML={{ __html: svgBody }}
      />
      {!locked && mutation === 'luminous' && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <span className="eco-firefly absolute top-[28%] left-[24%] w-1.5 h-1.5 rounded-full bg-teal-200 shadow-[0_0_8px_#5eead4]" />
          <span className="eco-firefly absolute top-[44%] right-[22%] w-1.5 h-1.5 rounded-full bg-emerald-200 shadow-[0_0_8px_#6ee7b7]" style={{ animationDelay: '0.9s' }} />
        </div>
      )}
      {!locked && (mutation === 'crystal' || def.tier === 6) && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <svg className="eco-firefly absolute top-[20%] right-[24%] w-3.5 h-3.5 text-sky-200" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 0l2 6l6 2l-6 2l-2 6l-2-6l-6-2l6-2z" />
          </svg>
          {def.tier === 6 && (
            <svg className="eco-firefly absolute bottom-[34%] left-[20%] w-3 h-3 text-white" style={{ animationDelay: '1.1s' }} viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0l2 6l6 2l-6 2l-2 6l-2-6l-6-2l6-2z" />
            </svg>
          )}
        </div>
      )}
    </div>
  );
});

interface SceneFrameProps {
  sky: WeatherKey | 'night';
  className?: string;
  compact?: boolean;
  fullMoon?: boolean;
  storm?: boolean;
  season?: SeasonKey;
  soilType?: SoilTypeKey;
  soilMoisture?: number;
  helpers?: Partial<Record<HelperKey, number>>;
  reducedEffects?: boolean;
  regionId?: RegionKey;
  children: React.ReactNode;
}

export const SceneFrame: React.FC<SceneFrameProps> = React.memo(({
  sky,
  className = '',
  compact = false,
  fullMoon = false,
  storm = false,
  season,
  soilType,
  soilMoisture,
  helpers,
  reducedEffects = false,
  regionId,
  children,
}) => {
  const isNight = sky === 'night';
  const isHeavyRain = sky === 'mua' || storm;
  const isLightRain = sky === 'mua_nhe';
  const isRain = isHeavyRain || isLightRain;
  const isMist = sky === 'suong_mu';
  const soilVisual = typeof soilMoisture === 'number' ? getSoilMoistureVisual(soilMoisture) : null;
  const soilSurfaceHex =
    soilType && typeof soilMoisture === 'number' ? getSoilSurfaceColor(soilType, soilMoisture) : null;
  const seasonOverlay =
    season === 'autumn'
      ? 'bg-amber-500/10'
      : season === 'winter'
        ? 'bg-sky-200/14'
        : season === 'summer'
          ? 'bg-amber-300/6'
          : '';
  const regionOverlay =
    regionId === 'rung_nhiet_doi'
      ? 'bg-emerald-900/10'
      : regionId === 'cao_nguyen_suong_mu'
        ? 'bg-indigo-200/14'
        : regionId === 'dam_lay_ho_nuoc'
          ? 'bg-sky-600/10'
          : regionId === 'thung_lung_kho_han'
            ? 'bg-amber-500/12'
            : '';
  const showFlyingDay = !reducedEffects && !isNight && !isHeavyRain;
  const hasBee = showFlyingDay && (helpers?.ong_mat || 0) > 0;
  const hasButterfly = showFlyingDay && (helpers?.buom_phan || 0) > 0;
  const hasSparrow = showFlyingDay && (helpers?.chim_se || 0) > 0;
  const hasLadybug = !reducedEffects && (helpers?.bo_rua || 0) > 0;
  const hasFrog = !reducedEffects && (helpers?.ech_xanh || 0) > 0;
  const hasWorm = !reducedEffects && (helpers?.giun_dat || 0) > 0;
  const hasOwl = !reducedEffects && isNight && (helpers?.cu_meo || 0) > 0;

  return (
    <div
      className={`relative overflow-hidden rounded-xl scene-${storm ? 'mua' : sky} ${compact ? 'pt-3 pb-1 px-2' : 'pt-5 pb-2 px-3'} ${className}`}
    >
      {/* Sun / Moon / Full Moon */}
      {!isRain && (
        <div
          aria-hidden="true"
          className={`absolute top-2.5 right-3.5 rounded-full ${compact ? 'w-6 h-6' : 'w-9 h-9'} ${
            isNight
              ? fullMoon
                ? 'bg-[#fef9c3] shadow-[0_0_0_6px_rgba(254,249,195,0.28),0_0_18px_rgba(254,240,138,0.65)]'
                : 'bg-[#f3f0d8] shadow-[inset_-7px_-2px_0_#9da4bd]'
              : 'bg-[#ffd93b] shadow-[0_0_0_7px_rgba(255,233,138,0.4)]'
          }`}
        />
      )}

      {/* Stars at night */}
      {isNight && (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16 pointer-events-none opacity-80">
          <span className="absolute top-3 left-[18%] w-1 h-1 rounded-full bg-white" />
          <span className="absolute top-6 left-[38%] w-1 h-1 rounded-full bg-white/80" />
          <span className="absolute top-4 left-[62%] w-1.5 h-1.5 rounded-full bg-amber-100" />
          <span className="absolute top-9 left-[78%] w-1 h-1 rounded-full bg-white/70" />
        </div>
      )}

      {/* Cloud */}
      <div
        aria-hidden="true"
        className={`cloud-anim absolute top-5 left-[10%] rounded-full pointer-events-none ${compact ? 'w-11 h-3.5' : 'w-16 h-5'} ${
          isNight ? 'bg-white/20' : storm ? 'bg-slate-600/80' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
        }`}
      >
        <span
          className={`absolute -top-2 left-2.5 rounded-full ${compact ? 'w-5 h-5' : 'w-7 h-7'} ${
            isNight ? 'bg-white/20' : storm ? 'bg-slate-600/80' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
          }`}
        />
        <span
          className={`absolute -top-1 right-2 rounded-full ${compact ? 'w-4 h-4' : 'w-5 h-5'} ${
            isNight ? 'bg-white/20' : storm ? 'bg-slate-600/80' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
          }`}
        />
      </div>

      {/* Meadow hills & wooden fence */}
      <svg
        viewBox="0 0 300 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`absolute left-0 bottom-0 w-full h-[46%] pointer-events-none ${isNight ? 'brightness-50 saturate-75' : ''}`}
      >
        <path d="M0 45Q70 0 150 40T300 25V100H0z" fill="#8bc25f" />
        <path d="M0 60h300M0 72h300" stroke="#c7975f" strokeWidth="4" />
        <path
          d={[...Array(12)].map((_, i) => `M${i * 27 + 4} 84V52l5-7l5 7v32z`).join('')}
          fill="#dfb379"
        />
        <path d="M0 78Q150 64 300 80V100H0z" fill="#5e9938" />
      </svg>

      {/* Content */}
      <div className="relative z-10">{children}</div>

      {/* Living Symbiotic Companion Layer */}
      {(hasBee || hasButterfly || hasSparrow || hasLadybug || hasFrog || hasWorm || hasOwl) && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {hasBee && (
            <svg className="eco-bee absolute top-[28%] left-[18%] w-5 h-5" viewBox="0 0 24 24">
              <ellipse cx="10" cy="8" rx="4" ry="2.5" fill="#e0f2fe" opacity="0.88" />
              <ellipse cx="14" cy="8" rx="3.5" ry="2.2" fill="#bae6fd" opacity="0.8" />
              <ellipse cx="12" cy="13" rx="6" ry="4" fill="#facc15" stroke="#422006" strokeWidth="1" />
              <path d="M10 9.4v7.2M13.5 9.4v7.2" stroke="#422006" strokeWidth="1.6" />
              <circle cx="7.5" cy="12.5" r="0.8" fill="#1c1917" />
            </svg>
          )}
          {hasButterfly && (
            <svg className="eco-butterfly absolute top-[22%] right-[16%] w-6 h-6" viewBox="0 0 24 24">
              <path d="M12 12c-4-7-10-4-8 1c-2 4 4 7 8 1z" fill="#a855f7" opacity="0.9" />
              <path d="M12 12c4-7 10-4 8 1c2 4-4 7-8 1z" fill="#ec4899" opacity="0.9" />
              <line x1="12" y1="8" x2="12" y2="17" stroke="#3b0764" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          )}
          {hasSparrow && (
            <svg className="cloud-anim absolute top-[14%] left-[42%] w-5 h-5" viewBox="0 0 24 24">
              <path d="M4 13c4-4 7-3 8 0c2-3 5-4 8 0c-3 0-6 2-8 4c-2-2-5-4-8-4z" fill="#78350f" opacity="0.88" />
            </svg>
          )}
          {hasOwl && (
            <svg className="absolute top-[16%] left-[12%] w-5 h-5 opacity-90" viewBox="0 0 24 24">
              <ellipse cx="12" cy="13" rx="6" ry="7" fill="#78716c" stroke="#292524" strokeWidth="1" />
              <circle cx="10" cy="11" r="2" fill="#fef08a" />
              <circle cx="14" cy="11" r="2" fill="#fef08a" />
              <circle cx="10" cy="11" r="0.8" fill="#1c1917" />
              <circle cx="14" cy="11" r="0.8" fill="#1c1917" />
              <path d="M11 13.5l1 1.5l1-1.5z" fill="#d97706" />
            </svg>
          )}
          {hasLadybug && (
            <svg className="eco-ladybug absolute bottom-[16%] left-[16%] w-4 h-4" viewBox="0 0 20 20">
              <circle cx="10" cy="11" r="6" fill="#dc2626" stroke="#450a0a" strokeWidth="1" />
              <circle cx="10" cy="5" r="2.6" fill="#1c1917" />
              <line x1="10" y1="6" x2="10" y2="17" stroke="#1c1917" strokeWidth="1" />
              <circle cx="7.5" cy="10" r="1" fill="#1c1917" />
              <circle cx="12.5" cy="12.5" r="1" fill="#1c1917" />
            </svg>
          )}
          {hasFrog && (
            <svg className="eco-frog absolute bottom-[8%] right-[14%] w-5 h-5" viewBox="0 0 24 24">
              <ellipse cx="12" cy="15" rx="7" ry="5" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
              <circle cx="8.5" cy="10.5" r="2.3" fill="#22c55e" stroke="#14532d" strokeWidth="0.9" />
              <circle cx="15.5" cy="10.5" r="2.3" fill="#22c55e" stroke="#14532d" strokeWidth="0.9" />
              <circle cx="8.5" cy="10.2" r="0.9" fill="#1c1917" />
              <circle cx="15.5" cy="10.2" r="0.9" fill="#1c1917" />
              <path d="M9.5 16q2.5 1.8 5 0" stroke="#14532d" strokeWidth="1" fill="none" strokeLinecap="round" />
            </svg>
          )}
          {hasWorm && (
            <svg className="absolute bottom-[1px] left-[32%] w-6 h-3 opacity-85" viewBox="0 0 28 12">
              <path d="M2 8q4-5 8 0t8 0t8-2" stroke="#f59e0b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </svg>
          )}
        </div>
      )}

      {/* Lightweight Seasonal & Regional Atmosphere Tint */}
      {(seasonOverlay || regionOverlay) && (
        <div aria-hidden="true" className={`absolute inset-0 pointer-events-none z-10 ${seasonOverlay} ${regionOverlay}`} />
      )}

      {/* Soil Surface Visual Strip (dry / moist / waterlogged sheen) */}
      {soilSurfaceHex && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-3 pointer-events-none z-10"
          style={{
            backgroundColor: soilSurfaceHex,
            opacity: soilVisual === 'waterlogged' ? 0.92 : soilVisual === 'dry' ? 0.85 : 0.72,
            backgroundImage:
              soilVisual === 'dry'
                ? 'repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(60,35,15,0.35) 14px, rgba(60,35,15,0.35) 16px)'
                : soilVisual === 'waterlogged'
                  ? 'linear-gradient(180deg, rgba(125,211,252,0.58) 0%, rgba(14,116,144,0.35) 100%)'
                  : undefined,
          }}
        />
      )}

      {/* Mist / Rain overlay */}
      {isMist && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[55%] pointer-events-none z-20 bg-gradient-to-t from-white/45 via-slate-200/20 to-transparent"
        />
      )}
      {isRain && (
        <div
          aria-hidden="true"
          className={`rain-layer absolute inset-0 pointer-events-none z-20 ${
            storm ? 'brightness-90 contrast-125' : isLightRain ? 'opacity-45' : ''
          }`}
        />
      )}
    </div>
  );
});
