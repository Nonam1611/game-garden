import React, { useMemo, useState } from 'react';
import { Clock, Heart, Search, Shield, Sparkles, Sword, Swords, Zap } from 'lucide-react';
import {
  BATTLE_STAGES,
  ELEMENT_META,
  getPlantBattleElement,
  getPlantBattleSkills,
  getPlantBattleStats,
  getPlantLevel,
  MAX_BATTLE_DECK,
  MAX_PLANT_LEVEL,
  SKILL_KIND_META,
} from '../game/battle';
import { PLANTS, RESOURCE_NAMES, TIERS } from '../game/data';
import { getBreakthroughLevel, getEvolutionStars, getTraitLevels } from '../game/engine';
import type { GameState, ResourceKey, ViewKey } from '../game/types';
import { ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface BattlePrepViewProps {
  state: GameState;
  onToggleDeck: (plantId: string) => void;
  onNavigate: (view: ViewKey) => void;
}

export const BattlePrepView: React.FC<BattlePrepViewProps> = ({
  state,
  onToggleDeck,
  onNavigate,
}) => {
  const ownedIds = useMemo(() => Object.keys(state.lv), [state.lv]);
  const deck = useMemo(
    () => (state.battleDeck || []).filter((id) => Boolean(PLANTS[id]) && Boolean(state.lv[id])).slice(0, MAX_BATTLE_DECK),
    [state.battleDeck, state.lv]
  );

  const [focusedId, setFocusedId] = useState<string>(() => deck[0] || ownedIds[0] || 'raumuong');
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState(-1);

  const activeFocusId = PLANTS[focusedId] && state.lv[focusedId] ? focusedId : deck[0] || ownedIds[0] || 'raumuong';
  const focusDef = PLANTS[activeFocusId];
  const focusLv = getPlantLevel(state, activeFocusId);
  const focusEl = getPlantBattleElement(activeFocusId);
  const focusStats = getPlantBattleStats(
    activeFocusId,
    focusLv,
    getTraitLevels(state, activeFocusId),
    getBreakthroughLevel(state, activeFocusId),
    getEvolutionStars(state, activeFocusId)
  );
  const focusSkills = getPlantBattleSkills(activeFocusId);

  const deckPower = useMemo(() => {
    return deck.reduce((sum, id) => {
      const s = getPlantBattleStats(
        id,
        getPlantLevel(state, id),
        getTraitLevels(state, id),
        getBreakthroughLevel(state, id),
        getEvolutionStars(state, id)
      );
      return sum + s.power;
    }, 0);
  }, [deck, state]);

  const filteredOwned = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ownedIds
      .filter((id) => {
        const def = PLANTS[id];
        if (!def) return false;
        if (tierFilter !== -1 && def.tier !== tierFilter) return false;
        if (q && !def.n.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const sa = getPlantBattleStats(a, getPlantLevel(state, a), getTraitLevels(state, a), getBreakthroughLevel(state, a), getEvolutionStars(state, a)).power;
        const sb = getPlantBattleStats(b, getPlantLevel(state, b), getTraitLevels(state, b), getBreakthroughLevel(state, b), getEvolutionStars(state, b)).power;
        return sb - sa;
      })
      .slice(0, 36);
  }, [ownedIds, query, tierFilter, state]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border-2 border-amber-500/45 bg-gradient-to-br from-amber-500/12 via-[var(--paper)] to-sky-500/10 p-5 shadow-[0_4px_0_var(--line)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/18 text-amber-800 dark:text-amber-300 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              Đang chuẩn bị · Ra mắt giai đoạn sau
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--ink)] flex items-center gap-2">
              <Swords className="w-6 h-6 text-amber-600" />
              Chinh chiến thẻ bài theo lượt
            </h2>
            <p className="text-sm text-[var(--mut)] leading-relaxed">
              Sắp xếp sẵn đội hình 3 cây, xem trước bộ 4 kĩ năng (<strong>Đặc biệt</strong>, <strong>Chủ động</strong>, <strong>Bị động</strong>, <strong>Phụ</strong>) của cả 300 loài cây và chuẩn bị nâng Level tới cấp {MAX_PLANT_LEVEL} trước khi đấu trường mở cửa.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="rounded-xl bg-[var(--paper)] border border-[var(--line)] px-4 py-2 text-right tabular-nums">
              <div className="text-[11px] font-semibold text-[var(--mut)]">Lực chiến đội hình</div>
              <div className="text-2xl font-extrabold font-display text-[var(--ink)]">{deckPower.toLocaleString('vi-VN')}</div>
            </div>
            <button
              onClick={() => onNavigate('book')}
              className="btn-tactile px-4 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
            >
              Vào Sổ cây nâng Level
            </button>
          </div>
        </div>
      </section>

      {/* 3-Card Deck Builder */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
            Đội hình chuẩn bị ({deck.length}/{MAX_BATTLE_DECK} thẻ)
          </h3>
          <span className="text-xs text-[var(--mut)]">Chọn tối đa 3 cây đã sở hữu để ghép thẻ bài chiến đấu.</span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          {[0, 1, 2].map((slotIdx) => {
            const pid = deck[slotIdx];
            if (!pid) {
              return (
                <div
                  key={slotIdx}
                  className="rounded-2xl border-2 border-dashed border-[var(--line)] bg-[var(--paper-alt)]/50 p-6 flex flex-col items-center justify-center text-center min-h-[190px] gap-1"
                >
                  <Sparkles className="w-6 h-6 text-[var(--mut)] opacity-60" />
                  <div className="text-sm font-bold text-[var(--mut)]">Ô thẻ bài #{slotIdx + 1}</div>
                  <div className="text-xs text-[var(--mut)]">Nhấn chọn cây ở danh sách bên dưới</div>
                </div>
              );
            }
            const def = PLANTS[pid];
            const tier = TIERS[def.tier];
            const lv = getPlantLevel(state, pid);
            const el = getPlantBattleElement(pid);
            const stats = getPlantBattleStats(pid, lv, getTraitLevels(state, pid), getBreakthroughLevel(state, pid), getEvolutionStars(state, pid));
            const isFocus = activeFocusId === pid;

            return (
              <div
                key={pid}
                onClick={() => setFocusedId(pid)}
                style={{ borderColor: isFocus ? tier.color : undefined }}
                className={`rounded-2xl bg-[var(--paper)] border-2 p-3.5 flex flex-col gap-2.5 cursor-pointer transition-all shadow-[0_3px_0_var(--line)] ${
                  isFocus ? 'ring-2 ring-amber-400/50' : 'border-[var(--line)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold" style={{ color: tier.color }}>
                      {tier.name} · Lv.{lv}
                    </div>
                    <div className="font-display font-extrabold text-base text-[var(--ink)]">{def.n}</div>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                    style={{ color: ELEMENT_META[el].color, backgroundColor: ELEMENT_META[el].bg }}
                  >
                    {el}
                  </span>
                </div>

                <div className="h-28 rounded-xl bg-[var(--paper-alt)] flex items-center justify-center p-1">
                  <PlantArt id={pid} className="w-full h-full" />
                </div>

                <div className="grid grid-cols-4 gap-1 text-[11px] text-center tabular-nums">
                  <div className="rounded-lg bg-[var(--paper-alt)] py-1">
                    <div className="text-[var(--mut)]">HP</div>
                    <div className="font-bold text-[var(--ink)]">{stats.hp}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--paper-alt)] py-1">
                    <div className="text-[var(--mut)]">ATK</div>
                    <div className="font-bold text-[var(--ink)]">{stats.atk}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--paper-alt)] py-1">
                    <div className="text-[var(--mut)]">DEF</div>
                    <div className="font-bold text-[var(--ink)]">{stats.def}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--paper-alt)] py-1">
                    <div className="text-[var(--mut)]">SPD</div>
                    <div className="font-bold text-[var(--ink)]">{stats.spd}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    Lực chiến: {stats.power.toLocaleString('vi-VN')}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDeck(pid);
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Gỡ thẻ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Focused Card 4-Skill Inspector */}
      {focusDef && (
        <section className="rounded-2xl bg-[var(--paper)] border-2 border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl bg-[var(--paper-alt)] p-1 shrink-0 border border-[var(--line)]">
                <PlantArt id={activeFocusId} className="w-full h-full" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-extrabold font-display text-[var(--ink)]">{focusDef.n}</h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{ color: ELEMENT_META[focusEl].color, backgroundColor: ELEMENT_META[focusEl].bg }}>
                    Hệ {focusEl}
                  </span>
                  <span className="text-xs font-bold text-[var(--mut)] tabular-nums">Lv.{focusLv}/{MAX_PLANT_LEVEL}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--mut)] mt-1 tabular-nums">
                  <span className="inline-flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500" /> {focusStats.hp}</span>
                  <span className="inline-flex items-center gap-1"><Sword className="w-3.5 h-3.5 text-amber-600" /> {focusStats.atk}</span>
                  <span className="inline-flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-sky-600" /> {focusStats.def}</span>
                  <span className="inline-flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-emerald-600" /> {focusStats.spd}</span>
                </div>
              </div>
            </div>
            <div className="text-xs font-bold text-[var(--ink)] tabular-nums bg-[var(--paper-alt)] px-3 py-1.5 rounded-xl border border-[var(--line)]">
              Bộ 4 thẻ kĩ năng
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {focusSkills.map((sk) => {
              const km = SKILL_KIND_META[sk.kind];
              return (
                <div
                  key={sk.kind}
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper-alt)]/75 p-3.5 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                        style={{ color: km.color, backgroundColor: km.bg }}
                      >
                        {km.label}
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--mut)] tabular-nums">
                        {sk.kind === 'passive' ? 'Tự động' : `${sk.energyCost} NL · Hồi ${sk.cooldown} lượt`}
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm text-[var(--ink)] leading-snug">
                      {sk.name}
                    </div>
                    <p className="text-xs text-[var(--mut)] leading-relaxed">{sk.desc}</p>
                  </div>
                  {sk.powerPct && (
                    <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      Uy lực: {sk.powerPct}% ATK
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Owned Plant Roster */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
            Chọn cây vào đội hình ({ownedIds.length} loài đã sở hữu)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--mut)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm cây..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs text-[var(--ink)]"
              />
            </div>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)]"
            >
              <option value={-1}>Mọi bậc</option>
              {TIERS.map((t) => (
                <option key={t.index} value={t.index}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filteredOwned.map((id) => {
            const def = PLANTS[id];
            const tier = TIERS[def.tier];
            const inDeck = deck.includes(id);
            const lv = getPlantLevel(state, id);
            const stats = getPlantBattleStats(id, lv, getTraitLevels(state, id), getBreakthroughLevel(state, id), getEvolutionStars(state, id));
            return (
              <div
                key={id}
                onClick={() => setFocusedId(id)}
                className={`rounded-xl bg-[var(--paper)] border p-2.5 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                  inDeck ? 'border-emerald-600 bg-emerald-500/5' : activeFocusId === id ? 'border-amber-500' : 'border-[var(--line)]'
                }`}
              >
                <div className="h-16 rounded-lg bg-[var(--paper-alt)] flex items-center justify-center p-0.5">
                  <PlantArt id={id} className="w-full h-full" />
                </div>
                <div className="text-xs font-bold text-[var(--ink)] truncate">{def.n}</div>
                <div className="flex items-center justify-between text-[10px] tabular-nums">
                  <span className="font-semibold" style={{ color: tier.color }}>Lv.{lv}</span>
                  <span className="text-[var(--mut)]">{stats.power.toLocaleString('vi-VN')}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleDeck(id);
                  }}
                  className={`w-full py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    inDeck
                      ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border border-emerald-600/35'
                      : 'bg-[var(--paper-alt)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--green)]'
                  }`}
                >
                  {inDeck ? 'Đang chọn' : deck.length >= MAX_BATTLE_DECK ? 'Đầy đội' : 'Đưa vào đội'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upcoming Turn-Based Card Challenges Roadmap */}
      <section className="space-y-3">
        <div>
          <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
            Lộ trình 8 Ải Thử Thách (Giai đoạn sau)
          </h3>
          <p className="text-xs text-[var(--mut)]">
            Mỗi ải gồm 3 đối thủ theo lượt thẻ bài, giới hạn số lượt và phần thưởng dự kiến khi chế độ Chinh chiến chính thức mở.
          </p>
        </div>

        <div className="grid gap-3.5 md:grid-cols-2">
          {BATTLE_STAGES.map((stage) => {
            const enoughPower = deckPower >= stage.recommendedPower;
            return (
              <div
                key={stage.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] overflow-hidden shadow-[0_3px_0_var(--line)] flex flex-col"
              >
                <div
                  className="px-4 py-3 text-white flex items-center justify-between gap-2"
                  style={{ background: `linear-gradient(135deg, ${stage.colorFrom}, ${stage.colorTo})` }}
                >
                  <div>
                    <div className="font-display font-extrabold text-base">{stage.name}</div>
                    <div className="text-xs opacity-90">{stage.biome} · Giới hạn {stage.turnsLimit} lượt</div>
                  </div>
                  <div className="text-right tabular-nums bg-black/25 rounded-lg px-2.5 py-1">
                    <div className="text-[10px] opacity-85">Đề xuất</div>
                    <div className="text-xs font-extrabold">{stage.recommendedPower.toLocaleString('vi-VN')}</div>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[var(--mut)] leading-relaxed">{stage.ruleText}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {stage.enemies.map((eid) => {
                        const ed = PLANTS[eid];
                        if (!ed) return null;
                        return (
                          <div key={eid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)]">
                            <span>{ed.e}</span>
                            <span>{ed.n}</span>
                            <span className="text-[10px] text-[var(--mut)] tabular-nums">Lv.{stage.enemyLevel}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--ink)] tabular-nums">
                      {Object.entries(stage.previewRewards).map(([rk, qty]) => (
                        <span key={rk} className="inline-flex items-center gap-1">
                          <ResourceIcon type={rk as ResourceKey} className="w-3.5 h-3.5" />
                          {qty} {RESOURCE_NAMES[rk as ResourceKey]}
                        </span>
                      ))}
                    </div>
                    <span className={`text-[11px] font-bold ${enoughPower ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {enoughPower ? 'Đủ lực chiến · Sắp mở' : 'Cần nâng Level'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
