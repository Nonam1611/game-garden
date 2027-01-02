import type { GameState } from './types';

/** Strip transient/large history fields so Firestore document stays compact */
export function buildCompactSave(state: GameState): Record<string, unknown> {
  const compact = {
    version: state.version,
    t: state.t,
    last: state.last,
    fast: state.fast,
    water: state.water,
    coin: state.coin,
    tk: state.tk,
    essence: state.essence,
    universal: state.universal,
    boost: state.boost,
    m: state.m,
    bags: state.bags.slice(0, 20),
    plots: state.plots,
    done: state.done,
    weekly: state.weekly,
    week: state.week,
    stats: state.stats,
    achClaimed: state.achClaimed,
    books: state.books,
    helpers: state.helpers,
    autoWaterActive: state.autoWaterActive,
    afk: state.afk,
    day: state.day,
    streak: state.streak,
    lastCheckinDay: state.lastCheckinDay,
    got: state.got,
    lv: state.lv,
    dup: state.dup,
    inv: state.inv,
    pityRare: state.pityRare,
    pityEpic: state.pityEpic,
    pityLeg: state.pityLeg,
    totalPulls: state.totalPulls,
    pullHistory: state.pullHistory.slice(0, 15),
    orders: state.orders,
    ordersDay: state.ordersDay,
    discoveredRecipes: state.discoveredRecipes,
    breedHistory: state.breedHistory.slice(0, 10),
    puzzleStreak: state.puzzleStreak,
    sound: state.sound,
    theme: state.theme,
    mutationItems: state.mutationItems,
    specimens: (() => {
      const all = state.specimens || [];
      const auctionId = state.exhibition?.auction?.specimenId;
      const legacyIds = new Set((state.legacyPlants || []).map((l) => l.specimenId).filter(Boolean));
      const listedIds = new Set((state.seedListings || []).map((l) => l.specimen?.id).filter(Boolean));
      const pinned = all.filter(
        (s) => s.inAuction || s.listed || s.isLegacy || s.id === auctionId || legacyIds.has(s.id) || listedIds.has(s.id)
      );
      const pinnedIds = new Set(pinned.map((s) => s.id));
      const rest = all.filter((s) => !pinnedIds.has(s.id));
      return [...pinned, ...rest].slice(0, 30);
    })(),
    geneExtracts: (state.geneExtracts || []).slice(0, 24),
    seedListings: (state.seedListings || []).slice(0, 12),
    legacyPlants: (state.legacyPlants || []).slice(0, 12),
    restorationDone: state.restorationDone || [],
    shards: state.shards || {},
    breakthrough: state.breakthrough || {},
    evolution: state.evolution || {},
    specialTraits: state.specialTraits || {},
    specialMats: state.specialMats,
    fertilizers: state.fertilizers,
    plantLv: state.plantLv || {},
    battleDeck: (state.battleDeck || []).slice(0, 3),
    skillMats: state.skillMats,
    skillLv: state.skillLv || {},
    exhibition: {
      day: state.exhibition.day,
      themeId: state.exhibition.themeId,
      enteredToday: state.exhibition.enteredToday,
      lastEntries: [],
      lastRank: state.exhibition.lastRank,
      trophies: state.exhibition.trophies,
      auction: state.exhibition.auction ?? null,
    },
    npcSeedOffers: state.npcSeedOffers,
    seedShopDay: state.seedShopDay,
    eco: state.eco
      ? {
          ...state.eco,
          logs: (state.eco.logs || []).slice(0, 12),
          living: state.eco.living
            ? {
                ...state.eco.living,
                logs: (state.eco.living.logs || []).slice(0, 10),
                eventHistory: (state.eco.living.eventHistory || []).slice(0, 8),
              }
            : undefined,
          world: state.eco.world
            ? {
                ...state.eco.world,
                regions: Object.fromEntries(
                  Object.entries(state.eco.world.regions).map(([rid, r]) => [
                    rid,
                    {
                      ...r,
                      journal: (r.journal || []).slice(0, 8),
                      garden: r.garden
                        ? {
                            ...r.garden,
                            living: {
                              ...r.garden.living,
                              logs: (r.garden.living.logs || []).slice(0, 6),
                              eventHistory: (r.garden.living.eventHistory || []).slice(0, 6),
                            },
                          }
                        : undefined,
                    },
                  ])
                ),
              }
            : undefined,
          research: state.eco.research
            ? {
                ...state.eco.research,
                experimentHistory: (state.eco.research.experimentHistory || []).slice(0, 10),
                journal: (state.eco.research.journal || []).slice(0, 12),
              }
            : undefined,
          genetics: state.eco.genetics
            ? {
                ...state.eco.genetics,
                breedingLines: (state.eco.genetics.breedingLines || []).slice(0, 16),
                seedBank: (state.eco.genetics.seedBank || []).slice(0, 24),
                simulations: (state.eco.genetics.simulations || []).slice(0, 12),
              }
            : undefined,
        }
      : undefined,
  };
  // Firestore từ chối giá trị undefined (vd. exhibition.lastRank khi chưa dự thi)
  return JSON.parse(JSON.stringify(compact)) as Record<string, unknown>;
}
