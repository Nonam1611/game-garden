import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { MATERIALS, MATERIAL_KEYS, PLANT_IDS, PLANTS, TIERS } from '../game/data';
import { formatRecipe } from '../game/engine';
import type { GameState } from '../game/types';
import { PlantArt } from './SceneFrame';

interface PuzzlesViewProps {
  state: GameState;
  onWinMemory: (firstTimeToday: boolean) => void;
  onAnswerRiddle: (correct: boolean, correctName: string, firstTimeToday: boolean) => void;
  onAnswerNpk: (correct: boolean, correctFormula: string, firstTimeToday: boolean) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createMemoryDeck(): string[] {
  const chosen = shuffle(PLANT_IDS).slice(0, 6);
  return shuffle([...chosen, ...chosen]);
}

function createRiddle(): { answerId: string; choices: string[] } {
  const ids = shuffle(PLANT_IDS).slice(0, 4);
  return {
    answerId: ids[Math.floor(Math.random() * ids.length)],
    choices: ids,
  };
}

function createNpkQuiz(): { plantId: string; options: string[]; answerKey: string } {
  const plantId = PLANT_IDS[Math.floor(Math.random() * PLANT_IDS.length)];
  const correctKey = formatRecipe(PLANTS[plantId].mix);
  const pool = new Set<string>([correctKey]);
  while (pool.size < 4) {
    const other = PLANT_IDS[Math.floor(Math.random() * PLANT_IDS.length)];
    pool.add(formatRecipe(PLANTS[other].mix));
  }
  return {
    plantId,
    options: shuffle([...pool]),
    answerKey: correctKey,
  };
}

export const PuzzlesView: React.FC<PuzzlesViewProps> = ({
  state,
  onWinMemory,
  onAnswerRiddle,
  onAnswerNpk,
}) => {
  // 1. Memory Match
  const [deck, setDeck] = useState<string[]>(() => createMemoryDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [lockedBoard, setLockedBoard] = useState(false);

  // 2. Plant Silhouette Riddle
  const [riddle, setRiddle] = useState(() => createRiddle());
  const [riddleSolved, setRiddleSolved] = useState(false);

  // 3. NPK Compost Formula Quiz
  const [npk, setNpk] = useState(() => createNpkQuiz());
  const [npkSolved, setNpkSolved] = useState(false);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    if (deck[a] === deck[b]) {
      const nextMatched = [...matched, a, b];
      setMatched(nextMatched);
      setFlipped([]);
      if (nextMatched.length === deck.length) {
        onWinMemory(!state.done.mem);
      }
    } else {
      setLockedBoard(true);
      const timer = setTimeout(() => {
        setFlipped([]);
        setLockedBoard(false);
      }, 650);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);

  const handleFlip = (idx: number) => {
    if (lockedBoard || matched.includes(idx) || flipped.includes(idx)) return;
    if (flipped.length === 1) setMoves((m) => m + 1);
    setFlipped((prev) => [...prev, idx]);
  };

  const resetMemory = () => {
    setDeck(createMemoryDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLockedBoard(false);
  };

  const handleRiddlePick = (pickId: string) => {
    if (riddleSolved) return;
    setRiddleSolved(true);
    const correct = pickId === riddle.answerId;
    onAnswerRiddle(correct, PLANTS[riddle.answerId].n, !state.done.riddle);
  };

  const nextRiddle = () => {
    setRiddle(createRiddle());
    setRiddleSolved(false);
  };

  const handleNpkPick = (opt: string) => {
    if (npkSolved) return;
    setNpkSolved(true);
    onAnswerNpk(opt === npk.answerKey, npk.answerKey, !state.done.npk);
  };

  const nextNpk = () => {
    setNpk(createNpkQuiz());
    setNpkSolved(false);
  };

  const rDef = PLANTS[riddle.answerId];
  const nDef = PLANTS[npk.plantId];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Giải đố thực vật</h2>
          <p className="text-sm text-[var(--mut)]">
            Luyện trí nhớ với đủ 300 loài cây. Mỗi trò thưởng lớn lần đầu mỗi ngày và chơi lại thoải mái.
          </p>
        </div>
        <span className="text-sm font-semibold text-[var(--ink)] tabular-nums">
          Chuỗi giải đúng: {state.puzzleStreak}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Memory Match */}
        <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">Lật thẻ ghép cặp</h3>
              <p className="text-xs text-[var(--mut)]">
                {state.done.mem
                  ? 'Đã nhận thưởng hôm nay · Chơi tự do'
                  : 'Thưởng lần đầu: 1 vé quay · 3 nước · 15 xu · nguyên liệu'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
                {moves} lượt
              </span>
              <button
                onClick={resetMemory}
                className="btn-tactile p-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] cursor-pointer"
                aria-label="Chơi ván mới"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {deck.map((plantId, idx) => {
              const isOpen = flipped.includes(idx) || matched.includes(idx);
              const isMatched = matched.includes(idx);
              return (
                <button
                  key={`${plantId}-${idx}`}
                  onClick={() => handleFlip(idx)}
                  disabled={isMatched}
                  className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-1 transition-all cursor-pointer ${
                    isMatched
                      ? 'bg-emerald-500/15 border-emerald-500/50'
                      : isOpen
                        ? 'bg-[var(--paper-alt)] border-[var(--wood)] card-reveal'
                        : 'bg-[var(--green)] border-[var(--green-dark)] shadow-[0_3px_0_var(--green-dark)] hover:brightness-105'
                  }`}
                >
                  {isOpen ? (
                    <>
                      <PlantArt id={plantId} className="w-full h-[68%]" />
                      <span className="text-[10px] font-semibold text-[var(--ink)] truncate max-w-full">
                        {PLANTS[plantId].n}
                      </span>
                    </>
                  ) : (
                    <span className="text-xl text-white/80 font-display font-bold">?</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Stack: Silhouette Riddle + NPK Quiz */}
        <div className="lg:col-span-6 space-y-5">
          {/* Silhouette Riddle */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Nhìn bóng đoán cây</h3>
                <p className="text-xs text-[var(--mut)]">
                  {state.done.riddle ? 'Đã nhận thưởng hôm nay' : 'Thưởng lần đầu: 2 nước · 12 xu'}
                </p>
              </div>
              <button
                onClick={nextRiddle}
                className="btn-tactile px-3 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold cursor-pointer"
              >
                Câu khác
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-32 h-32 shrink-0 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] flex items-center justify-center p-2">
                <PlantArt
                  id={riddle.answerId}
                  locked={!riddleSolved}
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 space-y-2 text-sm">
                <p className="text-[var(--ink)] leading-relaxed">“{rDef.tip}”</p>
                <p className="text-xs text-[var(--mut)] tabular-nums">
                  Cấp {TIERS[rDef.tier].name} · Thời gian trồng khoảng {rDef.days} ngày.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {riddle.choices.map((id) => (
                <button
                  key={id}
                  onClick={() => handleRiddlePick(id)}
                  disabled={riddleSolved}
                  className={`btn-tactile px-3 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer disabled:opacity-65 ${
                    riddleSolved && id === riddle.answerId
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--wood)]'
                  }`}
                >
                  {PLANTS[id].n}
                </button>
              ))}
            </div>
          </section>

          {/* NPK Formula Quiz */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Ghép công thức phân NPK</h3>
                <p className="text-xs text-[var(--mut)]">
                  {state.done.npk
                    ? 'Đã nhận thưởng hôm nay'
                    : 'Thưởng lần đầu: mỗi nguyên liệu +2 · 10 xu'}
                </p>
              </div>
              <button
                onClick={nextNpk}
                className="btn-tactile px-3 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold cursor-pointer"
              >
                Câu khác
              </button>
            </div>

            <p className="text-sm text-[var(--ink)]">
              Cây <strong>{nDef.n}</strong> hợp nhất với mẻ phân 4 phần nào?{' '}
              <span className="text-[var(--mut)] text-xs">
                ({MATERIAL_KEYS.map((k) => MATERIALS[k].short).join('/')} — {nDef.tip})
              </span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {npk.options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => handleNpkPick(opt)}
                  disabled={npkSolved}
                  className={`btn-tactile px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer disabled:opacity-65 ${
                    npkSolved && opt === npk.answerKey
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--wood)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
