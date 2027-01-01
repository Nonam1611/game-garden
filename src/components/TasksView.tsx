import React, { useMemo, useState } from 'react';
import { Award, Bug, CalendarDays, CheckCircle2, Droplets, Gift, HelpCircle, Sprout, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, getAchievementReward, getAchievementTarget } from '../game/achievements';
import { CHECKIN_REWARDS, QUIZ_QUESTIONS, RESOURCE_NAMES, WEEKLY_QUESTS } from '../game/data';
import type { AchievementDef, GameState, ResourceKey, WeeklyQuestDef } from '../game/types';
import { ResourceIcon } from './Icons';

interface TasksViewProps {
  state: GameState;
  onClaimCheckin: () => void;
  onAnswerQuiz: (correct: boolean) => void;
  onCompleteBugs: () => void;
  onCompleteWeeds: () => void;
  onDrawWell: () => void;
  onClaimMilestone: (key: 'harvest' | 'roll' | 'sell' | 'mix' | 'craft' | 'fert') => void;
  onClaimWeekly: (quest: WeeklyQuestDef) => void;
  onClaimAchievement: (ach: AchievementDef, tierDone: number) => void;
}

const BUG_POSITIONS = [
  { x: 18, y: 28 },
  { x: 64, y: 22 },
  { x: 42, y: 55 },
  { x: 78, y: 66 },
  { x: 24, y: 74 },
];

const WEED_POSITIONS = [
  { x: 20, y: 34 },
  { x: 52, y: 24 },
  { x: 74, y: 52 },
  { x: 35, y: 70 },
];

const ACH_CATEGORIES: Array<'Tất cả' | AchievementDef['category']> = [
  'Tất cả',
  'Vườn',
  'Gacha',
  'Gen',
  'Tiến hoá',
  'Kinh tế',
  'Nhiệm vụ',
];

export const TasksView: React.FC<TasksViewProps> = ({
  state,
  onClaimCheckin,
  onAnswerQuiz,
  onCompleteBugs,
  onCompleteWeeds,
  onDrawWell,
  onClaimMilestone,
  onClaimWeekly,
  onClaimAchievement,
}) => {
  const [tab, setTab] = useState<'daily' | 'weekly' | 'achievements'>('daily');
  const [achCat, setAchCat] = useState<'Tất cả' | AchievementDef['category']>('Tất cả');
  const [caughtBugs, setCaughtBugs] = useState<number[]>([]);
  const [pulledWeeds, setPulledWeeds] = useState<number[]>([]);
  const [wellClicks, setWellClicks] = useState(0);

  const qIndex = Math.abs(state.day) % QUIZ_QUESTIONS.length;
  const [question, options, answerIdx] = QUIZ_QUESTIONS[qIndex];
  const canCheckin = state.lastCheckinDay !== state.day;
  const totalCheckins = state.stats?.totalCheckins || 0;
  const cycleClaimedCount = canCheckin
    ? totalCheckins % 30
    : totalCheckins === 0
      ? 0
      : ((totalCheckins - 1) % 30) + 1;
  const nextCheckinDay = canCheckin ? (totalCheckins % 30) + 1 : null;

  const readyWeeklyCount = WEEKLY_QUESTS.filter(
    (q) => !state.weekly.claimed?.[q.id] && (state.weekly[q.id] || 0) >= q.target
  ).length;

  const readyAchCount = ACHIEVEMENTS.filter((a) => {
    const doneTier = state.achClaimed[a.id] || 0;
    return a.metric(state) >= getAchievementTarget(a, doneTier);
  }).length;

  const totalAchLevels = Object.values(state.achClaimed).reduce((sum, v) => sum + v, 0);

  const filteredAchievements = useMemo(() => {
    return ACHIEVEMENTS.filter((a) => achCat === 'Tất cả' || a.category === achCat).sort((a, b) => {
      const aTier = state.achClaimed[a.id] || 0;
      const bTier = state.achClaimed[b.id] || 0;
      const aReady = a.metric(state) >= getAchievementTarget(a, aTier) ? 1 : 0;
      const bReady = b.metric(state) >= getAchievementTarget(b, bTier) ? 1 : 0;
      return bReady - aReady;
    });
  }, [achCat, state]);

  const handleCatchBug = (i: number) => {
    if (state.done.bug || caughtBugs.includes(i)) return;
    const next = [...caughtBugs, i];
    setCaughtBugs(next);
    if (next.length >= BUG_POSITIONS.length) onCompleteBugs();
  };

  const handlePullWeed = (i: number) => {
    if (state.done.weed || pulledWeeds.includes(i)) return;
    const next = [...pulledWeeds, i];
    setPulledWeeds(next);
    if (next.length >= WEED_POSITIONS.length) onCompleteWeeds();
  };

  const handleWell = () => {
    if (state.done.well) return;
    const next = wellClicks + 1;
    setWellClicks(next);
    if (next >= 3) onDrawWell();
  };

  const milestones: Array<{
    key: 'harvest' | 'roll' | 'sell' | 'mix' | 'craft' | 'fert';
    title: string;
    current: number;
    target: number;
    rewardText: string;
    claimed: boolean;
  }> = [
    { key: 'harvest', title: 'Thu hoạch cây trong ngày', current: state.done.harvestCount || 0, target: 1, rewardText: '3 nước · 25 xu · 1 cỏ vụn', claimed: Boolean(state.done.claimedHarvest) },
    { key: 'roll', title: 'Quay thẻ cây hôm nay', current: state.done.rollCount || 0, target: 1, rewardText: '20 xu · 8 tinh chất', claimed: Boolean(state.done.claimedRoll) },
    { key: 'sell', title: 'Bán hàng tại Chợ quê', current: state.done.sellCount || 0, target: 1, rewardText: '1 vé quay · 15 xu', claimed: Boolean(state.done.claimedSell) },
    { key: 'mix', title: 'Đem ủ một mẻ phân mới', current: state.done.mixCount || 0, target: 1, rewardText: '2 bột xương · 2 vỏ chuối · 3 nước', claimed: Boolean(state.done.claimedMix) },
    { key: 'craft', title: 'Ghép 1 thẻ từ mảnh quay', current: state.done.shardCraftCount || 0, target: 1, rewardText: '1 phụ gia khoáng · 20 xu', claimed: Boolean(state.done.claimedCraft) },
    { key: 'fert', title: 'Bón 1 phân chuyên dụng', current: state.done.fertUseCount || 0, target: 1, rewardText: '1 nhựa sao · 18 xu', claimed: Boolean(state.done.claimedCompat) },
  ];

  const daysUntilWeeklyReset = 7 - (Math.abs(state.day) % 7);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Nhiệm vụ &amp; Thành tựu</h2>
          <p className="text-sm text-[var(--mut)]">
            Hoàn thành nhiệm vụ ngày/tuần và chinh phục {ACHIEVEMENTS.length} thành tựu tự động nâng độ khó.
          </p>
        </div>

        <button
          onClick={onClaimCheckin}
          disabled={!canCheckin}
          className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold shadow-[0_3px_0_#b45309] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Gift className="w-4 h-4" />
          {canCheckin ? `Điểm danh ngày ${state.streak + 1}` : `Đã điểm danh (chuỗi ${state.streak})`}
        </button>
      </div>

      {/* Main 3 Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        <button
          onClick={() => setTab('daily')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            tab === 'daily' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Award className="w-4 h-4" />
          Nhiệm vụ ngày
        </button>
        <button
          onClick={() => setTab('weekly')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'weekly' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          Nhiệm vụ tuần{readyWeeklyCount > 0 ? ` (${readyWeeklyCount})` : ''}
        </button>
        <button
          onClick={() => setTab('achievements')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'achievements' ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
          }`}
        >
          <Trophy className="w-4 h-4" />
          Thành tựu ({ACHIEVEMENTS.length}){readyAchCount > 0 ? ` · ${readyAchCount} mới` : ''}
        </button>
      </div>

      {/* DAILY TAB */}
      {tab === 'daily' && (
        <div className="space-y-6">
          {/* Expanded 30-Day Check-In Reward Calendar */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 sm:p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
                  <Gift className="w-5 h-5 text-amber-500" />
                  Lịch điểm danh 30 ngày ({cycleClaimedCount}/30)
                </h3>
                <p className="text-xs text-[var(--mut)]">
                  Quà tăng dần mỗi ngày · Mốc rương lớn vào ngày 7, 14, 21, 28 và Đại lễ ngày 30 (hết 30 ngày tự xoay vòng mới).
                </p>
              </div>
              <button
                onClick={onClaimCheckin}
                disabled={!canCheckin}
                className="btn-tactile px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-[0_3px_0_#b45309] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                {canCheckin ? `Nhận quà ngày ${nextCheckinDay}` : 'Hôm nay đã nhận'}
              </button>
            </div>

            <div className="grid gap-2 grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10">
              {CHECKIN_REWARDS.map((item) => {
                const claimed = item.day <= cycleClaimedCount;
                const isToday = nextCheckinDay === item.day;
                const entries = Object.entries(item.rewards) as Array<[ResourceKey, number]>;
                return (
                  <div
                    key={item.day}
                    className={`rounded-xl border p-2 flex flex-col justify-between gap-1.5 text-center transition-colors ${
                      claimed
                        ? 'bg-emerald-500/10 border-emerald-500/40 opacity-85'
                        : isToday
                          ? 'bg-amber-500/15 border-amber-500 ring-2 ring-amber-400/50'
                          : item.mythic
                            ? 'bg-sky-500/12 border-sky-500/50'
                            : item.milestone
                              ? 'bg-purple-500/10 border-purple-500/40'
                              : 'bg-[var(--paper-alt)] border-[var(--line)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] font-extrabold tabular-nums ${isToday ? 'text-amber-700 dark:text-amber-300' : 'text-[var(--mut)]'}`}>
                        N{item.day}
                      </span>
                      {claimed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[10px] font-bold text-[var(--ink)] tabular-nums">
                      {entries.slice(0, item.milestone ? 4 : 3).map(([rk, qty]) => (
                        <span key={rk} className="inline-flex items-center gap-0.5" title={`${qty} ${RESOURCE_NAMES[rk]}`}>
                          <ResourceIcon type={rk} className="w-3 h-3" />
                          {qty}
                        </span>
                      ))}
                    </div>

                    {item.label ? (
                      <div className="text-[9px] font-bold truncate text-purple-700 dark:text-purple-300">
                        {item.label}
                      </div>
                    ) : (
                      <div className="text-[9px] text-[var(--mut)] truncate">
                        {claimed ? 'Đã nhận' : isToday ? 'Hôm nay' : 'Quà ngày'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[var(--green)]" />
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Câu đố làm vườn</h3>
              </div>
              <span className="text-xs text-[var(--mut)]">Thưởng: 4 nước · 15 xu</span>
            </div>
            <p className="text-base font-semibold text-[var(--ink)]">{question}</p>
            <div className="flex flex-wrap gap-2.5">
              {options.map((opt, idx) => (
                <button
                  key={opt}
                  onClick={() => onAnswerQuiz(idx === answerIdx)}
                  disabled={state.done.quiz}
                  className="btn-tactile px-4 py-2.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_var(--line)] hover:border-[var(--green)] disabled:opacity-50 cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
            {state.done.quiz && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                Đã hoàn thành câu đố hôm nay. Mai sẽ có câu mới.
              </p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Catch Bugs */}
            <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <Bug className="w-4 h-4 text-rose-600" />
                  Bắt sâu lá
                </h3>
                <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                  {state.done.bug ? 'Xong' : `${caughtBugs.length}/5`}
                </span>
              </div>
              <div className="relative h-36 rounded-xl bg-gradient-to-b from-[#96cc68] to-[#5e9938] border border-emerald-800/20 overflow-hidden">
                {state.done.bug ? (
                  <div className="h-full flex flex-col items-center justify-center text-white gap-1">
                    <CheckCircle2 className="w-8 h-8" />
                    <span className="text-xs font-semibold">Vườn sạch sâu!</span>
                  </div>
                ) : (
                  BUG_POSITIONS.map((pos, i) => {
                    const caught = caughtBugs.includes(i);
                    return (
                      <button
                        key={i}
                        onClick={() => handleCatchBug(i)}
                        disabled={caught}
                        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                        aria-label={`Bắt con sâu ${i + 1}`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all cursor-pointer ${
                          caught ? 'opacity-0 scale-50 pointer-events-none' : 'bg-amber-50/90 shadow-md hover:scale-110 active:scale-90'
                        }`}
                      >
                        🐛
                      </button>
                    );
                  })
                )}
              </div>
              <p className="text-xs text-[var(--mut)]">Thưởng: 2 bột xương · 2 vỏ chuối · 10 xu</p>
            </div>

            {/* Pull Weeds */}
            <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <Sprout className="w-4 h-4 text-emerald-700" />
                  Nhổ cỏ dại
                </h3>
                <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                  {state.done.weed ? 'Xong' : `${pulledWeeds.length}/4`}
                </span>
              </div>
              <div className="relative h-36 rounded-xl bg-gradient-to-b from-[#b08962] to-[#7c5534] border border-amber-950/20 overflow-hidden">
                {state.done.weed ? (
                  <div className="h-full flex flex-col items-center justify-center text-amber-50 gap-1">
                    <CheckCircle2 className="w-8 h-8" />
                    <span className="text-xs font-semibold">Đất tơi xốp!</span>
                  </div>
                ) : (
                  WEED_POSITIONS.map((pos, i) => {
                    const pulled = pulledWeeds.includes(i);
                    return (
                      <button
                        key={i}
                        onClick={() => handlePullWeed(i)}
                        disabled={pulled}
                        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                        aria-label={`Nhổ bụi cỏ ${i + 1}`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all cursor-pointer ${
                          pulled ? 'opacity-0 scale-50 pointer-events-none' : 'bg-emerald-100/90 shadow-md hover:scale-110 active:scale-90'
                        }`}
                      >
                        🌿
                      </button>
                    );
                  })
                )}
              </div>
              <p className="text-xs text-[var(--mut)]">Thưởng: 4 cỏ vụn · 10 xu</p>
            </div>

            {/* Draw Well */}
            <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-sky-600" />
                  Múc nước giếng
                </h3>
                <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                  {state.done.well ? 'Xong' : `${wellClicks}/3`}
                </span>
              </div>
              <button
                onClick={handleWell}
                disabled={state.done.well}
                className="h-36 rounded-xl bg-gradient-to-b from-[#6ec0ee] to-[#2c7fb8] flex flex-col items-center justify-center gap-2 text-white font-semibold transition-transform active:scale-98 disabled:opacity-75 cursor-pointer"
              >
                {state.done.well ? (
                  <>
                    <CheckCircle2 className="w-8 h-8" />
                    <span className="text-xs">Đã múc đầy thùng!</span>
                  </>
                ) : (
                  <>
                    <Droplets className="w-9 h-9" />
                    <span className="text-sm">Bấm kéo gàu ({wellClicks}/3)</span>
                  </>
                )}
              </button>
              <p className="text-xs text-[var(--mut)]">Thưởng: 6 giọt nước mát</p>
            </div>
          </div>

          <section className="space-y-3">
            <h3 className="text-lg font-bold text-[var(--ink)]">Mốc thưởng hằng ngày</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {milestones.map((ms) => {
                const ready = ms.current >= ms.target && !ms.claimed;
                return (
                  <div
                    key={ms.key}
                    className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[var(--ink)]">{ms.title}</div>
                      <div className="text-xs text-[var(--mut)] mt-0.5 tabular-nums">
                        {Math.min(ms.current, ms.target)}/{ms.target} · {ms.rewardText}
                      </div>
                    </div>
                    <button
                      onClick={() => onClaimMilestone(ms.key)}
                      disabled={!ready}
                      className={`btn-tactile px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        ms.claimed
                          ? 'bg-[var(--paper-alt)] text-[var(--mut)]'
                          : ready
                            ? 'bg-[var(--green)] text-white shadow-[0_3px_0_var(--green-dark)]'
                            : 'bg-[var(--paper-alt)] text-[var(--mut)] border border-[var(--line)] opacity-60'
                      }`}
                    >
                      {ms.claimed ? 'Đã nhận' : ready ? 'Nhận thưởng' : 'Chưa xong'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* WEEKLY TAB */}
      {tab === 'weekly' && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-2 text-sm text-[var(--mut)]">
            <span>Tuần #{state.week + 1} · Phần thưởng lớn cho người chăm vườn đều đặn.</span>
            <span className="tabular-nums font-semibold">Làm mới sau {daysUntilWeeklyReset} ngày</span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {WEEKLY_QUESTS.map((q) => {
              const cur = state.weekly[q.id] || 0;
              const claimed = Boolean(state.weekly.claimed?.[q.id]);
              const pct = Math.min(100, Math.round((cur / q.target) * 100));
              const ready = cur >= q.target && !claimed;

              return (
                <div
                  key={q.id}
                  className={`rounded-2xl bg-[var(--paper)] border p-4 shadow-[0_3px_0_var(--line)] space-y-3 ${
                    ready ? 'border-emerald-500/60' : 'border-[var(--line)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="font-semibold text-sm text-[var(--ink)]">{q.title}</div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--mut)] tabular-nums">
                        {Object.entries(q.reward).map(([k, v]) => (
                          <span key={k} className="inline-flex items-center gap-1 font-medium text-[var(--ink)]">
                            <ResourceIcon type={k as ResourceKey} className="w-3.5 h-3.5" />
                            {v} {RESOURCE_NAMES[k as ResourceKey]}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => onClaimWeekly(q)}
                      disabled={!ready}
                      className={`btn-tactile px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                        claimed
                          ? 'bg-[var(--paper-alt)] text-[var(--mut)]'
                          : ready
                            ? 'bg-[var(--green)] text-white shadow-[0_3px_0_var(--green-dark)]'
                            : 'bg-[var(--paper-alt)] border border-[var(--line)] text-[var(--mut)] opacity-60'
                      }`}
                    >
                      {claimed ? 'Đã nhận' : ready ? 'Nhận' : `${Math.min(cur, q.target)}/${q.target}`}
                    </button>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--green)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 50 ESCALATING ACHIEVEMENTS TAB */}
      {tab === 'achievements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-[var(--mut)] tabular-nums">
              Đã hoàn thành <strong className="text-[var(--ink)]">{totalAchLevels}</strong> bậc thành tựu trên tổng <strong className="text-[var(--ink)]">{ACHIEVEMENTS.length}</strong> mục — nhận thưởng xong tự nâng độ khó!
            </div>

            <div className="flex flex-wrap gap-1 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
              {ACH_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setAchCat(c)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    achCat === c ? 'bg-[var(--wood)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAchievements.map((ach) => {
              const tierDone = state.achClaimed[ach.id] || 0;
              const cur = ach.metric(state);
              const target = getAchievementTarget(ach, tierDone);
              const pct = Math.min(100, Math.round((cur / target) * 100));
              const ready = cur >= target;
              const reward = getAchievementReward(ach, tierDone);

              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl bg-[var(--paper)] border p-3.5 shadow-[0_3px_0_var(--line)] flex flex-col justify-between gap-2.5 ${
                    ready ? 'border-amber-500/70' : 'border-[var(--line)]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-[var(--ink)] leading-snug">
                          {ach.title}
                        </div>
                        <div className="text-[11px] text-[var(--mut)] tabular-nums">
                          {ach.category} · Bậc {tierDone + 1}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[var(--ink)] tabular-nums shrink-0">
                        {Math.min(cur, target)}/{target}
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          ready ? 'bg-amber-500' : 'bg-[var(--green)]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[var(--mut)] tabular-nums">
                      {Object.entries(reward).map(([k, v]) => (
                        <span key={k} className="inline-flex items-center gap-0.5">
                          <ResourceIcon type={k as ResourceKey} className="w-3 h-3" />
                          {v}
                        </span>
                      ))}
                    </div>

                    <button
                      onClick={() => onClaimAchievement(ach, tierDone)}
                      disabled={!ready}
                      className={`btn-tactile px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                        ready
                          ? 'bg-amber-500 text-white shadow-[0_2px_0_#b45309]'
                          : 'bg-[var(--paper-alt)] border border-[var(--line)] text-[var(--mut)] opacity-60'
                      }`}
                    >
                      {ready ? 'Nhận & Lên bậc' : 'Đang tiến'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
