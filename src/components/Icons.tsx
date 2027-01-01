import React from 'react';
import type { ResourceKey } from '../game/types';

interface IconProps {
  className?: string;
}

export const DropIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2q8 10 8 14a8 6.5 0 01-16 0q0-4 8-14" fill="#35a4e8" />
    <path d="M8.5 16q0 2.5 2.5 3.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.8" />
  </svg>
);

export const CoinIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#e6a619" />
    <circle cx="12" cy="12" r="7.5" fill="#ffd95a" stroke="#b87c00" strokeWidth="1" />
    <path d="M12 8v8M9.8 10h4.4" stroke="#b87c00" strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);

export const GrassIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 21C10 14 6 10 2 9q8 0 10 8q0-10 5-15q-1 8-2 12q3-5 7-6q-6 5-8 13z" fill="#4fa632" />
  </svg>
);

export const BoneIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M6.5 14.5l8-8a2.7 2.7 0 114.2 1.2a2.7 2.7 0 11-1.2 4.2l-8 8a2.7 2.7 0 11-4.2-1.2a2.7 2.7 0 111.2-4.2"
      fill="#f3e6c8"
      stroke="#9d835b"
      strokeWidth="1.2"
    />
  </svg>
);

export const BananaIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M19 3q3.5 13-9 17.5q-4.8 1-7.5-2.8q13.2 0 13.5-14.7z" fill="#f5c922" stroke="#9e740b" strokeWidth="1.1" />
    <path d="M18 3.5l1.5-1.5" stroke="#5e4310" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const TicketIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3" y="4" width="11" height="16" rx="2" fill="#4a7ed0" transform="rotate(-10 8.5 12)" />
    <rect x="9" y="3" width="12" height="17" rx="2" fill="#ffd23f" stroke="#a87b10" strokeWidth="1.2" />
    <path d="M15 7.2l1.2 2.5l2.7.4l-2 1.8l.5 2.7l-2.4-1.3l-2.4 1.3l.5-2.7l-2-1.8l2.7-.4z" fill="#d92d4f" />
  </svg>
);

export const EssenceIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2l6.5 8L12 22L5.5 10z" fill="#8f54db" stroke="#582c96" strokeWidth="1.2" />
    <path d="M12 2l2.5 8L12 22L9.5 10z" fill="#c39cf5" opacity="0.7" />
    <path d="M5.5 10h13" stroke="#fff" strokeWidth="1" opacity="0.6" />
  </svg>
);

export const UniversalBagIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M8 3h8l-1 3H9z" fill="#8a4f28" />
    <path d="M6 6h12l2 5v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8z" fill="#d49e46" stroke="#7a4c1d" strokeWidth="1.2" />
    <path d="M12 10q3 2 3 4.5a3 3 0 01-6 0q0-2.5 3-4.5" fill="#4d9a32" />
  </svg>
);

export const BoostIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M9 3h6v3l4 8.5A4 4 0 0115.4 20H8.6A4 4 0 015 14.5L9 6z" fill="#4bc4a0" stroke="#226e58" strokeWidth="1.2" />
    <path d="M8 14h8l1.6 3.2A2.5 2.5 0 0115.3 20H8.7a2.5 2.5 0 01-2.3-2.8z" fill="#2aa37e" />
    <path d="M12 11l1.5 3h-3z" fill="#fff" opacity="0.85" />
  </svg>
);

export const MoonDustIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M14.5 3a8.5 8.5 0 107.5 12.5A7 7 0 0114.5 3z" fill="#6366f1" stroke="#312e81" strokeWidth="1.1" />
    <circle cx="17.5" cy="6.5" r="1.4" fill="#fef08a" />
    <circle cx="20" cy="10" r="1" fill="#fde047" />
  </svg>
);

export const CrystalDewIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2l6 7.5L12 22L6 9.5z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.1" />
    <path d="M12 2l2.5 7.5L12 22L10 9.5z" fill="#e0f2fe" opacity="0.75" />
    <path d="M6 9.5h12" stroke="#bae6fd" strokeWidth="1" />
  </svg>
);

export const AncientCompostIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M5 17c0-5 3.5-9 7-11c3.5 2 7 6 7 11a4 4 0 01-4 4H9a4 4 0 01-4-4z" fill="#b45309" stroke="#78350f" strokeWidth="1.1" />
    <path d="M12 9c2 1.5 3 4 0 7c-3-3-2-5.5 0-7z" fill="#fbbf24" />
    <path d="M12 6v-3M9 7l-1.5-2M15 7l1.5-2" stroke="#d97706" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const StarSapIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2q6.5 9 6.5 13.5a6.5 6.5 0 01-13 0Q5.5 11 12 2z" fill="#f59e0b" stroke="#92400e" strokeWidth="1.1" />
    <path d="M12 8l1.1 2.4l2.5.4l-1.8 1.7l.4 2.5L12 13.8L9.8 15l.4-2.5l-1.8-1.7l2.5-.4z" fill="#fef3c7" />
  </svg>
);

export const ChronoShardIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2l7 6l-3 12l-4 2l-4-2L5 8z" fill="#6366f1" stroke="#312e81" strokeWidth="1.1" />
    <path d="M12 2l3 6l-3 14l-3-14z" fill="#c7d2fe" opacity="0.65" />
    <path d="M12 7v5l3 2" stroke="#eef2ff" strokeWidth="1.4" strokeLinecap="round" fill="none" />
  </svg>
);

export const EtherDewIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2q7.5 8.8 7.5 13.5a7.5 7 0 01-15 0Q4.5 10.8 12 2z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.3" />
    <path d="M12 5.5q4.5 5.5 4.5 9a4.5 4.2 0 01-9 0q0-3.5 4.5-9z" fill="#38bdf8" opacity="0.7" />
    <circle cx="9.5" cy="14" r="1.4" fill="#fff" />
  </svg>
);

export const MineralDustIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M4 18l4-8h8l4 8a2 2 0 01-1.8 3H5.8A2 2 0 014 18z" fill="#14b8a6" stroke="#115e59" strokeWidth="1.1" />
    <circle cx="10" cy="6" r="1.5" fill="#5eead4" />
    <circle cx="14.5" cy="4.5" r="1.2" fill="#99f6e4" />
    <circle cx="12" cy="14" r="1.8" fill="#ccfbf1" opacity="0.85" />
  </svg>
);

export const FertilizerBagIcon: React.FC<{ color: string; label: string; className?: string }> = ({
  color,
  label,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M7 3h10l-1.2 3H8.2z" fill="#6b4423" />
    <path d="M5 6h14l1.5 5v9a2 2 0 01-2 2h-13a2 2 0 01-2-2v-9z" fill={color} stroke="#1f2937" strokeWidth="1.1" strokeOpacity="0.35" />
    <rect x="7" y="10.5" width="10" height="7" rx="1.5" fill="#fff" fillOpacity="0.88" />
    <text x="12" y="15.8" textAnchor="middle" fontSize="6" fontWeight="800" fill={color}>
      {label}
    </text>
  </svg>
);

export const StarBadgeIcon: React.FC<IconProps & { filled?: boolean }> = ({
  className = 'w-3.5 h-3.5',
  filled = true,
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.4l2.9 5.9l6.5.9l-4.7 4.6l1.1 6.5L12 17.2l-5.8 3.1l1.1-6.5l-4.7-4.6l6.5-.9z"
      fill={filled ? '#fbbf24' : 'transparent'}
      stroke={filled ? '#b45309' : 'currentColor'}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const ResourceIcon: React.FC<{ type: ResourceKey; className?: string }> = ({
  type,
  className = 'w-4 h-4',
}) => {
  switch (type) {
    case 'water':
      return <DropIcon className={className} />;
    case 'coin':
      return <CoinIcon className={className} />;
    case 'co':
      return <GrassIcon className={className} />;
    case 'xuong':
      return <BoneIcon className={className} />;
    case 'chuoi':
      return <BananaIcon className={className} />;
    case 'tk':
      return <TicketIcon className={className} />;
    case 'essence':
      return <EssenceIcon className={className} />;
    case 'universal':
      return <UniversalBagIcon className={className} />;
    case 'boost':
      return <BoostIcon className={className} />;
    case 'moon_dust':
      return <MoonDustIcon className={className} />;
    case 'crystal_dew':
      return <CrystalDewIcon className={className} />;
    case 'ancient_compost':
      return <AncientCompostIcon className={className} />;
    case 'star_sap':
      return <StarSapIcon className={className} />;
    case 'chrono_shard':
      return <ChronoShardIcon className={className} />;
    case 'ether_dew':
      return <EtherDewIcon className={className} />;
    case 'mineral_dust':
      return <MineralDustIcon className={className} />;
    case 'chem_fast':
      return <FertilizerBagIcon color="#0284c7" label="HH" className={className} />;
    case 'bio_shield':
      return <FertilizerBagIcon color="#16a34a" label="VS" className={className} />;
    case 'mineral_gold':
      return <FertilizerBagIcon color="#d97706" label="VL" className={className} />;
    case 'organic_prime':
      return <FertilizerBagIcon color="#65a30d" label="HC" className={className} />;
    case 'skill_special_orb':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
          <path d="M12 5.5l1.9 4.2l4.6.4l-3.5 3l1 4.5L12 15.2l-4 2.4l1-4.5l-3.5-3l4.6-.4z" fill="#fef3c7" />
        </svg>
      );
    case 'skill_active_blade':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,2.5 21,12 12,21.5 3,12" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
          <path d="M8.5 15.5L15.5 8.5M12.5 8.5h3v3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'skill_passive_root':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2.8l7.5 3.6v6.1c0 4.6-3.1 7.6-7.5 9c-4.4-1.4-7.5-4.4-7.5-9V6.4z" fill="#16a34a" stroke="#14532d" strokeWidth="1.4" />
          <path d="M12 7.5v8.5M12 11.5c1.8-1.6 3.5-1.6 4.2-.8M12 13.5c-1.8-1.6-3.5-1.6-4.2-.8" stroke="#dcfce7" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'skill_support_dew':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3c4.2 5.2 6.8 8.3 6.8 11.7a6.8 6.8 0 01-13.6 0C5.2 11.3 7.8 8.2 12 3z" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="1.4" />
          <path d="M12 11.5v5.5M9.2 14.2h5.6" stroke="#e0f2fe" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'skill_codex':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4.5" y="3" width="15" height="18" rx="2.2" fill="#7c3aed" stroke="#4c1d95" strokeWidth="1.4" />
          <rect x="7" y="6" width="10" height="12" rx="1" fill="#ede9fe" opacity="0.9" />
          <path d="M9 10h6M9 13h6M9 16h3.5" stroke="#5b21b6" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
};
