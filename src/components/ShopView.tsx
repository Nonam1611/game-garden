import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { PLANTS, RESOURCE_NAMES, SHOP_ITEMS, TIERS } from '../game/data';
import { hasEnoughCost } from '../game/engine';
import type { GameState, PullResult, ResourceKey, ShopItem } from '../game/types';
import { ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface ShopViewProps {
  state: GameState;
  lastBoxResult: PullResult | null;
  onBuy: (item: ShopItem) => void;
  onClearBoxResult: () => void;
}

const CATEGORIES: Array<{ key: 'all' | ShopItem['category']; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'mutation', label: 'Đột biến' },
  { key: 'tickets', label: 'Vé quay' },
  { key: 'care', label: 'Chăm sóc' },
  { key: 'materials', label: 'Nguyên liệu' },
  { key: 'exchange', label: 'Đổi ngược & Hộp' },
];

export const ShopView: React.FC<ShopViewProps> = ({
  state,
  lastBoxResult,
  onBuy,
  onClearBoxResult,
}) => {
  const [cat, setCat] = useState<'all' | ShopItem['category']>('all');

  const items = SHOP_ITEMS.filter((it) => cat === 'all' || it.category === cat);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Cửa hàng trao đổi</h2>
          <p className="text-sm text-[var(--mut)]">
            Đổi xu, nguyên liệu ủ phân, vé quay hoặc tinh chất cây lấy vật phẩm hữu ích và hộp hạt giống hiếm.
          </p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => setCat(c.key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              cat === c.key
                ? 'bg-[var(--green)] text-white'
                : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Mystery Box Opened Banner */}
      {lastBoxResult && (
        <div className="pop-bounce rounded-2xl border-4 bg-[var(--paper)] p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderColor: TIERS[lastBoxResult.tier].color }}
        >
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 shrink-0">
              <PlantArt id={lastBoxResult.id} className="w-full h-full" />
            </div>
            <div>
              <div className="text-xs font-semibold" style={{ color: TIERS[lastBoxResult.tier].color }}>
                Mở hộp hạt giống — {TIERS[lastBoxResult.tier].name}
              </div>
              <div className="text-xl font-extrabold font-display text-[var(--ink)]">
                {PLANTS[lastBoxResult.id].n}
              </div>
              <div className="text-xs text-[var(--mut)]">
                {lastBoxResult.isNew ? 'Thẻ mới đã thêm vào Sổ cây!' : 'Thẻ trùng +1 dùng để nâng gen.'}
              </div>
            </div>
          </div>
          <button
            onClick={onClearBoxResult}
            className="btn-tactile px-4 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold cursor-pointer"
          >
            Đóng thông báo
          </button>
        </div>
      )}

      {/* Shop Grid */}
      <div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const affordable = hasEnoughCost(state, item.cost);
          const gainEntries = Object.entries(item.gain);
          const costEntries = Object.entries(item.cost);

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-3.5"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] flex items-center justify-center shrink-0">
                      {item.mysteryBox ? (
                        <Package className="w-5 h-5 text-purple-600" />
                      ) : gainEntries.length > 0 ? (
                        <ResourceIcon type={gainEntries[0][0] as ResourceKey} className="w-5 h-5" />
                      ) : null}
                    </span>
                    <h3 className="font-display font-bold text-base text-[var(--ink)] leading-tight">
                      {item.name}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-[var(--mut)] leading-relaxed">{item.desc}</p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[var(--line)]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[var(--ink)] tabular-nums">
                  <span className="text-[var(--mut)] font-medium">Giá:</span>
                  {costEntries.map(([k, q]) => (
                    <span key={k} className="inline-flex items-center gap-1">
                      <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                      {q} {RESOURCE_NAMES[k as ResourceKey]}
                    </span>
                  ))}
                </div>

                <button
                  onClick={() => onBuy(item)}
                  disabled={!affordable}
                  className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white text-sm font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer"
                >
                  {affordable ? 'Trao đổi ngay' : 'Chưa đủ vật phẩm'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
