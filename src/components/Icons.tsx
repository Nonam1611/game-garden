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
  }
};
