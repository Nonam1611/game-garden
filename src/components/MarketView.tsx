import React from 'react';
import { BookOpen, Check, Sprout, TrendingUp } from 'lucide-react';
import { CARE_BOOKS, PLANTS, RESOURCE_NAMES, TIERS } from '../game/data';
import { getDailyHotCrops, getSellPrice } from '../game/engine';
import type { CareBookDef, GameState, MarketOrder, ResourceKey, ViewKey } from '../game/types';
import { CoinIcon, ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface MarketViewProps {
  state: GameState;
  onSell: (plantId: string, qty: number) => void;
  onFulfillOrder: (orderId: string) => void;
  onBuyBook: (book: CareBookDef) => void;
  onNavigate: (view: ViewKey) => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  state,
  onSell,
  onFulfillOrder,
  onBuyBook,
  onNavigate,
}) => {
  const hotCrops = getDailyHotCrops(state.day);
  const invEntries = Object.entries(state.inv).filter(([id, qty]) => PLANTS[id] && qty > 0);

  const canFulfill = (order: MarketOrder) =>
    !order.claimed && order.needs.every((n) => (state.inv[n.id] || 0) >= n.qty);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Chợ quê</h2>
        <p className="text-sm text-[var(--mut)]">
          Bán nông sản, giao đơn hàng thương lái và mua sách hướng dẫn chăm sóc 300 loài cây.
        </p>
      </div>

      {/* Care Guide Book Stall */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-[var(--ink)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--green)]" />
            Sạp sách hướng dẫn chăm sóc cây
          </h3>
          {Object.values(state.books).some(Boolean) && (
            <button
              onClick={() => onNavigate('guide')}
              className="text-xs font-semibold text-[var(--green)] hover:underline cursor-pointer"
            >
              Mở tủ sách đã mua →
            </button>
          )}
        </div>

        <div className="grid gap-3.5 md:grid-cols-3">
          {CARE_BOOKS.map((book) => {
            const owned = Boolean(state.books[book.id]);
            const canBuy = state.coin >= book.price;
            return (
              <div
                key={book.id}
                className={`rounded-2xl bg-[var(--paper)] border p-4 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-3 ${
                  owned ? 'border-emerald-500/50' : 'border-[var(--line)]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[var(--mut)]">{book.subtitle}</div>
                  <h4 className="font-display font-bold text-base text-[var(--ink)] leading-tight">
                    {book.title}
                  </h4>
                  <p className="text-xs text-[var(--mut)] leading-relaxed">{book.desc}</p>
                </div>

                {owned ? (
                  <button
                    onClick={() => onNavigate('guide')}
                    className="btn-tactile w-full py-2 rounded-xl bg-[var(--paper-alt)] border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    Đã sở hữu · Đọc ngay
                  </button>
                ) : (
                  <button
                    onClick={() => onBuyBook(book)}
                    disabled={!canBuy}
                    className="btn-tactile w-full py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1.5 tabular-nums"
                  >
                    <CoinIcon className="w-3.5 h-3.5" />
                    Mua sách ({book.price} xu)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Hot Crops */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-600" />
          <h3 className="font-display font-bold text-lg text-[var(--ink)]">
            Hàng được giá hôm nay (+35%)
          </h3>
        </div>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
          {hotCrops.map((id) => {
            const def = PLANTS[id];
            const tier = TIERS[def.tier];
            const ownedQty = state.inv[id] || 0;
            const unitPrice = getSellPrice(state, id, hotCrops);
            return (
              <div
                key={id}
                className="rounded-xl bg-[var(--paper-alt)] border border-amber-500/35 p-3 flex items-center gap-3"
              >
                <div className="w-14 h-14 shrink-0">
                  <PlantArt id={id} className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                    {def.n}
                  </div>
                  <div className="text-xs font-semibold tabular-nums" style={{ color: tier.color }}>
                    {unitPrice} xu / cái
                  </div>
                  <div className="text-[11px] text-[var(--mut)] tabular-nums">
                    Trong giỏ: {ownedQty}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Village NPC Orders */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[var(--ink)]">Đơn hàng thương lái</h3>
        <div className="grid gap-3.5 md:grid-cols-3">
          {state.orders.map((order) => {
            const ready = canFulfill(order);
            return (
              <div
                key={order.id}
                className={`rounded-2xl bg-[var(--paper)] border p-4 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-3 ${
                  order.claimed
                    ? 'border-[var(--line)] opacity-65'
                    : ready
                      ? 'border-emerald-500/60'
                      : 'border-[var(--line)]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base text-[var(--ink)]">
                      {order.npc}
                    </span>
                    {order.claimed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        Đã giao
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">Cần giao:</div>
                    {order.needs.map((n) => {
                      const have = state.inv[n.id] || 0;
                      const enough = have >= n.qty;
                      return (
                        <div key={n.id} className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-[var(--ink)] font-medium">{PLANTS[n.id]?.n}</span>
                          <span className={enough ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[var(--mut)]'}>
                            {have}/{n.qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-[var(--line)] space-y-1">
                    <div className="text-[11px] font-semibold text-[var(--mut)]">Trả thưởng:</div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-[var(--ink)] tabular-nums">
                      {Object.entries(order.reward).map(([k, val]) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                          {val} {RESOURCE_NAMES[k as ResourceKey]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onFulfillOrder(order.id)}
                  disabled={!ready}
                  className="btn-tactile w-full py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer"
                >
                  {order.claimed ? 'Đã hoàn thành' : ready ? 'Giao hàng nhận thưởng' : 'Chưa đủ nông sản'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Player Crop Stall */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-bold text-[var(--ink)]">Giỏ nông sản của bạn</h3>
          <span className="text-xs text-[var(--mut)] tabular-nums">
            Bán kèm thưởng mỗi loại nguyên liệu ủ phân +1
          </span>
        </div>

        {invEntries.length === 0 ? (
          <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center space-y-3">
            <p className="text-sm text-[var(--mut)]">
              Giỏ hàng đang trống. Thu hoạch cây trưởng thành trong Khu vườn để mang ra Chợ bán nhé.
            </p>
            <button
              onClick={() => onNavigate('garden')}
              className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
            >
              <Sprout className="w-4 h-4" />
              Ra khu vườn
            </button>
          </div>
        ) : (
          <div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {invEntries.map(([id, qty]) => {
              const def = PLANTS[id];
              const tier = TIERS[def.tier];
              const isHot = hotCrops.includes(id);
              const unitPrice = getSellPrice(state, id, hotCrops);
              return (
                <div
                  key={id}
                  className={`rounded-2xl bg-[var(--paper)] border p-4 shadow-[0_3px_0_var(--line)] flex flex-col gap-3 ${
                    isHot ? 'border-amber-500/60' : 'border-[var(--line)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 shrink-0 rounded-xl bg-[var(--paper-alt)] p-1">
                      <PlantArt id={id} className="w-full h-full" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-display font-bold text-base text-[var(--ink)] truncate">
                          {def.n}
                        </h4>
                        <span className="text-xs font-semibold shrink-0" style={{ color: tier.color }}>
                          {tier.name}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--mut)] tabular-nums">
                        Số lượng: <strong className="text-[var(--ink)]">{qty}</strong>
                        {isHot && (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            {' '}· Giá cao +35%
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1 tabular-nums">
                        <CoinIcon className="w-3.5 h-3.5" />
                        {unitPrice} xu / cái · {tier.sellBonusDrop}% rớt vé
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onSell(id, 1)}
                      className="btn-tactile flex-1 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer tabular-nums"
                    >
                      Bán 1 (+{unitPrice} xu)
                    </button>
                    {qty > 1 && (
                      <button
                        onClick={() => onSell(id, qty)}
                        className="btn-tactile flex-1 py-2 rounded-xl bg-[var(--paper-alt)] text-[var(--ink)] border border-[var(--line)] text-xs font-semibold shadow-[0_3px_0_var(--line)] cursor-pointer tabular-nums"
                      >
                        Bán hết ({qty})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
