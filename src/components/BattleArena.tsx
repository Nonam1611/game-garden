import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  FastForward,
  Flame,
  Heart,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { ELEMENT_META, SKILL_KIND_META } from '../game/battle';
import {
  canUseSkill,
  executeBattleAction,
  pickAutoAction,
  type BattleActionKind,
  type BattleSession,
  type BattleUnit,
} from '../game/battleEngine';
import { RESOURCE_NAMES } from '../game/data';
import type { ResourceKey } from '../game/types';
import { ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';

interface BattleArenaProps {
  session: BattleSession;
  onUpdateSession: (next: BattleSession) => void;
  onFinish: (victory: boolean, stageIndex: number) => void;
  onExit: () => void;
  onNextStage?: (nextStageIndex: number) => void;
  onRetry: () => void;
  lastRewards?: Partial<Record<ResourceKey, number>> | null;
  isFirstClear?: boolean;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  session,
  onUpdateSession,
  onFinish,
  onExit,
  onNextStage,
  onRetry,
  lastRewards,
  isFirstClear,
}) => {
  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string>('');
  const [autoMode, setAutoMode] = useState(false);
  const [fastMode, setFastMode] = useState(false);
  const finishedRef = useRef(false);

  const activeUnit = session.units.find((u) => u.uid === session.activeUid) || null;
  const players = session.units.filter((u) => u.team === 'player');
  const enemies = session.units.filter((u) => u.team === 'enemy');
  const livingEnemies = enemies.filter((u) => u.alive);

  const targetUid =
    livingEnemies.find((e) => e.uid === selectedEnemyUid)?.uid || livingEnemies[0]?.uid || '';

  // Notify parent once when battle ends
  useEffect(() => {
    if (session.status !== 'ongoing' && !finishedRef.current) {
      finishedRef.current = true;
      onFinish(session.status === 'victory', session.stage.index);
    }
    if (session.status === 'ongoing') {
      finishedRef.current = false;
    }
  }, [session.status, session.stage.index, onFinish]);

  // Enemy AI turn & optional player Auto-Battle loop
  useEffect(() => {
    if (session.status !== 'ongoing' || !activeUnit) return;
    const isEnemyTurn = activeUnit.team === 'enemy';
    if (!isEnemyTurn && !autoMode) return;

    const timer = window.setTimeout(() => {
      const choice = pickAutoAction(session, activeUnit);
      const next = executeBattleAction(session, choice.kind, choice.targetUid);
      onUpdateSession(next);
    }, fastMode ? 220 : 520);

    return () => window.clearTimeout(timer);
  }, [session, activeUnit, autoMode, fastMode, onUpdateSession]);

  const handleAction = (kind: BattleActionKind) => {
    if (!activeUnit || activeUnit.team !== 'player' || session.status !== 'ongoing') return;
    if (!canUseSkill(session, activeUnit, kind)) return;
    const next = executeBattleAction(session, kind, targetUid);
    onUpdateSession(next);
  };

  const renderUnitCard = (u: BattleUnit) => {
    const isActive = u.uid === session.activeUid && session.status === 'ongoing';
    const isTargeted = u.team === 'enemy' && u.uid === targetUid && u.alive;
    const isHit = u.uid === session.lastHitUid;
    const isCounterHit = u.uid === session.counterHitUid;
    const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
    const elMeta = ELEMENT_META[u.element];

    return (
      <button
        key={u.uid}
        type="button"
        disabled={u.team !== 'enemy' || !u.alive}
        onClick={() => {
          if (u.team === 'enemy' && u.alive) setSelectedEnemyUid(u.uid);
        }}
        className={`relative rounded-2xl border-2 p-2.5 text-left transition-all flex flex-col gap-1.5 ${
          !u.alive
            ? 'opacity-40 grayscale bg-[var(--paper-alt)] border-[var(--line)]'
            : isCounterHit
              ? 'bg-[var(--paper)] border-rose-600 ring-2 ring-rose-500/60 shadow-lg'
              : isActive
                ? 'bg-[var(--paper)] border-amber-500 ring-2 ring-amber-400/60 shadow-lg scale-[1.02]'
                : isTargeted
                  ? 'bg-[var(--paper)] border-rose-500 ring-2 ring-rose-400/40'
                  : 'bg-[var(--paper)] border-[var(--line)]'
        } ${u.team === 'enemy' && u.alive ? 'cursor-pointer hover:border-rose-400' : 'cursor-default'}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className="px-1.5 py-0.5 rounded text-[9px] font-bold"
            style={{ color: elMeta.color, backgroundColor: elMeta.bg }}
          >
            {u.element}
          </span>
          <span className="text-[10px] font-bold text-[var(--mut)] tabular-nums inline-flex items-center gap-0.5">
            {u.isBoss && <Crown className="w-3 h-3 text-amber-500" />}
            Lv.{u.level}
          </span>
        </div>

        <div className="h-20 sm:h-24 rounded-xl bg-[var(--paper-alt)]/80 flex items-center justify-center p-1 relative overflow-hidden">
          <PlantArt id={u.plantId} sway={u.alive} className="w-full h-full" />
          {isHit && session.lastEffectText && (
            <span className="absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-extrabold tabular-nums whitespace-nowrap">
              {session.lastEffectText}
            </span>
          )}
          {isCounterHit && session.counterEffectText && (
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold tabular-nums shadow-sm whitespace-nowrap">
              {session.counterEffectText}
            </span>
          )}
        </div>

        <div className="text-xs font-extrabold text-[var(--ink)] truncate">{u.name}</div>

        {/* HP + Shield Bar */}
        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
            <span className="inline-flex items-center gap-0.5 text-rose-600">
              <Heart className="w-2.5 h-2.5" />
              {u.hp}/{u.maxHp}
            </span>
            {u.shield > 0 && (
              <span className="inline-flex items-center gap-0.5 text-sky-600">
                <Shield className="w-2.5 h-2.5" />
                +{u.shield}
              </span>
            )}
          </div>
          <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className={`h-full transition-all ${
                u.team === 'player' ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        {/* Active Status Chips */}
        <div className="flex flex-wrap gap-1 min-h-[16px]">
          {u.statuses.atkBuffTurns > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
              +ATK {u.statuses.atkBuffTurns}
            </span>
          )}
          {u.statuses.defBreakTurns > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-sky-500/20 text-sky-800 dark:text-sky-300">
              -DEF {u.statuses.defBreakTurns}
            </span>
          )}
          {u.statuses.atkDownTurns > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-slate-500/20 text-slate-700 dark:text-slate-300">
              -ATK {u.statuses.atkDownTurns}
            </span>
          )}
          {u.statuses.burnTurns > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300 inline-flex items-center gap-0.5">
              <Flame className="w-2.5 h-2.5" /> {u.statuses.burnTurns}
            </span>
          )}
          {u.statuses.poisonStacks > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-purple-500/20 text-purple-800 dark:text-purple-300">
              Độc x{u.statuses.poisonStacks}
            </span>
          )}
          {u.statuses.stunTurns > 0 && (
            <span className="text-[9px] font-bold px-1 rounded bg-indigo-500/20 text-indigo-800 dark:text-indigo-300">
              Trói
            </span>
          )}
        </div>
      </button>
    );
  };

  const canAct = Boolean(activeUnit && activeUnit.team === 'player' && session.status === 'ongoing' && !autoMode);

  return (
    <div className="space-y-4">
      {/* Top Arena Header */}
      <div
        className="rounded-2xl p-4 text-white shadow-md flex flex-wrap items-center justify-between gap-3"
        style={{ background: `linear-gradient(135deg, ${session.stage.colorFrom}, ${session.stage.colorTo})` }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="p-2 rounded-xl bg-black/25 hover:bg-black/35 cursor-pointer shrink-0"
            aria-label="Thoát trận"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="font-display font-extrabold text-base sm:text-lg truncate flex items-center gap-1.5">
              {session.stage.isBoss && <Crown className="w-4 h-4 text-amber-200 shrink-0" />}
              {session.stage.name}
            </div>
            <div className="text-xs opacity-90 tabular-nums">
              Lượt {Math.min(session.turn, session.maxTurns)}/{session.maxTurns} ·{' '}
              {activeUnit ? `Đến lượt: ${activeUnit.name}` : 'Kết thúc trận'} · Địch có thể phản đòn
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoMode((a) => !a)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1 ${
              autoMode ? 'bg-amber-400 text-stone-900' : 'bg-black/25 text-white hover:bg-black/35'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            {autoMode ? 'Auto: BẬT' : 'Auto: TẮT'}
          </button>
          <button
            type="button"
            onClick={() => setFastMode((f) => !f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1 ${
              fastMode ? 'bg-white text-stone-900' : 'bg-black/25 text-white hover:bg-black/35'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            {fastMode ? '2x' : '1x'}
          </button>
        </div>
      </div>

      {/* Battlefield: 3 Enemies vs 3 Players */}
      <div className="rounded-2xl border-2 border-[var(--line)] bg-[var(--paper-alt)]/50 p-3.5 sm:p-4 space-y-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-rose-700 dark:text-rose-400 flex items-center justify-between">
            <span>Đội hình đối thủ (chạm để chọn mục tiêu)</span>
            <span>{livingEnemies.length}/3 còn sống</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            {enemies.map(renderUnitCard)}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[var(--mut)]">
          <span className="h-px flex-1 bg-[var(--line)]" />
          <Swords className="w-4 h-4 text-amber-600" />
          <span>VS</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
            <span>Đội hình của bạn</span>
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 tabular-nums">
              <Zap className="w-3.5 h-3.5" />
              Năng lượng: {session.energy}/{session.maxEnergy} NL
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            {players.map(renderUnitCard)}
          </div>
        </div>
      </div>

      {/* Action Card Hand (Player Turn) */}
      <section className="rounded-2xl bg-[var(--paper)] border-2 border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold font-display text-[var(--ink)]">
            {activeUnit?.team === 'player'
              ? `Chọn thẻ kĩ năng cho ${activeUnit.name}`
              : 'Đang chờ đối thủ hành động...'}
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: session.maxEnergy }).map((_, i) => (
              <span
                key={i}
                className={`w-4 h-4 rounded-full border ${
                  i < session.energy
                    ? 'bg-amber-400 border-amber-600'
                    : 'bg-[var(--paper-alt)] border-[var(--line)]'
                }`}
              />
            ))}
          </div>
        </div>

        {activeUnit && activeUnit.team === 'player' && (
          <div className="grid gap-2.5 grid-cols-2 lg:grid-cols-4">
            {/* Basic Attack */}
            <button
              type="button"
              disabled={!canAct}
              onClick={() => handleAction('basic')}
              className="btn-tactile rounded-xl border-2 border-[var(--line)] bg-[var(--paper-alt)] p-3 text-left flex flex-col justify-between gap-1.5 hover:border-[var(--green)] disabled:opacity-45 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  Cơ bản
                </span>
                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">+1 NL</span>
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-[var(--ink)]">Đánh thường</div>
              <p className="text-[10px] text-[var(--mut)]">100% ATK · Tích 1 Năng lượng thẻ bài.</p>
            </button>

            {/* Active, Support, Special */}
            {(['active', 'support', 'special'] as const).map((kind) => {
              const sIdx = kind === 'special' ? 0 : kind === 'active' ? 1 : 3;
              const sk = activeUnit.skills[sIdx];
              const km = SKILL_KIND_META[kind];
              const cd = activeUnit.cooldowns[sIdx];
              const usable = canAct && canUseSkill(session, activeUnit, kind);
              return (
                <button
                  key={kind}
                  type="button"
                  disabled={!usable}
                  onClick={() => handleAction(kind)}
                  className={`btn-tactile rounded-xl border-2 p-3 text-left flex flex-col justify-between gap-1.5 cursor-pointer disabled:opacity-45 ${
                    kind === 'special'
                      ? 'border-amber-500/60 bg-amber-500/10'
                      : 'border-[var(--line)] bg-[var(--paper-alt)]'
                  } hover:border-[var(--green)]`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                      style={{ color: km.color, backgroundColor: km.bg }}
                    >
                      {km.label} · Lv.{activeUnit.skillLevels[sIdx]}
                    </span>
                    <span className="text-[10px] font-bold text-[var(--mut)] tabular-nums">
                      {cd > 0 ? `Hồi ${cd}L` : `${sk.energyCost} NL`}
                    </span>
                  </div>
                  <div className="font-display font-bold text-xs sm:text-sm text-[var(--ink)] truncate">
                    {sk.name}
                  </div>
                  <p className="text-[10px] text-[var(--mut)] line-clamp-2">{sk.desc}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Battle Log */}
      <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-3.5 space-y-1.5">
        <div className="text-xs font-extrabold text-[var(--ink)]">Diễn biến trận đấu</div>
        <div className="max-h-36 overflow-y-auto space-y-1 pr-1 text-xs">
          {session.logs.map((l) => (
            <div
              key={l.id}
              className={`px-2 py-1 rounded-lg ${
                l.tone === 'adv' || l.tone === 'win'
                  ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 font-semibold'
                  : l.tone === 'dis' || l.tone === 'lose' || l.tone === 'enemy'
                    ? 'bg-rose-500/10 text-rose-800 dark:text-rose-300'
                    : l.tone === 'heal'
                      ? 'bg-sky-500/12 text-sky-800 dark:text-sky-300'
                      : 'bg-[var(--paper-alt)] text-[var(--mut)]'
              }`}
            >
              <span className="opacity-70 tabular-nums mr-1.5">[L{l.turn}]</span>
              {l.text}
            </div>
          ))}
        </div>
      </section>

      {/* Victory / Defeat Result Overlay */}
      {session.status !== 'ongoing' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="pop-bounce w-full max-w-md rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] p-6 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              {session.status === 'victory' ? (
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 flex items-center justify-center">
                  <Trophy className="w-9 h-9 text-amber-600" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-rose-500/15 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-rose-600" />
                </div>
              )}
            </div>

            <div>
              <h3 className="text-2xl font-extrabold font-display text-[var(--ink)]">
                {session.status === 'victory' ? 'Chiến thắng!' : 'Chưa vượt qua'}
              </h3>
              <p className="text-xs text-[var(--mut)] mt-1">
                {session.stage.name}
                {session.status === 'victory'
                  ? isFirstClear
                    ? ' · Phần thưởng vượt ải lần đầu!'
                    : ' · Phần thưởng đánh lại (35%)'
                  : ' · Hãy thử đổi hệ khắc chế hoặc nâng cấp kĩ năng!'}
              </p>
            </div>

            {session.status === 'victory' && lastRewards && (
              <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-[var(--ink)] tabular-nums">
                {Object.entries(lastRewards).map(([rk, qty]) => (
                  <span key={rk} className="inline-flex items-center gap-1">
                    <ResourceIcon type={rk as ResourceKey} className="w-4 h-4" />
                    +{qty} {RESOURCE_NAMES[rk as ResourceKey]}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={onExit}
                className="btn-tactile px-4 py-2.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-bold text-[var(--ink)] cursor-pointer"
              >
                Về bản đồ
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="btn-tactile px-4 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đấu lại
              </button>
              {session.status === 'victory' && onNextStage && session.stage.index < 100 && (
                <button
                  type="button"
                  onClick={() => onNextStage(session.stage.index + 1)}
                  className="btn-tactile px-4 py-2.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_3px_0_var(--green-dark)] cursor-pointer inline-flex items-center gap-1"
                >
                  Ải {session.stage.index + 1}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
