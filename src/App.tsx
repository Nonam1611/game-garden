/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Cloud,
  CloudRain,
  Flame,
  Home,
  Moon,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Store,
  Sun,
} from 'lucide-react';
import { BookView } from './components/BookView';
import { GachaView } from './components/GachaView';
import { GardenView, PlantCareView, SeedPickerView } from './components/GardenView';
import { GeneLabView } from './components/GeneLabView';
import { HelpView } from './components/HelpView';
import { HomeView } from './components/HomeView';
import {
  BananaIcon,
  BoneIcon,
  CoinIcon,
  DropIcon,
  EssenceIcon,
  GrassIcon,
  TicketIcon,
} from './components/Icons';
import { MarketView } from './components/MarketView';
import { MixView } from './components/MixView';
import { PuzzlesView } from './components/PuzzlesView';
import { ShopView } from './components/ShopView';
import { TasksView } from './components/TasksView';
import { playSound } from './game/audio';
import {
  MATERIAL_KEYS,
  MAX_PLOTS,
  PLANTS,
  PLOT_UNLOCK_COSTS,
  TIERS,
  TRAITS,
  WEATHER_INFO,
} from './game/data';
import {
  addResource,
  advanceTick,
  createInitialState,
  getDailyHotCrops,
  getExtraYieldChance,
  getSellPrice,
  getSkyMode,
  getTraitLevels,
  getUpgradeCost,
  getWeatherAt,
  hasEnoughCost,
  loadState,
  localGameHour,
  openMysteryBox,
  performCrossbreed,
  performGachaRolls,
  saveState,
} from './game/engine';
import type {
  GameState,
  MaterialKey,
  PullResult,
  ResourceKey,
  ShopItem,
  ViewKey,
} from './game/types';

export default function App() {
  const [state, setState] = useState<GameState>(() => advanceTick(loadState()));
  const [view, setView] = useState<ViewKey>('home');
  const [selectedPlot, setSelectedPlot] = useState(0);
  const [toast, setToast] = useState<string>('');
  const [lastGachaResults, setLastGachaResults] = useState<PullResult[]>([]);
  const [lastBoxResult, setLastBoxResult] = useState<PullResult | null>(null);
  const [lastBreed, setLastBreed] = useState<{
    resultId: string;
    isNew: boolean;
    isRecipe: boolean;
    bonusTraitUp?: number;
  } | null>(null);

  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4200);
  }, []);

  // Persist state on change
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Real-time and fast simulation tick
  useEffect(() => {
    const intervalMs = state.fast ? 2000 : 25000;
    const id = window.setInterval(() => {
      setState((prev) => advanceTick(prev));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [state.fast]);

  const navigate = useCallback((next: ViewKey) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const sfx = useCallback(
    (fx: Parameters<typeof playSound>[0]) => {
      playSound(fx, state.sound);
    },
    [state.sound]
  );

  // --- Daily & Task Actions ---
  const handleClaimCheckin = () => {
    setState((prev) => {
      if (prev.lastCheckinDay === prev.day) return prev;
      const streak = prev.lastCheckinDay === prev.day - 1 ? prev.streak + 1 : 1;
      const bonusTk = streak % 7 === 0 ? 3 : 1;
      const coinGain = 20 + Math.min(streak, 7) * 5;
      sfx('coin');
      notify(`Điểm danh ngày ${streak}: nhận ${bonusTk} vé quay, ${coinGain} xu và 4 giọt nước.`);
      return {
        ...prev,
        streak,
        lastCheckinDay: prev.day,
        tk: prev.tk + bonusTk,
        coin: prev.coin + coinGain,
        water: prev.water + 4,
        done: { ...prev.done, checkin: true },
      };
    });
  };

  const handleAnswerQuiz = (correct: boolean) => {
    setState((prev) => {
      if (prev.done.quiz) return prev;
      if (correct) {
        sfx('match');
        notify('Chính xác! Nhận 4 giọt nước và 15 xu.');
        return {
          ...prev,
          water: prev.water + 4,
          coin: prev.coin + 15,
          done: { ...prev.done, quiz: true },
        };
      }
      sfx('wrong');
      notify('Chưa đúng rồi, mai thử lại câu mới nhé.');
      return { ...prev, done: { ...prev.done, quiz: true } };
    });
  };

  const handleCompleteBugs = () => {
    setState((prev) => {
      if (prev.done.bug) return prev;
      sfx('match');
      notify('Đã bắt sạch sâu lá! Nhận 2 bột xương, 2 vỏ chuối và 10 xu.');
      return {
        ...prev,
        coin: prev.coin + 10,
        m: { ...prev.m, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
        done: { ...prev.done, bug: true },
      };
    });
  };

  const handleCompleteWeeds = () => {
    setState((prev) => {
      if (prev.done.weed) return prev;
      sfx('match');
      notify('Đã nhổ sạch cỏ dại! Nhận 4 cỏ vụn và 10 xu.');
      return {
        ...prev,
        coin: prev.coin + 10,
        m: { ...prev.m, co: prev.m.co + 4 },
        done: { ...prev.done, weed: true },
      };
    });
  };

  const handleDrawWell = () => {
    setState((prev) => {
      if (prev.done.well) return prev;
      sfx('water');
      notify('Múc đầy thùng nước giếng! Nhận 6 giọt nước.');
      return {
        ...prev,
        water: prev.water + 6,
        done: { ...prev.done, well: true },
      };
    });
  };

  const handleClaimMilestone = (key: 'harvest' | 'roll' | 'sell' | 'mix') => {
    setState((prev) => {
      const d = prev.done;
      if (key === 'harvest' && (d.harvestCount || 0) >= 1 && !d.claimedHarvest) {
        sfx('coin');
        notify('Nhận thưởng thu hoạch: 3 nước, 25 xu và 1 cỏ vụn.');
        return {
          ...prev,
          water: prev.water + 3,
          coin: prev.coin + 25,
          m: { ...prev.m, co: prev.m.co + 1 },
          done: { ...d, claimedHarvest: true },
        };
      }
      if (key === 'roll' && (d.rollCount || 0) >= 1 && !d.claimedRoll) {
        sfx('coin');
        notify('Nhận thưởng quay thẻ: 20 xu và 8 tinh chất.');
        return {
          ...prev,
          coin: prev.coin + 20,
          essence: prev.essence + 8,
          done: { ...d, claimedRoll: true },
        };
      }
      if (key === 'sell' && (d.sellCount || 0) >= 1 && !d.claimedSell) {
        sfx('coin');
        notify('Nhận thưởng bán hàng: 1 vé quay và 15 xu.');
        return {
          ...prev,
          tk: prev.tk + 1,
          coin: prev.coin + 15,
          done: { ...d, claimedSell: true },
        };
      }
      if (key === 'mix' && (d.mixCount || 0) >= 1 && !d.claimedMix) {
        sfx('coin');
        notify('Nhận thưởng ủ phân: 2 bột xương, 2 vỏ chuối và 3 nước.');
        return {
          ...prev,
          water: prev.water + 3,
          m: { ...prev.m, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
          done: { ...d, claimedMix: true },
        };
      }
      return prev;
    });
  };

  // --- Garden Actions ---
  const handleSow = (plantId: string) => {
    setState((prev) => {
      const plots = [...prev.plots];
      plots[selectedPlot] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
      };
      sfx('click');
      notify(`Đã gieo ${PLANTS[plantId].n} vào ô #${selectedPlot + 1}.`);
      return { ...prev, plots };
    });
    setView('plant');
  };

  const handleQuickSowFromBook = (plantId: string) => {
    const emptyIdx = state.plots.findIndex((p) => p === null);
    if (emptyIdx === -1) {
      notify('Khu vườn đã kín chậu, hãy thu hoạch hoặc mở thêm ô đất.');
      return;
    }
    setSelectedPlot(emptyIdx);
    setState((prev) => {
      const plots = [...prev.plots];
      plots[emptyIdx] = {
        id: plantId,
        growth: 0,
        health: 5,
        moist: 55,
        fed: prev.t - 24,
      };
      return { ...prev, plots };
    });
    sfx('click');
    notify(`Đã gieo ${PLANTS[plantId].n} vào ô #${emptyIdx + 1}.`);
    navigate('plant');
  };

  const handleWaterPlot = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.water <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days) return prev;
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? { ...item, moist: Math.min(100, item.moist + 30) }
          : item
      );
      sfx('water');
      return { ...prev, water: prev.water - 1, plots };
    });
  };

  const handleWaterAll = () => {
    setState((prev) => {
      let water = prev.water;
      let wateredCount = 0;
      const plots = prev.plots.map((p) => {
        if (!p || water <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days || p.moist >= 80) {
          return p;
        }
        water--;
        wateredCount++;
        return { ...p, moist: Math.min(100, p.moist + 30) };
      });
      if (wateredCount === 0) return prev;
      sfx('water');
      notify(`Đã tưới ${wateredCount} chậu cây.`);
      return { ...prev, water, plots };
    });
  };

  const harvestSingle = (prev: GameState, idx: number): { next: GameState; msg: string } => {
    const p = prev.plots[idx];
    if (!p || p.health <= 0 || p.growth < PLANTS[p.id].days) return { next: prev, msg: '' };
    const extraChance = getExtraYieldChance(prev, p.id);
    let qty = p.health > 3 ? 2 : 1;
    if (Math.random() * 100 < extraChance) qty += 1;

    const resistLv = getTraitLevels(prev, p.id)[3];
    const bonusTicket = Math.random() * 100 < resistLv * 8 ? 1 : 0;
    const totalTk = 1 + bonusTicket;

    const plots = [...prev.plots];
    plots[idx] = null;

    const next: GameState = {
      ...prev,
      plots,
      tk: prev.tk + totalTk,
      got: { ...prev.got, [p.id]: (prev.got[p.id] || 0) + qty },
      inv: { ...prev.inv, [p.id]: (prev.inv[p.id] || 0) + qty },
      done: { ...prev.done, harvestCount: (prev.done.harvestCount || 0) + 1 },
    };
    const msg = `Thu hoạch ${qty} ${PLANTS[p.id].n}, tặng ${totalTk} vé quay.`;
    return { next, msg };
  };

  const handleHarvestPlot = () => {
    setState((prev) => {
      const { next, msg } = harvestSingle(prev, selectedPlot);
      if (msg) {
        sfx('harvest');
        notify(msg);
        setView('garden');
      }
      return next;
    });
  };

  const handleHarvestAll = () => {
    setState((prev) => {
      let cur = prev;
      let totalPlants = 0;
      for (let i = 0; i < cur.plots.length; i++) {
        const p = cur.plots[i];
        if (p && p.health > 0 && p.growth >= PLANTS[p.id].days) {
          cur = harvestSingle(cur, i).next;
          totalPlants++;
        }
      }
      if (totalPlants === 0) return prev;
      sfx('harvest');
      notify(`Đã thu hoạch ${totalPlants} chậu cây. Mang ra Chợ quê bán nhé!`);
      return cur;
    });
  };

  const handlePullPlot = () => {
    setState((prev) => {
      const plots = [...prev.plots];
      plots[selectedPlot] = null;
      sfx('click');
      notify('Đã dọn sạch chậu đất.');
      return { ...prev, plots };
    });
    setView('garden');
  };

  const handleFeedBag = (bagId: string) => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      const bagIdx = prev.bags.findIndex((b) => b.id === bagId);
      if (!p || bagIdx === -1) return prev;
      const bag = prev.bags[bagIdx];
      if (bag.ready > prev.t || prev.t - p.fed < 24) return prev;
      const isPerfect = MATERIAL_KEYS.every((k) => bag.r[k] === PLANTS[p.id].mix[k]);
      const bags = prev.bags.filter((b) => b.id !== bagId);
      const boostDays = isPerfect ? 1.1 : 0.4;
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              fed: prev.t,
              growth: Math.min(PLANTS[item.id].days, item.growth + boostDays),
              health: Math.min(5, item.health + (isPerfect ? 0.8 : 0.2)),
            }
          : item
      );
      sfx(isPerfect ? 'upgrade' : 'click');
      notify(
        isPerfect
          ? `Đúng công thức NPK! ${PLANTS[p.id].n} lớn vọt +${boostDays} ngày.`
          : 'Phân chưa hợp lắm, cây chỉ tăng nhẹ +0.4 ngày.'
      );
      return { ...prev, bags, plots };
    });
  };

  const handleFeedUniversal = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.universal <= 0 || prev.t - p.fed < 24) return prev;
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              fed: prev.t,
              growth: Math.min(PLANTS[item.id].days, item.growth + 1.5),
              health: Math.min(5, item.health + 1),
            }
          : item
      );
      sfx('upgrade');
      notify(`Bón phân vạn năng! ${PLANTS[p.id].n} lớn nhanh +1.5 ngày.`);
      return { ...prev, universal: prev.universal - 1, plots };
    });
  };

  const handleUseBoost = () => {
    setState((prev) => {
      const p = prev.plots[selectedPlot];
      if (!p || prev.boost <= 0 || p.health <= 0 || p.growth >= PLANTS[p.id].days) return prev;
      const plots = prev.plots.map((item, idx) =>
        idx === selectedPlot && item
          ? {
              ...item,
              growth: Math.min(PLANTS[item.id].days, item.growth + 2),
              health: Math.min(5, item.health + 0.5),
            }
          : item
      );
      sfx('upgrade');
      notify(`Dùng thuốc tăng tốc! ${PLANTS[p.id].n} tiến thêm +2 ngày.`);
      return { ...prev, boost: prev.boost - 1, plots };
    });
  };

  const handleUnlockPlot = () => {
    setState((prev) => {
      if (prev.plots.length >= MAX_PLOTS) return prev;
      const cost = PLOT_UNLOCK_COSTS[prev.plots.length];
      if (prev.coin < cost) return prev;
      sfx('coin');
      notify(`Đã mở thêm ô đất #${prev.plots.length + 1}!`);
      return {
        ...prev,
        coin: prev.coin - cost,
        plots: [...prev.plots, null],
      };
    });
  };

  // --- Compost Actions ---
  const handleCompost = (recipe: Record<MaterialKey, number>) => {
    setState((prev) => {
      if (!MATERIAL_KEYS.every((k) => prev.m[k] >= recipe[k])) return prev;
      const nextM = { ...prev.m };
      MATERIAL_KEYS.forEach((k) => {
        nextM[k] -= recipe[k];
      });
      sfx('click');
      notify('Đã đem ủ mẻ phân mới (24 giờ hoàn tất).');
      return {
        ...prev,
        m: nextM,
        bags: [
          ...prev.bags,
          { id: `bag-${Date.now()}-${Math.random()}`, r: recipe, ready: prev.t + 24 },
        ],
        done: { ...prev.done, mixCount: (prev.done.mixCount || 0) + 1 },
      };
    });
  };

  const handleSpeedUpBag = (bagId: string) => {
    setState((prev) => {
      if (prev.coin < 10) return prev;
      sfx('upgrade');
      notify('Mẻ phân đã ủ xong, có thể mang đi bón ngay.');
      return {
        ...prev,
        coin: prev.coin - 10,
        bags: prev.bags.map((b) => (b.id === bagId ? { ...b, ready: prev.t } : b)),
      };
    });
  };

  const handleDiscardBag = (bagId: string) => {
    setState((prev) => ({
      ...prev,
      bags: prev.bags.filter((b) => b.id !== bagId),
    }));
  };

  // --- Puzzle Actions ---
  const handleWinMemory = (firstTimeToday: boolean) => {
    setState((prev) => {
      sfx('harvest');
      if (firstTimeToday) {
        notify('Hoàn thành lật thẻ! Nhận 1 vé quay, 3 nước, 15 xu và mỗi nguyên liệu +1.');
        return {
          ...prev,
          tk: prev.tk + 1,
          water: prev.water + 3,
          coin: prev.coin + 15,
          m: { co: prev.m.co + 1, xuong: prev.m.xuong + 1, chuoi: prev.m.chuoi + 1 },
          puzzleStreak: prev.puzzleStreak + 1,
          done: { ...prev.done, mem: true },
        };
      }
      notify('Hoàn thành ván tự do! Hôm nay bạn đã nhận thưởng rồi.');
      return { ...prev, puzzleStreak: prev.puzzleStreak + 1 };
    });
  };

  const handleAnswerRiddle = (correct: boolean, correctName: string, firstTimeToday: boolean) => {
    setState((prev) => {
      if (correct) {
        sfx('match');
        if (firstTimeToday) {
          notify(`Đúng là ${correctName}! Nhận 2 giọt nước và 12 xu.`);
          return {
            ...prev,
            water: prev.water + 2,
            coin: prev.coin + 12,
            puzzleStreak: prev.puzzleStreak + 1,
            done: { ...prev.done, riddle: true },
          };
        }
        notify(`Đúng rồi, ${correctName}!`);
        return { ...prev, puzzleStreak: prev.puzzleStreak + 1 };
      }
      sfx('wrong');
      notify(`Đáp án đúng là ${correctName}.`);
      return { ...prev, puzzleStreak: 0 };
    });
  };

  const handleAnswerNpk = (correct: boolean, correctFormula: string, firstTimeToday: boolean) => {
    setState((prev) => {
      if (correct) {
        sfx('match');
        if (firstTimeToday) {
          notify('Ghép công thức chính xác! Nhận mỗi nguyên liệu +2 và 10 xu.');
          return {
            ...prev,
            coin: prev.coin + 10,
            m: { co: prev.m.co + 2, xuong: prev.m.xuong + 2, chuoi: prev.m.chuoi + 2 },
            puzzleStreak: prev.puzzleStreak + 1,
            done: { ...prev.done, npk: true },
          };
        }
        notify('Chính xác!');
        return { ...prev, puzzleStreak: prev.puzzleStreak + 1 };
      }
      sfx('wrong');
      notify(`Công thức hợp nhất là: ${correctFormula}.`);
      return { ...prev, puzzleStreak: 0 };
    });
  };

  // --- Gacha Actions ---
  const handleRollGacha = (count: 1 | 10, featured: boolean) => {
    if (state.tk < count) return;
    const { nextState, results } = performGachaRolls(state, count, featured);
    setState(nextState);
    setLastGachaResults(results);

    const bestTier = Math.max(...results.map((r) => r.tier));
    if (bestTier >= 4) sfx('pullMythic');
    else if (bestTier >= 2) sfx('pullRare');
    else sfx('pullCommon');

    const newCount = results.filter((r) => r.isNew).length;
    notify(
      newCount > 0
        ? `Quay ${count} thẻ hoàn tất: mở khóa ${newCount} giống cây mới!`
        : `Quay ${count} thẻ hoàn tất: nhận thẻ trùng để nâng cấp gen.`
    );
  };

  // --- Book & Gene Upgrade Actions ---
  const handleUpgradeTrait = (plantId: string, traitIdx: number) => {
    setState((prev) => {
      const levels = [...(prev.lv[plantId] || [0, 0, 0, 0])] as [number, number, number, number];
      const curLv = levels[traitIdx];
      const need = getUpgradeCost(curLv);
      if (curLv >= 5 || (prev.dup[plantId] || 0) < need) return prev;
      levels[traitIdx] = curLv + 1;
      sfx('upgrade');
      notify(`Đã nâng ${TRAITS[traitIdx].name} cho ${PLANTS[plantId].n} lên cấp ${curLv + 1}!`);
      return {
        ...prev,
        lv: { ...prev.lv, [plantId]: levels },
        dup: { ...prev.dup, [plantId]: (prev.dup[plantId] || 0) - need },
      };
    });
  };

  const handleRecycleDup = (plantId: string, qty: number) => {
    setState((prev) => {
      const avail = prev.dup[plantId] || 0;
      const take = Math.min(avail, qty);
      if (take <= 0) return prev;
      const gain = TIERS[PLANTS[plantId].tier].recycleEssence * take;
      sfx('coin');
      notify(`Đã tách ${take} thẻ trùng ${PLANTS[plantId].n}, nhận +${gain} tinh chất cây.`);
      return {
        ...prev,
        essence: prev.essence + gain,
        dup: { ...prev.dup, [plantId]: avail - take },
      };
    });
  };

  // --- Crossbreeding Action ---
  const handleCrossbreed = (parentA: string, parentB: string) => {
    if (parentA === parentB || state.coin < 35 || state.water < 2) return;
    const outcome = performCrossbreed(state, parentA, parentB);
    setState(outcome.nextState);
    setLastBreed({
      resultId: outcome.resultId,
      isNew: outcome.isNew,
      isRecipe: outcome.isRecipe,
      bonusTraitUp: outcome.bonusTraitUp,
    });
    sfx(outcome.isRecipe ? 'pullMythic' : 'breed');
    notify(
      outcome.isRecipe
        ? `Lai tạo thành công giống đặc biệt: ${PLANTS[outcome.resultId].n}!`
        : `Lai giống ra ${PLANTS[outcome.resultId].n} (${outcome.isNew ? 'Thẻ mới!' : 'Thẻ trùng +1'}).`
    );
  };

  // --- Market Actions ---
  const handleSellCrop = (plantId: string, qty: number) => {
    setState((prev) => {
      const avail = prev.inv[plantId] || 0;
      const take = Math.min(avail, qty);
      if (take <= 0) return prev;
      const hot = getDailyHotCrops(prev.day);
      const unitPrice = getSellPrice(prev, plantId, hot);
      const coinGain = unitPrice * take;
      const tier = TIERS[PLANTS[plantId].tier];

      let bonusTickets = 0;
      for (let i = 0; i < take; i++) {
        if (Math.random() * 100 < tier.sellBonusDrop) bonusTickets++;
      }
      const essenceGain = Math.floor(take * (PLANTS[plantId].tier + 1));

      sfx('coin');
      notify(
        `Bán ${take} ${PLANTS[plantId].n}: +${coinGain} xu, +${take} mỗi nguyên liệu, +${essenceGain} tinh chất${
          bonusTickets > 0 ? `, rớt thêm ${bonusTickets} vé quay!` : '.'
        }`
      );
      return {
        ...prev,
        coin: prev.coin + coinGain,
        tk: prev.tk + bonusTickets,
        essence: prev.essence + essenceGain,
        inv: { ...prev.inv, [plantId]: avail - take },
        m: {
          co: prev.m.co + take,
          xuong: prev.m.xuong + take,
          chuoi: prev.m.chuoi + take,
        },
        done: { ...prev.done, sellCount: (prev.done.sellCount || 0) + take },
      };
    });
  };

  const handleFulfillOrder = (orderId: string) => {
    setState((prev) => {
      const ord = prev.orders.find((o) => o.id === orderId);
      if (!ord || ord.claimed) return prev;
      if (!ord.needs.every((n) => (prev.inv[n.id] || 0) >= n.qty)) return prev;

      let next: GameState = {
        ...prev,
        inv: { ...prev.inv },
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, claimed: true } : o)),
        done: { ...prev.done, sellCount: (prev.done.sellCount || 0) + 1 },
      };
      ord.needs.forEach((n) => {
        next.inv[n.id] = (next.inv[n.id] || 0) - n.qty;
      });
      Object.entries(ord.reward).forEach(([k, val]) => {
        next = addResource(next, k as ResourceKey, val || 0);
      });
      sfx('harvest');
      notify(`Đã giao đơn hàng cho ${ord.npc}!`);
      return next;
    });
  };

  // --- Shop Actions ---
  const handleBuyShopItem = (item: ShopItem) => {
    if (!hasEnoughCost(state, item.cost)) return;
    let next = { ...state };
    Object.entries(item.cost).forEach(([k, q]) => {
      next = addResource(next, k as ResourceKey, -(q || 0));
    });

    if (item.mysteryBox) {
      const { nextState, result } = openMysteryBox(next, item.mysteryBox);
      setState(nextState);
      setLastBoxResult(result);
      sfx(result.tier >= 4 ? 'pullMythic' : 'pullRare');
      notify(`Mở hộp nhận ${PLANTS[result.id].n} (${TIERS[result.tier].name})!`);
      return;
    }

    Object.entries(item.gain).forEach(([k, q]) => {
      next = addResource(next, k as ResourceKey, q || 0);
    });
    setState(next);
    sfx('coin');
    notify(`Trao đổi thành công: ${item.name}.`);
  };

  // --- Settings & Time Controls ---
  const handleToggleFast = () => {
    setState((prev) => {
      const nextFast = !prev.fast;
      if (!nextFast) {
        const delta = localGameHour() - prev.t;
        return {
          ...prev,
          fast: false,
          last: Date.now(),
          t: prev.t + delta,
          bags: prev.bags.map((b) => ({ ...b, ready: b.ready + delta })),
          plots: prev.plots.map((p) => (p ? { ...p, fed: p.fed + delta } : null)),
        };
      }
      return { ...prev, fast: true, last: Date.now() };
    });
    notify(!state.fast ? 'Đã bật chế độ thử nhanh (1 phút = 1 ngày).' : 'Đã quay về thời gian thực.');
  };

  const handleSkipHours = (hours: number) => {
    setState((prev) => advanceTick(prev, hours));
    sfx('click');
    notify(`Đã tua nhanh +${hours} giờ trong game.`);
  };

  const handleResetGame = () => {
    const fresh = createInitialState();
    setState(fresh);
    setLastGachaResults([]);
    setLastBoxResult(null);
    setLastBreed(null);
    setView('home');
    notify('Đã tạo lại khu vườn mới.');
  };

  // --- Weather & Sky Display ---
  const sky = getSkyMode(state.t);
  const weather = getWeatherAt(state.t);
  const weatherLabel = sky === 'night' && weather === 'nang' ? 'Trời quang' : WEATHER_INFO[weather].name;
  const hourNow = Math.floor(((state.t % 24) + 24) % 24);
  const WeatherIcon =
    sky === 'night'
      ? Moon
      : weather === 'mua'
        ? CloudRain
        : weather === 'may'
          ? Cloud
          : weather === 'gat'
            ? Flame
            : Sun;

  const topNavItems: Array<{ view: ViewKey; label: string }> = [
    { view: 'home', label: 'Trang chủ' },
    { view: 'garden', label: 'Khu vườn' },
    { view: 'gacha', label: 'Quay thẻ' },
    { view: 'book', label: 'Sổ cây' },
    { view: 'market', label: 'Chợ quê' },
  ];

  const mobileNavItems: Array<{ view: ViewKey; label: string; icon: React.ReactNode }> = [
    { view: 'home', label: 'Trang chủ', icon: <Home className="w-5 h-5" /> },
    { view: 'garden', label: 'Vườn', icon: <Sprout className="w-5 h-5" /> },
    { view: 'gacha', label: 'Quay thẻ', icon: <Sparkles className="w-5 h-5" /> },
    { view: 'book', label: 'Sổ cây', icon: <BookOpen className="w-5 h-5" /> },
    { view: 'market', label: 'Chợ', icon: <ShoppingBasket className="w-5 h-5" /> },
    { view: 'shop', label: 'Cửa hàng', icon: <Store className="w-5 h-5" /> },
  ];

  const isActiveNav = (target: ViewKey) =>
    view === target || (target === 'garden' && (view === 'plant' || view === 'seeds'));

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar: strict 3-zone contract on desktop */}
      <header className="sticky top-0 z-30 bg-[var(--paper)]/95 backdrop-blur-sm border-b border-[var(--line)]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-8">
          <button
            onClick={() => navigate('home')}
            className="font-display font-extrabold text-2xl tracking-tight text-[var(--green)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vườn Mầm
          </button>

          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {topNavItems.map((item) => (
              <button
                key={item.view}
                onClick={() => navigate(item.view)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                  isActiveNav(item.view)
                    ? 'text-[var(--ink)] border-[var(--green)]'
                    : 'text-[var(--mut)] border-transparent hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => navigate('shop')}
            className="btn-tactile px-4 py-1.5 rounded-xl bg-[var(--green)] text-white text-sm font-semibold shadow-[0_3px_0_var(--green-dark)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cửa hàng
          </button>
        </div>
      </header>

      {/* Clean Unboxed Resource Bar */}
      <div className="bg-[var(--paper-alt)]/75 border-b border-[var(--line)]">
        <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-xs sm:text-sm font-semibold tabular-nums">
          <div className="flex items-center gap-1.5 text-[var(--ink)]">
            <WeatherIcon className="w-4 h-4 text-[var(--wood)] shrink-0" />
            <span>{hourNow}:00</span>
            <span className="text-[var(--mut)] font-normal">·</span>
            <span>{weatherLabel}</span>
            {state.fast && (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">· Nhanh</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--ink)]">
            <span className="inline-flex items-center gap-1" title="Giọt nước">
              <DropIcon className="w-4 h-4" />
              {state.water}
            </span>
            <span className="inline-flex items-center gap-1" title="Xu">
              <CoinIcon className="w-4 h-4" />
              {state.coin}
            </span>
            <span className="inline-flex items-center gap-1" title="Vé quay">
              <TicketIcon className="w-4 h-4" />
              {state.tk}
            </span>
            <span className="inline-flex items-center gap-1" title="Tinh chất cây">
              <EssenceIcon className="w-4 h-4" />
              {state.essence}
            </span>
            <span className="hidden sm:inline-flex items-center gap-2.5 pl-3 border-l border-[var(--line)] text-[var(--mut)]">
              <span className="inline-flex items-center gap-1" title="Cỏ vụn (N)">
                <GrassIcon className="w-4 h-4" />
                {state.m.co}
              </span>
              <span className="inline-flex items-center gap-1" title="Bột xương (P)">
                <BoneIcon className="w-4 h-4" />
                {state.m.xuong}
              </span>
              <span className="inline-flex items-center gap-1" title="Vỏ chuối (K)">
                <BananaIcon className="w-4 h-4" />
                {state.m.chuoi}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 pb-24 md:pb-12 space-y-4">
        {/* Live Toast Status Message */}
        <div className="min-h-[30px] flex items-center justify-center" role="status" aria-live="polite">
          {toast && (
            <div className="toast-in px-4 py-1.5 rounded-xl bg-[var(--ink)] text-[var(--paper)] text-xs sm:text-sm font-semibold shadow-md text-center">
              {toast}
            </div>
          )}
        </div>

        {view === 'home' && (
          <HomeView
            state={state}
            onNavigate={navigate}
            onClaimCheckin={handleClaimCheckin}
          />
        )}

        {view === 'garden' && (
          <GardenView
            state={state}
            onSelectPlot={(idx) => {
              setSelectedPlot(idx);
              navigate('plant');
            }}
            onPickSeed={(idx) => {
              setSelectedPlot(idx);
              navigate('seeds');
            }}
            onWaterAll={handleWaterAll}
            onHarvestAll={handleHarvestAll}
            onUnlockPlot={handleUnlockPlot}
          />
        )}

        {view === 'seeds' && (
          <SeedPickerView
            state={state}
            plotIndex={selectedPlot}
            onSow={handleSow}
            onBack={() => navigate('garden')}
          />
        )}

        {view === 'plant' && (
          <PlantCareView
            state={state}
            plotIndex={selectedPlot}
            onBack={() => navigate('garden')}
            onWater={handleWaterPlot}
            onHarvest={handleHarvestPlot}
            onPull={handlePullPlot}
            onFeedBag={handleFeedBag}
            onFeedUniversal={handleFeedUniversal}
            onUseBoost={handleUseBoost}
            onGoMix={() => navigate('mix')}
          />
        )}

        {view === 'task' && (
          <TasksView
            state={state}
            onClaimCheckin={handleClaimCheckin}
            onAnswerQuiz={handleAnswerQuiz}
            onCompleteBugs={handleCompleteBugs}
            onCompleteWeeds={handleCompleteWeeds}
            onDrawWell={handleDrawWell}
            onClaimMilestone={handleClaimMilestone}
          />
        )}

        {view === 'puzzle' && (
          <PuzzlesView
            state={state}
            onWinMemory={handleWinMemory}
            onAnswerRiddle={handleAnswerRiddle}
            onAnswerNpk={handleAnswerNpk}
          />
        )}

        {view === 'mix' && (
          <MixView
            state={state}
            onCompost={handleCompost}
            onSpeedUpBag={handleSpeedUpBag}
            onDiscardBag={handleDiscardBag}
          />
        )}

        {view === 'gacha' && (
          <GachaView
            state={state}
            lastResults={lastGachaResults}
            onRoll={handleRollGacha}
            onNavigate={navigate}
          />
        )}

        {view === 'book' && (
          <BookView
            state={state}
            onUpgradeTrait={handleUpgradeTrait}
            onRecycleDup={handleRecycleDup}
            onQuickSow={handleQuickSowFromBook}
          />
        )}

        {view === 'gene' && (
          <GeneLabView
            state={state}
            lastBreed={lastBreed}
            onBreed={handleCrossbreed}
          />
        )}

        {view === 'market' && (
          <MarketView
            state={state}
            onSell={handleSellCrop}
            onFulfillOrder={handleFulfillOrder}
            onNavigate={navigate}
          />
        )}

        {view === 'shop' && (
          <ShopView
            state={state}
            lastBoxResult={lastBoxResult}
            onBuy={handleBuyShopItem}
            onClearBoxResult={() => setLastBoxResult(null)}
          />
        )}

        {view === 'help' && (
          <HelpView
            state={state}
            onToggleFast={handleToggleFast}
            onSkipHours={handleSkipHours}
            onToggleTheme={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            onToggleSound={() => setState((prev) => ({ ...prev, sound: !prev.sound }))}
            onResetGame={handleResetGame}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Menu dưới"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--wood)] border-t-4 border-[var(--wood-dark)] px-1.5 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] flex items-center justify-around gap-1"
      >
        {mobileNavItems.map((item) => {
          const active = isActiveNav(item.view);
          return (
            <button
              key={item.view}
              onClick={() => navigate(item.view)}
              className={`flex-1 min-w-0 py-1 px-0.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                active ? 'bg-[var(--paper)] text-[var(--ink)]' : 'text-amber-50/90'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
