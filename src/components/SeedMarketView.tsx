import React, { useState } from 'react';
import { Check, PackagePlus, ShoppingBag, Tag } from 'lucide-react';
import { MUTATIONS, PLANTS, TIERS, TRAITS } from '../game/data';
import { getSpecimenPrice } from '../game/engine';
import type { GameState, PlantSpecimen, SeedListing, ViewKey } from '../game/types';
import { CoinIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface SeedMarketViewProps {
  state: GameState;
  breederName: string;
  onBuyNpcOffer: (offer: SeedListing) => void;
  onListSpecimen: (specimenId: string, price: number) => void;
  onClaimListing: (listingId: string) => void;
  onCancelListing: (listingId: string) => void;
  onQuickSellSpecimen: (specimenId: string, price: number) => void;
  onNavigate: (view: ViewKey) => void;
}

export const SeedMarketView: React.FC<SeedMarketViewProps> = ({
  state,
  breederName,
  onBuyNpcOffer,
  onListSpecimen,
  onClaimListing,
  onCancelListing,
  onQuickSellSpecimen,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const packableSpecs = (state.specimens || []).filter(
    (s) => PLANTS[s.speciesId] && !s.isLegacy && !s.listed && !s.inAuction
  );
  const [selectedSpecId, setSelectedSpecId] = useState<string>(packableSpecs[0]?.id || '');
  const selectedSpec: PlantSpecimen | undefined =
    packableSpecs.find((s) => s.id === selectedSpecId) || packableSpecs[0];

  const baseVal = selectedSpec ? getSpecimenPrice(selectedSpec) : 0;
  const [pricePct, setPricePct] = useState<number>(100);
  const listPrice = Math.max(30, Math.round((baseVal * pricePct) / 100));
  const quickPrice = Math.round(baseVal * 0.85);

  const playerListings = (state.seedListings || []).filter((l) => l.isPlayer);
  const soldCount = playerListings.filter((l) => l.sold).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Chợ hạt giống F1</h2>
          <p className="text-sm text-[var(--mut)]">
            Đóng gói hạt giống do chính bạn lai tạo (in tên người lai tạo đầu tiên) để bán hoặc săn hạt độc lạ từ thương lái mỗi ngày.
          </p>
        </div>
        <button
          onClick={() => onNavigate('gene')}
          className="btn-tactile px-4 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-bold text-[var(--ink)] shadow-[0_2px_0_var(--line)] cursor-pointer whitespace-nowrap"
        >
          Lai thêm hạt F1
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setTab('buy')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'buy' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          Gian hàng hạt giống ({(state.npcSeedOffers || []).filter((o) => !o.sold).length})
        </button>
        <button
          onClick={() => setTab('sell')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'sell' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Tag className="w-4 h-4" />
          Đóng gói &amp; Rao bán {soldCount > 0 ? `(${soldCount} đã bán)` : ''}
        </button>
      </div>

      {/* BUY TAB */}
      {tab === 'buy' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(state.npcSeedOffers || []).map((offer) => {
            const spec = offer.specimen;
            const def = PLANTS[spec.speciesId];
            if (!def) return null;
            const mut = MUTATIONS[spec.mutation || 'none'];
            const affordable = state.coin >= offer.price;
            return (
              <div
                key={offer.id}
                className={`rounded-2xl bg-[var(--paper)] border p-4 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-3 ${
                  offer.sold ? 'border-[var(--line)] opacity-60' : 'border-[var(--line)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="h-32 rounded-xl bg-[var(--paper-alt)] p-2">
                    <PlantArt
                      id={spec.speciesId}
                      mutation={spec.mutation}
                      leafHue={spec.leafHue}
                      className="w-full h-full"
                    />
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--mut)]">
                      Lai tạo đầu tiên: <strong className="text-[var(--ink)]">{spec.breederName}</strong>
                    </div>
                    <h3 className="font-display font-bold text-base text-[var(--ink)] truncate">
                      {spec.nickname}
                    </h3>
                    <div className="text-xs font-semibold tabular-nums" style={{ color: mut.color }}>
                      {mut.name} · {TIERS[def.tier].name}
                    </div>
                  </div>
                  <div className="text-xs text-[var(--mut)] tabular-nums space-y-0.5">
                    <div>Thuần chủng {spec.purity}% · Đột biến {spec.mutationRate}%</div>
                    <div className="truncate">
                      Gen: {spec.traits.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
                    </div>
                  </div>
                </div>

                {offer.sold ? (
                  <div className="py-2 rounded-xl bg-[var(--paper-alt)] text-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center gap-1">
                    <Check className="w-4 h-4" />
                    Đã mua về vườn
                  </div>
                ) : (
                  <button
                    onClick={() => onBuyNpcOffer(offer)}
                    disabled={!affordable}
                    className="btn-tactile w-full py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1.5 tabular-nums"
                  >
                    <CoinIcon className="w-3.5 h-3.5" />
                    Mua hạt ({offer.price} xu)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SELL TAB */}
      {tab === 'sell' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Packaging Workbench */}
          <section className="lg:col-span-5 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-[var(--green)]" />
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">Đóng gói thẻ hạt giống</h3>
            </div>

            {!selectedSpec ? (
              <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-5 text-xs text-[var(--mut)] space-y-2">
                <p>Chưa có cá thể F1 nào sẵn sàng đóng gói (không nằm trong Bảo tồn hoặc Đấu giá).</p>
                <button
                  onClick={() => onNavigate('gene')}
                  className="text-purple-700 dark:text-purple-300 font-bold hover:underline cursor-pointer"
                >
                  Vào Phòng di truyền để lai giống →
                </button>
              </div>
            ) : (
              <>
                <select
                  aria-label="Chọn cá thể đóng gói"
                  value={selectedSpec.id}
                  onChange={(e) => setSelectedSpecId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                >
                  {packableSpecs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nickname} · {MUTATIONS[s.mutation].name} · Thuần {s.purity}%
                    </option>
                  ))}
                </select>

                {/* Seed Card Preview */}
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 flex items-center gap-3.5">
                  <div className="w-20 h-20 shrink-0">
                    <PlantArt
                      id={selectedSpec.speciesId}
                      mutation={selectedSpec.mutation}
                      leafHue={selectedSpec.leafHue}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5 text-xs">
                    <div className="font-display font-bold text-base text-[var(--ink)] truncate">
                      {selectedSpec.nickname}
                    </div>
                    <div className="text-[var(--mut)]">
                      Người lai tạo: <strong className="text-[var(--ink)]">{selectedSpec.breederName || breederName}</strong>
                    </div>
                    <div className="tabular-nums text-[var(--mut)]">
                      {MUTATIONS[selectedSpec.mutation].name} · Thuần {selectedSpec.purity}% · ĐB {selectedSpec.mutationRate}%
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold tabular-nums">
                    <span className="text-[var(--mut)]">Khung giá niêm yết ({pricePct}%)</span>
                    <span className="text-[var(--ink)]">{listPrice} xu</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={140}
                    step={5}
                    value={pricePct}
                    onChange={(e) => setPricePct(Number(e.target.value))}
                    className="w-full accent-[var(--green)]"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => onListSpecimen(selectedSpec.id, listPrice)}
                    className="btn-tactile flex-1 py-2.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer tabular-nums"
                  >
                    Đăng bán ({listPrice} xu)
                  </button>
                  <button
                    onClick={() => onQuickSellSpecimen(selectedSpec.id, quickPrice)}
                    className="btn-tactile px-4 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer tabular-nums"
                  >
                    Bán nhanh ({quickPrice} xu)
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Active Player Listings */}
          <section className="lg:col-span-7 space-y-3">
            <h3 className="font-display font-bold text-lg text-[var(--ink)]">
              Hạt giống đang rao bán ({playerListings.length})
            </h3>
            {playerListings.length === 0 ? (
              <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center text-sm text-[var(--mut)]">
                Bạn chưa đăng gói hạt giống nào. Thương lái NPC sẽ tự động tìm mua qua mỗi ngày trong game.
              </div>
            ) : (
              <div className="space-y-3">
                {playerListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 shrink-0 rounded-xl bg-[var(--paper-alt)] p-1">
                        <PlantArt
                          id={listing.specimen.speciesId}
                          mutation={listing.specimen.mutation}
                          leafHue={listing.specimen.leafHue}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-base text-[var(--ink)] truncate">
                          {listing.specimen.nickname}
                        </div>
                        <div className="text-xs text-[var(--mut)] tabular-nums">
                          {listing.price} xu · Lai tạo: {listing.specimen.breederName} ·{' '}
                          {listing.sold ? 'Đã có người mua!' : 'Đang chờ khách'}
                        </div>
                      </div>
                    </div>

                    {listing.sold ? (
                      <button
                        onClick={() => onClaimListing(listing.id)}
                        className="btn-tactile px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer tabular-nums"
                      >
                        Nhận +{listing.soldCoin || listing.price} xu
                      </button>
                    ) : (
                      <button
                        onClick={() => onCancelListing(listing.id)}
                        className="btn-tactile px-3.5 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
                      >
                        Rút về
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
