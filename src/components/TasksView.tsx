import React, { useState } from 'react';
import { Bug, CheckCircle2, Droplets, Gift, HelpCircle, Sprout } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../game/data';
import type { GameState } from '../game/types';

interface TasksViewProps {
  state: GameState;
  onClaimCheckin: () => void;
  onAnswerQuiz: (correct: boolean) => void;
  onCompleteBugs: () => void;
  onCompleteWeeds: () => void;
  onDrawWell: () => void;
  onClaimMilestone: (key: 'harvest' | 'roll' | 'sell' | 'mix') => void;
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

export const TasksView: React.FC<TasksViewProps> = ({
  state,
  onClaimCheckin,
  onAnswerQuiz,
  onCompleteBugs,
  onCompleteWeeds,
  onDrawWell,
  onClaimMilestone,
}) => {
  const [caughtBugs, setCaughtBugs] = useState<number[]>([]);
  const [pulledWeeds, setPulledWeeds] = useState<number[]>([]);
  const [wellClicks, setWellClicks] = useState(0);

  const qIndex = Math.abs(state.day) % QUIZ_QUESTIONS.length;
  const [question, options, answerIdx] = QUIZ_QUESTIONS[qIndex];
  const canCheckin = state.lastCheckinDay !== state.day;

  const handleCatchBug = (i: number) => {
    if (state.done.bug || caughtBugs.includes(i)) return;
    const next = [...caughtBugs, i];
    setCaughtBugs(next);
    if (next.length >= BUG_POSITIONS.length) {
      onCompleteBugs();
    }
  };

  const handlePullWeed = (i: number) => {
    if (state.done.weed || pulledWeeds.includes(i)) return;
    const next = [...pulledWeeds, i];
    setPulledWeeds(next);
    if (next.length >= WEED_POSITIONS.length) {
      onCompleteWeeds();
    }
  };

  const handleWell = () => {
    if (state.done.well) return;
    const next = wellClicks + 1;
    setWellClicks(next);
    if (next >= 3) {
      onDrawWell();
    }
  };

  const milestones: Array<{
    key: 'harvest' | 'roll' | 'sell' | 'mix';
    title: string;
    current: number;
    target: number;
    rewardText: string;
    claimed: boolean;
  }> = [
    {
      key: 'harvest',
      title: 'Thu hoạch cây trong ngày',
      current: state.done.harvestCount || 0,
      target: 1,
      rewardText: '3 nước · 25 xu · 1 cỏ vụn',
      claimed: Boolean(state.done.claimedHarvest),
    },
    {
      key: 'roll',
      title: 'Quay thẻ cây hôm nay',
      current: state.done.rollCount || 0,
      target: 1,
      rewardText: '20 xu · 8 tinh chất',
      claimed: Boolean(state.done.claimedRoll),
    },
    {
      key: 'sell',
      title: 'Bán hàng tại Chợ quê',
      current: state.done.sellCount || 0,
      target: 1,
      rewardText: '1 vé quay · 15 xu',
      claimed: Boolean(state.done.claimedSell),
    },
    {
      key: 'mix',
      title: 'Đem ủ một mẻ phân mới',
      current: state.done.mixCount || 0,
      target: 1,
      rewardText: '2 bột xương · 2 vỏ chuối · 3 nước',
      claimed: Boolean(state.done.claimedMix),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Nhiệm vụ hôm nay</h2>
          <p className="text-sm text-[var(--mut)]">
            Hoàn thành việc vặt trong vườn để nhận nước sạch, nguyên liệu ủ phân, xu và vé quay.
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

      {/* Botany Quiz */}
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
            Bạn đã trả lời câu đố hôm nay. Ngày mai sẽ có câu hỏi mới.
          </p>
        )}
      </section>

      {/* Interactive Garden Chores */}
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
                      caught
                        ? 'opacity-0 scale-50 pointer-events-none'
                        : 'bg-amber-50/90 shadow-md hover:scale-110 active:scale-90'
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
                      pulled
                        ? 'opacity-0 scale-50 pointer-events-none'
                        : 'bg-emerald-100/90 shadow-md hover:scale-110 active:scale-90'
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

        {/* Draw Well Water */}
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
                <span className="text-sm">Bấm để kéo gàu ({wellClicks}/3)</span>
              </>
            )}
          </button>
          <p className="text-xs text-[var(--mut)]">Thưởng: 6 giọt nước mát</p>
        </div>
      </div>

      {/* Daily Milestones */}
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
                    Tiến độ {Math.min(ms.current, ms.target)}/{ms.target} · {ms.rewardText}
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
  );
};
