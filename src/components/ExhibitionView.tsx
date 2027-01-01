import React, { useState } from 'react';
import { Award, Gavel, Trophy } from 'lucide-react';
import { MUTATIONS, PLANTS, TIERS } from '../game/data';
import {
  evaluateExhibitionScore,
  getDailyExhibitionTheme,
  getSpecimenPrice,
} from '../game/engine';
import type { GameState, ViewKey } from '../game/types';
import { CoinIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface ExhibitionViewProps {
  state: GameState;
  onEnterExhibition: (specimenId: string) => void;
  onStartAuction: (specimenId: string) => void;
  onNextBid: () => void;
  onAcceptAuction: () => void;
  onCancelAuction: () => void;
  onNavigate: (view: ViewKey) => void;
}

export const ExhibitionView: React.FC<ExhibitionViewProps> = ({
  state,
  onEnterExhibition,
  onStartAuction,
  onNextBid,
  onAcceptAuction,
  onCancelAuction,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'fair' | 'auction'>('fair');
  const theme = getDailyExhibitionTheme(state.day);
  const eligibleSpecs = (state.specimens || []).filter(
    (s) => PLANTS[s.speciesId] && !s.listed && !s.inAuction
  );
  const auctionableSpecs = eligibleSpecs.filter((s) => !s.isLegacy);
  const [chosenFairId, setChosenFairId] = useState<string>(eligibleSpecs[0]?.id || '');
  const [chosenAuctionId, setChosenAuctionId] = useState<string>(auctionableSpecs[0]?.id || '');

  const fairSpec = eligibleSpecs.find((s) => s.id === chosenFairId) || eligibleSpecs[0];
  const fairPreview = fairSpec ? evaluateExhibitionScore(fairSpec, theme.id) : null;
  const auctionSpec = auctionableSpecs.find((s) => s.id === chosenAuctionId) || auctionableSpecs[0];
  const activeAuction = state.exhibition.auction;
  const auctionItemSpec = activeAuction
    ? (state.specimens || []).find((s) => s.id === activeAuction.specimenId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Hội chợ &amp; Đấu giá cây cảnh</h2>
          <p className="text-sm text-[var(--mut)]">
            Gửi cá thể quý hiếm dự thi theo chủ đề ngày để rinh cúp, hoặc đưa lên sàn đấu giá cho giới sưu tầm tranh mua.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
          <Trophy className="w-5 h-5" />
          <span>{state.exhibition.trophies} Cúp triển lãm</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setTab('fair')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'fair' ? 'bg-amber-600 text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Award className="w-4 h-4" />
          Triển lãm chủ đề
        </button>
        <button
          onClick={() => setTab('auction')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
            tab === 'auction' ? 'bg-amber-600 text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Gavel className="w-4 h-4" />
          Sàn đấu giá cây cảnh
        </button>
      </div>

      {/* TAB 1: THEMED EXHIBITION */}
      {tab === 'fair' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <section className="lg:col-span-5 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Chủ đề hôm nay · {theme.focusLabel}
              </div>
              <h3 className="font-display font-bold text-xl text-[var(--ink)]">{theme.title}</h3>
              <p className="text-xs text-[var(--mut)] leading-relaxed">{theme.desc}</p>
            </div>

            {state.exhibition.enteredToday ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-4 text-sm text-[var(--ink)]">
                Bạn đã dự thi hôm nay và đạt <strong>Hạng #{state.exhibition.lastRank || 1}</strong>. Quay lại vào ngày mới trong game để thử sức chủ đề tiếp theo!
              </div>
            ) : !fairSpec ? (
              <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 text-xs text-[var(--mut)] space-y-2">
                <p>Hãy lai tạo ít nhất 1 cá thể F1 trong Phòng di truyền để mang đi dự thi nhé.</p>
                <button
                  onClick={() => onNavigate('gene')}
                  className="text-purple-700 dark:text-purple-300 font-bold hover:underline cursor-pointer"
                >
                  Qua Phòng di truyền →
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <select
                  aria-label="Chọn cây dự thi"
                  value={fairSpec.id}
                  onChange={(e) => setChosenFairId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                >
                  {eligibleSpecs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nickname} · {MUTATIONS[s.mutation].name} · Thuần {s.purity}%
                    </option>
                  ))}
                </select>

                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex items-center gap-3">
                  <div className="w-20 h-20 shrink-0">
                    <PlantArt
                      id={fairSpec.speciesId}
                      mutation={fairSpec.mutation}
                      leafHue={fairSpec.leafHue}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 space-y-1 text-xs tabular-nums">
                    <div className="font-display font-bold text-base text-[var(--ink)] truncate">
                      {fairSpec.nickname}
                    </div>
                    <div className="font-bold text-amber-700 dark:text-amber-400">
                      Điểm dự kiến: {fairPreview?.total}
                    </div>
                    <div className="text-[var(--mut)]">{fairPreview?.breakdown}</div>
                  </div>
                </div>

                <button
                  onClick={() => onEnterExhibition(fairSpec.id)}
                  className="btn-tactile w-full py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-[0_4px_0_#b45309] cursor-pointer"
                >
                  Gửi cây dự thi
                </button>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_3px_0_var(--line)] p-5 space-y-3">
            <h3 className="font-display font-bold text-lg text-[var(--ink)]">Bảng xếp hạng triển lãm</h3>
            <div className="divide-y divide-[var(--line)]">
              {[...state.exhibition.lastEntries]
                .sort((a, b) => b.score - a.score)
                .map((entry, idx) => (
                  <div
                    key={`${entry.ownerName}-${entry.plantName}-${idx}`}
                    className={`py-3 flex items-center justify-between gap-3 ${
                      entry.isPlayer ? 'bg-amber-500/10 -mx-3 px-3 rounded-xl' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 text-center font-display font-extrabold text-base text-[var(--mut)] tabular-nums">
                        #{idx + 1}
                      </span>
                      <div className="w-10 h-10 shrink-0">
                        <PlantArt id={entry.speciesId} mutation={entry.mutation} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                          {entry.plantName} F{entry.generation}
                          {entry.isPlayer ? ' (Bạn)' : ''}
                        </div>
                        <div className="text-xs text-[var(--mut)] truncate">
                          {entry.ownerName} · {MUTATIONS[entry.mutation].name}
                        </div>
                      </div>
                    </div>
                    <div className="text-base font-extrabold font-display text-[var(--ink)] tabular-nums shrink-0">
                      {entry.score} đ
                    </div>
                  </div>
                ))}
            </div>
            <p className="text-xs text-[var(--mut)] pt-2 border-t border-[var(--line)]">
              Phần thưởng: Hạng 1 (+1 Cúp, 200 xu, 2 vé quay, 1 Tinh Thể Sương) · Hạng 2 (+120 xu, 1 vé quay) · Hạng 3 (+80 xu, 20 tinh chất).
            </p>
          </section>
        </div>
      )}

      {/* TAB 2: AUCTION HOUSE */}
      {tab === 'auction' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {!activeAuction ? (
            <section className="lg:col-span-6 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5 text-amber-600" />
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Mở phiên đấu giá mới</h3>
              </div>
              {!auctionSpec ? (
                <p className="text-xs text-[var(--mut)]">
                  Chưa có cá thể F1 nào khả dụng để đấu giá. Các cây đang trong Khu bảo tồn hoặc đang đăng bán ở Chợ hạt sẽ không thể đấu giá.
                </p>
              ) : (
                <>
                  <select
                    aria-label="Chọn cây đưa lên sàn đấu giá"
                    value={auctionSpec.id}
                    onChange={(e) => setChosenAuctionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                  >
                    {auctionableSpecs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nickname} · {MUTATIONS[s.mutation].name} · ~{getSpecimenPrice(s)} xu
                      </option>
                    ))}
                  </select>

                  <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3.5 flex items-center gap-3.5">
                    <div className="w-20 h-20 shrink-0">
                      <PlantArt
                        id={auctionSpec.speciesId}
                        mutation={auctionSpec.mutation}
                        leafHue={auctionSpec.leafHue}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="space-y-1 text-xs tabular-nums">
                      <div className="font-display font-bold text-base text-[var(--ink)]">
                        {auctionSpec.nickname}
                      </div>
                      <div className="text-[var(--mut)]">
                        {TIERS[PLANTS[auctionSpec.speciesId].tier].name} · {MUTATIONS[auctionSpec.mutation].name}
                      </div>
                      <div className="font-bold text-amber-700 dark:text-amber-400">
                        Giá khởi điểm: {Math.round(getSpecimenPrice(auctionSpec) * 0.9)} xu
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartAuction(auctionSpec.id)}
                    className="btn-tactile w-full py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold shadow-[0_4px_0_#b45309] cursor-pointer"
                  >
                    Đưa lên sàn đấu giá
                  </button>
                </>
              )}
            </section>
          ) : (
            <>
              <section className="lg:col-span-6 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-amber-700 dark:text-amber-400">
                    Vòng {activeAuction.round}/{activeAuction.maxRounds}
                  </span>
                  <span className="text-[var(--mut)]">Người giữ giá: {activeAuction.highestBidder}</span>
                </div>

                {auctionItemSpec && (
                  <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4">
                    <div className="w-24 h-24 shrink-0">
                      <PlantArt
                        id={auctionItemSpec.speciesId}
                        mutation={auctionItemSpec.mutation}
                        leafHue={auctionItemSpec.leafHue}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="space-y-1 text-center sm:text-left">
                      <div className="font-display font-extrabold text-xl text-[var(--ink)]">
                        {auctionItemSpec.nickname}
                      </div>
                      <div className="text-xs text-[var(--mut)]">
                        {MUTATIONS[auctionItemSpec.mutation].name} · Thuần {auctionItemSpec.purity}%
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-2xl font-display font-extrabold text-amber-600 tabular-nums">
                        <CoinIcon className="w-5 h-5" />
                        {activeAuction.currentBid} xu
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  {activeAuction.round < activeAuction.maxRounds && (
                    <button
                      onClick={onNextBid}
                      className="btn-tactile flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer"
                    >
                      Chờ lượt trả giá tiếp
                    </button>
                  )}
                  <button
                    onClick={onAcceptAuction}
                    className="btn-tactile flex-1 py-2.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer tabular-nums"
                  >
                    Chốt bán ({activeAuction.currentBid} xu)
                  </button>
                  <button
                    onClick={onCancelAuction}
                    className="btn-tactile px-4 py-2.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
                  >
                    Hủy phiên
                  </button>
                </div>
              </section>

              <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Diễn biến trả giá</h3>
                <div className="space-y-2.5">
                  {activeAuction.bids.length === 0 ? (
                    <p className="text-xs text-[var(--mut)]">
                      Phiên đã mở. Nhấn "Chờ lượt trả giá tiếp" để các nhà sưu tầm bắt đầu ra giá!
                    </p>
                  ) : (
                    activeAuction.bids.map((b, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[var(--ink)]">{b.bidder}</div>
                          <div className="text-[var(--mut)]">{b.note}</div>
                        </div>
                        <div className="font-display font-extrabold text-base text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                          {b.amount} xu
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
};
