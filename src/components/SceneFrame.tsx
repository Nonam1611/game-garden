import React, { useId, useMemo } from 'react';
import { PLANTS } from '../game/data';
import { buildPlantSvgMarkup } from '../game/plantSvg';
import type { WeatherKey } from '../game/types';

interface PlantArtProps {
  id: string;
  growth?: number;
  health?: number;
  watered?: boolean;
  locked?: boolean;
  className?: string;
  sway?: boolean;
}

export const PlantArt: React.FC<PlantArtProps> = React.memo(({
  id,
  growth,
  health = 5,
  watered = true,
  locked = false,
  className = 'w-full h-full max-h-[210px]',
  sway = false,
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
    !locked && def.tier === 5
      ? 'tier-glow-5'
      : !locked && def.tier === 4
        ? 'tier-glow-4'
        : '';

  return (
    <svg
      viewBox="0 0 300 304"
      role="img"
      aria-label={locked ? 'Cây chưa mở khóa' : def.n}
      className={`block mx-auto drop-shadow-sm ${tierGlow} ${locked ? 'plant-locked' : ''} ${sway && !locked ? 'plant-sway' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: svgBody }}
    />
  );
});

interface SceneFrameProps {
  sky: WeatherKey | 'night';
  className?: string;
  compact?: boolean;
  children: React.ReactNode;
}

export const SceneFrame: React.FC<SceneFrameProps> = React.memo(({
  sky,
  className = '',
  compact = false,
  children,
}) => {
  const isNight = sky === 'night';
  const isRain = sky === 'mua';

  return (
    <div
      className={`relative overflow-hidden rounded-xl scene-${sky} ${compact ? 'pt-3 pb-1 px-2' : 'pt-5 pb-2 px-3'} ${className}`}
    >
      {/* Sun / Moon */}
      {!isRain && (
        <div
          aria-hidden="true"
          className={`absolute top-2.5 right-3.5 rounded-full ${compact ? 'w-6 h-6' : 'w-9 h-9'} ${
            isNight
              ? 'bg-[#f3f0d8] shadow-[inset_-7px_-2px_0_#9da4bd]'
              : 'bg-[#ffd93b] shadow-[0_0_0_7px_rgba(255,233,138,0.4)]'
          }`}
        />
      )}

      {/* Stars at night */}
      {isNight && (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16 pointer-events-none opacity-75">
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
          isNight ? 'bg-white/20' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
        }`}
      >
        <span
          className={`absolute -top-2 left-2.5 rounded-full ${compact ? 'w-5 h-5' : 'w-7 h-7'} ${
            isNight ? 'bg-white/20' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
          }`}
        />
        <span
          className={`absolute -top-1 right-2 rounded-full ${compact ? 'w-4 h-4' : 'w-5 h-5'} ${
            isNight ? 'bg-white/20' : isRain ? 'bg-slate-400/70' : 'bg-white/85'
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

      {/* Rain overlay */}
      {isRain && <div aria-hidden="true" className="rain-layer absolute inset-0 pointer-events-none z-20" />}
    </div>
  );
});
