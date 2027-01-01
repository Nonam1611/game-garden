import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  Crown,
  Heart,
  Play,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sword,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BATTLE_CHAPTERS,
  BATTLE_STAGES,
  ELEMENT_COUNTERS,
  ELEMENT_META,
  ELEMENT_ORDER,
  getElementMatchup,
  getPlantBattleElement,
  getPlantBattleSkills,
  getPlantBattleStats,
  getPlantLevel,
  getPlantSkillLevels,
  getSkillUpgradeCost,
  MAX_BATTLE_DECK,
  MAX_PLANT_LEVEL,
  MAX_SKILL_LEVEL,
  SKILL_KIND_META,
} from '../game/battle';
import { createBattleSession, type BattleSession } from '../game/battleEngine';
import { PLANTS, RESOURCE_NAMES, SKILL_MATS, SKILL_MAT_KEYS, TIERS } from '../game/data';
import { getBreakthroughLevel, getEvolutionStars, getResourceAmount, getTraitLevels, hasEnoughCost } from '../game/engine';
import type { BattleStageDef, GameState, ResourceKey, ViewKey } from '../game/types';
import { BattleArena } from './BattleArena';
import { ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface BattlePrepViewProps {
  state: GameState;
  onToggleDeck: (plantId: string) => void;
  onUpgradeSkill: (plantId: string, skillIdx: number) => void;
  onClaimBattleRewards: (
    stageIndex: number,
    rewards: Partial<Record<ResourceKey, number>>,
    isFirstClear: boolean
  ) => void;
  onNavigate: (view: ViewKey) => void;
}

export const BattlePrepView: React.FC<BattlePrepViewProps> = ({
  state,
  onToggleDeck,
  onUpgradeSkill,
  onClaimBattleRewards,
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
  const [activeChapter, setActiveChapter] = useState(1);
  const [bossOnly, setBossOnly] = useState(false);
  const [activeSession, setActiveSession] = useState<BattleSession | null>(null);
  const [lastRewards, setLastRewards] = useState<Partial<Record<ResourceKey, number>> | null>(null);
  const [lastFirstClear, setLastFirstClear] = useState(false);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);

  const clearedList = useMemo(
    () => (Array.isArray(state.stats?.battleCleared) ? state.stats.battleCleared : []),
    [state.stats?.battleCleared]
  );
  const clearedSet = useMemo(() => new Set(clearedList), [clearedList]);
  const clearedSetRef = useRef(clearedSet);
  clearedSetRef.current = clearedSet;

  const startStage = useCallback(
    (stage: BattleStageDef) => {
      if (deck.length === 0) {
        setDeckNotice('Hãy chọn ít nhất 1 cây vào đội hình trước khi vào trận.');
        return;
      }
      setDeckNotice(null);
      setLastRewards(null);
      setLastFirstClear(false);
      setActiveSession(createBattleSession(state, stage, deck));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [deck, state]
  );

  const handleBattleFinish = useCallback(
    (victory: boolean, stageIndex: number) => {
      if (!victory) {
        setLastRewards(null);
        setLastFirstClear(false);
        return;
      }
      const stage = BATTLE_STAGES.find((s) => s.index === stageIndex);
      if (!stage) return;
      const isFirst = !clearedSetRef.current.has(stageIndex);
      const rewardMap: Partial<Record<ResourceKey, number>> = {};
      for (const [rk, rawQty] of Object.entries(stage.previewRewards) as Array<[ResourceKey, number]>) {
        if (!rawQty || rawQty <= 0) continue;
        rewardMap[rk] = isFirst ? Math.round(rawQty) : Math.max(1, Math.round(rawQty * 0.35));
      }
      setLastFirstClear(isFirst);
      setLastRewards(rewardMap);
      onClaimBattleRewards(stageIndex, rewardMap, isFirst);
    },
    [onClaimBattleRewards]
  );

  const activeFocusId = PLANTS[focusedId] && state.lv[focusedId] ? focusedId : deck[0] || ownedIds[0] || 'raumuong';
  const focusDef = PLANTS[activeFocusId];
  const focusLv = getPlantLevel(state, activeFocusId);
  const focusSkillLvs = getPlantSkillLevels(state, activeFocusId);
  const focusEl = getPlantBattleElement(activeFocusId);
  const focusStats = getPlantBattleStats(
    activeFocusId,
    focusLv,
    getTraitLevels(state, activeFocusId),
    getBreakthroughLevel(state, activeFocusId),
    getEvolutionStars(state, activeFocusId),
    focusSkillLvs
  );
  const focusSkills = getPlantBattleSkills(activeFocusId, focusSkillLvs);

  const deckElements = useMemo(() => deck.map((id) => getPlantBattleElement(id)), [deck]);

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
        const sa = getPlantBattleStats(
          a,
          getPlantLevel(state, a),
          getTraitLevels(state, a),
          getBreakthroughLevel(state, a),
          getEvolutionStars(state, a),
          getPlantSkillLevels(state, a)
        ).power;
        const sb = getPlantBattleStats(
          b,
          getPlantLevel(state, b),
          getTraitLevels(state, b),
          getBreakthroughLevel(state, b),
          getEvolutionStars(state, b),
          getPlantSkillLevels(state, b)
        ).power;
        return sb - sa;
      })
      .slice(0, 36);
  }, [ownedIds, query, tierFilter, state]);

  const visibleStages = useMemo(() => {
    if (bossOnly) return BATTLE_STAGES.filter((s) => s.isBoss);
    return BATTLE_STAGES.filter((s) => s.chapter === activeChapter);
  }, [activeChapter, bossOnly]);

  const getDeckStageAdvantage = (enemyIds: string[]) => {
    if (deckElements.length === 0) return null;
    let adv = 0;
    let dis = 0;
    for (const de of deckElements) {
      for (const eid of enemyIds) {
        const ee = getPlantBattleElement(eid);
        const m = getElementMatchup(de, ee);
        if (m.status === 'advantage') adv++;
        else if (m.status === 'disadvantage') dis++;
      }
    }
    if (adv > dis) return { label: 'Lợi thế hệ (+30%)', cls: 'text-emerald-700 dark:text-emerald-400' };
    if (dis > adv) return { label: 'Bất lợi hệ (-20%)', cls: 'text-rose-700 dark:text-rose-400' };
    return { label: 'Cân bằng hệ', cls: 'text-[var(--mut)]' };
  };

  if (activeSession) {
    return (
      <BattleArena
        session={activeSession}
        onUpdateSession={setActiveSession}
        onFinish={handleBattleFinish}
        onExit={() => {
          setActiveSession(null);
          setLastRewards(null);
          setLastFirstClear(false);
        }}
        onRetry={() => startStage(activeSession.stage)}
        onNextStage={(nextIdx) => {
          const nextStage = BATTLE_STAGES.find((s) => s.index === nextIdx);
          if (nextStage) startStage(nextStage);
        }}
        lastRewards={lastRewards}
        isFirstClear={lastFirstClear}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border-2 border-emerald-500/45 bg-gradient-to-br from-emerald-500/12 via-[var(--paper)] to-amber-500/12 p-5 shadow-[0_4px_0_var(--line)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/18 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              <Swords className="w-3.5 h-3.5" />
              Đấu trường thẻ bài 3v3 · Đã kích hoạt
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--ink)] flex items-center gap-2">
              <Swords className="w-6 h-6 text-amber-600" />
              Chinh chiến thẻ bài · {BATTLE_STAGES.length} ải
            </h2>
            <p className="text-sm text-[var(--mut)] leading-relaxed">
              Sắp xếp đội hình 3 cây theo <strong>hệ khắc chế 7 nguyên tố</strong>, nâng cấp cả <strong>4 kĩ năng</strong> (Lv.1 → Lv.{MAX_SKILL_LEVEL}) bằng nguyên liệu mới và chinh phục <strong>{BATTLE_CHAPTERS.length} chương / {BATTLE_STAGES.length} ải</strong> theo lượt ngay bây giờ.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {clearedList.length}/{BATTLE_STAGES.length} ải đã vượt
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                <Trophy className="w-3.5 h-3.5" />
                {state.stats?.battleWins || 0} trận thắng
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextUn = BATTLE_STAGES.find((s) => !clearedSet.has(s.index)) || BATTLE_STAGES[0];
                startStage(nextUn);
              }}
              className="btn-tactile px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Vào ải tiếp theo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="btn-tactile px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shadow-[0_3px_0_#5b21b6] cursor-pointer"
            >
              Mua nguyên liệu kĩ năng
            </button>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="btn-tactile px-4 py-2 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
            >
              Vào Sổ cây nâng Level
            </button>
          </div>
        </div>
        {deckNotice && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {deckNotice}
          </div>
        )}
      </section>

      {/* Skill Upgrade Materials Pouch */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold font-display text-[var(--ink)]">
            Kho Nguyên Liệu Nâng Cấp Kĩ Năng
          </h3>
          <span className="text-xs text-[var(--mut)]">
            Rớt khi thu hoạch, điểm danh 30 ngày, Cửa hàng &amp; thưởng {BATTLE_STAGES.length} ải.
          </span>
        </div>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {SKILL_MAT_KEYS.map((mk) => {
            const meta = SKILL_MATS[mk];
            const qty = getResourceAmount(state, mk);
            return (
              <div
                key={mk}
                className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 flex items-center gap-2.5"
                title={meta.desc}
              >
                <ResourceIcon type={mk} className="w-7 h-7 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--ink)] truncate">{meta.name}</div>
                  <div className="text-sm font-extrabold tabular-nums" style={{ color: meta.color }}>
                    {qty}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7-Element Counter Wheel */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 sm:p-5 shadow-[0_3px_0_var(--line)] space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
            Hệ Khắc Chế 7 Nguyên Tố
          </h3>
          <span className="text-xs text-[var(--mut)]">
            Vòng 5 hệ: <strong>Mộc → Thủy → Hỏa → Phong → Độc → Mộc</strong> · Khắc chế <strong>+30%</strong> / Bị khắc <strong>-20%</strong>
          </span>
        </div>

        <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {ELEMENT_ORDER.map((el) => {
            const meta = ELEMENT_META[el];
            const cnt = ELEMENT_COUNTERS[el];
            return (
              <div
                key={el}
                className="rounded-xl border border-[var(--line)] bg-[var(--paper-alt)]/75 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2 py-0.5 rounded-md text-xs font-extrabold"
                    style={{ color: meta.color, backgroundColor: meta.bg }}
                  >
                    Hệ {el}
                  </span>
                </div>
                <div className="text-[11px] space-y-0.5 text-[var(--ink)]">
                  <div>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">Khắc:</span>{' '}
                    {cnt.strongAgainst.length > 0 ? cnt.strongAgainst.join(', ') : 'Không'}
                  </div>
                  <div>
                    <span className="text-rose-700 dark:text-rose-400 font-bold">Bị khắc:</span>{' '}
                    {cnt.weakAgainst.length > 0 ? cnt.weakAgainst.join(', ') : 'Miễn nhiễm hệ thường'}
                  </div>
                </div>
                <p className="text-[10px] text-[var(--mut)] leading-snug">{cnt.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Card Deck Builder */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
            Đội hình xuất trận ({deck.length}/{MAX_BATTLE_DECK} thẻ)
          </h3>
          <span className="text-xs text-[var(--mut)]">Nhấn vào từng thẻ để xem &amp; nâng cấp 4 kĩ năng.</span>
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
                  <div className="text-xs text-[var(--mut)]">Chọn cây ở danh sách bên dưới</div>
                </div>
              );
            }
            const def = PLANTS[pid];
            const tier = TIERS[def.tier];
            const lv = getPlantLevel(state, pid);
            const skLvs = getPlantSkillLevels(state, pid);
            const el = getPlantBattleElement(pid);
            const stats = getPlantBattleStats(
              pid,
              lv,
              getTraitLevels(state, pid),
              getBreakthroughLevel(state, pid),
              getEvolutionStars(state, pid),
              skLvs
            );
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
                  <span className="text-[11px] font-semibold text-[var(--mut)] tabular-nums">
                    Kĩ năng: {skLvs.join('/')}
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

      {/* Focused Card 4-Skill Inspector + Upgrade Buttons */}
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
              Nâng cấp 4 kĩ năng (tối đa Lv.{MAX_SKILL_LEVEL})
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {focusSkills.map((sk, sIdx) => {
              const km = SKILL_KIND_META[sk.kind];
              const curLv = focusSkillLvs[sIdx];
              const cost = getSkillUpgradeCost(sk.kind, curLv);
              const affordable = cost ? hasEnoughCost(state, cost) : false;

              return (
                <div
                  key={sk.kind}
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper-alt)]/75 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                        style={{ color: km.color, backgroundColor: km.bg }}
                      >
                        {km.label} · Lv.{curLv}
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--mut)] tabular-nums">
                        {sk.kind === 'passive' ? 'Tự động' : `${sk.energyCost} NL · ${sk.cooldown}L`}
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm text-[var(--ink)] leading-snug">
                      {sk.name}
                    </div>
                    <p className="text-xs text-[var(--mut)] leading-relaxed">{sk.desc}</p>
                    {sk.powerPct && (
                      <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                        Uy lực: {sk.powerPct}% ATK
                      </div>
                    )}
                  </div>

                  {cost ? (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--line)]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold text-[var(--ink)] tabular-nums">
                        {Object.entries(cost).map(([rk, qty]) => {
                          const have = getResourceAmount(state, rk as ResourceKey);
                          const ok = have >= (qty || 0);
                          return (
                            <span
                              key={rk}
                              className={`inline-flex items-center gap-0.5 ${ok ? '' : 'text-rose-600'}`}
                              title={`${RESOURCE_NAMES[rk as ResourceKey]}: đang có ${have}`}
                            >
                              <ResourceIcon type={rk as ResourceKey} className="w-3.5 h-3.5" />
                              {qty}
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onUpgradeSkill(activeFocusId, sIdx)}
                        className="btn-tactile w-full py-1.5 rounded-lg bg-[var(--green)] text-white text-[11px] font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        Nâng lên Lv.{curLv + 1}
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-[var(--line)] text-center text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      Đã đạt tối đa Lv.{MAX_SKILL_LEVEL}!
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
            const el = getPlantBattleElement(id);
            return (
              <div
                key={id}
                onClick={() => setFocusedId(id)}
                className={`rounded-xl bg-[var(--paper)] border p-2.5 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                  inDeck ? 'border-emerald-600 bg-emerald-500/5' : activeFocusId === id ? 'border-amber-500' : 'border-[var(--line)]'
                }`}
              >
                <div className="h-16 rounded-lg bg-[var(--paper-alt)] flex items-center justify-center p-0.5 relative">
                  <PlantArt id={id} className="w-full h-full" />
                  <span
                    className="absolute top-0.5 right-0.5 text-[9px] font-bold px-1 rounded"
                    style={{ color: ELEMENT_META[el].color, backgroundColor: ELEMENT_META[el].bg }}
                  >
                    {el}
                  </span>
                </div>
                <div className="text-xs font-bold text-[var(--ink)] truncate">{def.n}</div>
                <div className="flex items-center justify-between text-[10px] tabular-nums">
                  <span className="font-semibold" style={{ color: tier.color }}>Lv.{lv}</span>
                  <span className="text-[var(--mut)]">{tier.name}</span>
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

      {/* 100 Stages Across 10 Chapters (No Level Requirements!) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold font-display text-[var(--ink)]">
              Bản đồ {BATTLE_CHAPTERS.length} Chương · {BATTLE_STAGES.length} Ải Thử Thách
            </h3>
            <p className="text-xs text-[var(--mut)]">
              Tự do thử sức mọi đội hình — không giới hạn hay đề xuất cấp độ yêu cầu. Dùng hệ khắc chế để chiếm ưu thế!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBossOnly((b) => !b)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5 ${
              bossOnly
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--line)] hover:border-amber-500'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            {bossOnly
              ? `Đang xem ${BATTLE_CHAPTERS.length} Ải Trùm`
              : `Lọc ${BATTLE_CHAPTERS.length} Ải Trùm`}
          </button>
        </div>

        {/* Chapter Tabs */}
        {!bossOnly && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {BATTLE_CHAPTERS.map((ch) => {
              const active = activeChapter === ch.index;
              const chCleared = BATTLE_STAGES.filter((s) => s.chapter === ch.index && clearedSet.has(s.index)).length;
              return (
                <button
                  key={ch.index}
                  type="button"
                  onClick={() => setActiveChapter(ch.index)}
                  className={`px-3 py-2 rounded-xl text-left border shrink-0 cursor-pointer transition-all ${
                    active
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--wood)]'
                  }`}
                  style={active ? { background: `linear-gradient(135deg, ${ch.colorFrom}, ${ch.colorTo})` } : undefined}
                >
                  <div className="text-xs font-extrabold whitespace-nowrap tabular-nums">
                    Ch.{ch.index} · {chCleared}/10
                  </div>
                  <div className={`text-[10px] whitespace-nowrap ${active ? 'opacity-90' : 'text-[var(--mut)]'}`}>
                    {ch.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {!bossOnly && (
          <div className="text-xs font-bold text-[var(--ink)] px-1">
            {BATTLE_CHAPTERS[activeChapter - 1].name}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          {visibleStages.map((stage) => {
            const matchup = getDeckStageAdvantage(stage.enemies);
            const cleared = clearedSet.has(stage.index);
            return (
              <div
                key={stage.id}
                className={`rounded-2xl border bg-[var(--paper)] overflow-hidden shadow-[0_3px_0_var(--line)] flex flex-col ${
                  stage.isBoss ? 'border-amber-500/70' : cleared ? 'border-emerald-500/55' : 'border-[var(--line)]'
                }`}
              >
                <div
                  className="px-4 py-2.5 text-white flex items-center justify-between gap-2"
                  style={{ background: `linear-gradient(135deg, ${stage.colorFrom}, ${stage.colorTo})` }}
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-sm sm:text-base flex items-center gap-1.5 truncate">
                      {stage.isBoss && <Crown className="w-4 h-4 text-amber-200 shrink-0" />}
                      {cleared && <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />}
                      {stage.name}
                    </div>
                    <div className="text-[11px] opacity-90">{stage.biome} · Giới hạn {stage.turnsLimit} lượt</div>
                  </div>
                  <span className="text-[10px] font-bold bg-black/25 rounded-lg px-2 py-1 whitespace-nowrap">
                    {cleared ? 'Đã vượt' : stage.isBoss ? 'Ải Trùm' : `Ải #${stage.index}`}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--mut)] leading-relaxed">{stage.ruleText}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {stage.enemies.map((eid, eIdx) => {
                        const ed = PLANTS[eid];
                        if (!ed) return null;
                        const ee = getPlantBattleElement(eid);
                        return (
                          <div
                            key={`${eid}-${eIdx}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-[11px] font-semibold text-[var(--ink)]"
                          >
                            <span>{ed.e}</span>
                            <span>{ed.n}</span>
                            <span
                              className="px-1 rounded text-[9px] font-bold"
                              style={{ color: ELEMENT_META[ee].color, backgroundColor: ELEMENT_META[ee].bg }}
                            >
                              {ee}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-[var(--ink)] tabular-nums">
                        {Object.entries(stage.previewRewards).map(([rk, qty]) => (
                          <span key={rk} className="inline-flex items-center gap-0.5" title={RESOURCE_NAMES[rk as ResourceKey]}>
                            <ResourceIcon type={rk as ResourceKey} className="w-3.5 h-3.5" />
                            {qty}
                          </span>
                        ))}
                      </div>
                      {matchup && (
                        <div className={`text-[10px] font-bold whitespace-nowrap ${matchup.cls}`}>
                          {matchup.label}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => startStage(stage)}
                      className={`btn-tactile px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                        cleared
                          ? 'bg-[var(--paper-alt)] text-[var(--ink)] border border-[var(--line)] hover:border-emerald-600'
                          : 'bg-[var(--green)] text-white shadow-[0_3px_0_var(--green-dark)]'
                      }`}
                    >
                      {cleared ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      {cleared ? 'Đấu lại' : 'Vào trận'}
                    </button>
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
