import React, { useMemo, useState } from 'react';
import { BookOpen, Dna, FlaskConical, GitBranch, Sparkles, TestTube2 } from 'lucide-react';
import {
  BREED_COST,
  BREED_RECIPES,
  LEAF_TINT_PRESETS,
  MUTATION_ITEM_KEYS,
  MUTATIONS,
  PLANTS,
  RESOURCE_NAMES,
  TIERS,
  TRAITS,
} from '../game/data';
import {
  findRecipeForParents,
  getMutationEnvironment,
  getPollinatorBonus,
  getTraitLevels,
} from '../game/engine';
import type {
  BreedingLineRecord,
  GameState,
  GeneExtract,
  GeneticSimulationRecord,
  MutationItemKey,
  MutationKey,
  PlantSpecimen,
  SeedBankEntry,
  ViewKey,
} from '../game/types';
import { CoinIcon, DropIcon, EssenceIcon, ResourceIcon } from './Icons';
import { PlantArt } from './SceneFrame';
import { GeneticsResearchPanel } from './GeneticsResearchPanel';

interface GeneLabViewProps {
  state: GameState;
  breederName: string;
  lastBreed: {
    resultId: string;
    isNew: boolean;
    isRecipe: boolean;
    bonusTraitUp?: number;
    mutation?: MutationKey;
    specimen?: PlantSpecimen;
  } | null;
  onBreed: (
    parentA: string,
    parentB: string,
    options?: {
      parentASpecimenId?: string;
      parentBSpecimenId?: string;
      mutationItem?: MutationItemKey | null;
    }
  ) => void;
  onExtractGene: (payload: {
    sourceSpecies: string;
    kind: GeneExtract['kind'];
    traitIdx?: number;
    mutation?: MutationKey;
    leafHue?: number;
    power: number;
  }) => void;
  onGraftGene: (extractId: string, targetSpecimenId: string) => void;
  onSaveBreedingLine?: (line: BreedingLineRecord) => void;
  onAddSeedBank?: (entry: SeedBankEntry) => void;
  onRemoveSeedBank?: (entryId: string) => void;
  onRecordSimulation?: (sim: GeneticSimulationRecord) => void;
  onClaimConservation?: (missionId: string) => void;
  onNavigate?: (view: ViewKey) => void;
}

type LabTab = 'breed' | 'graft' | 'tree' | 'p5';

const EXTRACT_COST = { coin: 40, essence: 12 };
const GRAFT_COST = { coin: 30, essence: 8 };

export const GeneLabView: React.FC<GeneLabViewProps> = ({
  state,
  breederName,
  lastBreed,
  onBreed,
  onExtractGene,
  onGraftGene,
  onSaveBreedingLine,
  onAddSeedBank,
  onRemoveSeedBank,
  onRecordSimulation,
  onClaimConservation,
  onNavigate,
}) => {
  const [tab, setTab] = useState<LabTab>('breed');

  const ownedIds = useMemo(
    () =>
      Object.keys(state.lv).sort(
        (a, b) => PLANTS[b].tier - PLANTS[a].tier || PLANTS[a].n.localeCompare(PLANTS[b].n, 'vi')
      ),
    [state.lv]
  );

  const specimens = state.specimens || [];
  const activeSpecs = specimens.filter((s) => PLANTS[s.speciesId]);

  // Breeding controls
  const [parentAKey, setParentAKey] = useState<string>(`sp:${ownedIds[0] || 'raumuong'}`);
  const [parentBKey, setParentBKey] = useState<string>(`sp:${ownedIds[1] || ownedIds[0] || 'cachua'}`);
  const [selectedItem, setSelectedItem] = useState<MutationItemKey | 'none'>('none');

  // Extraction & Grafting controls
  const [extractMode, setExtractMode] = useState<GeneExtract['kind']>('trait');
  const [extractSourceSpecId, setExtractSourceSpecId] = useState<string>(activeSpecs[0]?.id || '');
  const [extractSourceSpecies, setExtractSourceSpecies] = useState<string>(ownedIds[0] || 'raumuong');
  const [extractTraitIdx, setExtractTraitIdx] = useState<number>(0);
  const [extractLeafHue, setExtractLeafHue] = useState<number>(LEAF_TINT_PRESETS[1].hue);
  const [targetSpecId, setTargetSpecId] = useState<string>(activeSpecs[0]?.id || '');

  // Genealogy tree controls
  const [selectedTreeId, setSelectedTreeId] = useState<string>(activeSpecs[0]?.id || '');
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null);

  const resolveParent = (key: string): { speciesId: string; specimen?: PlantSpecimen } => {
    if (key.startsWith('spec:')) {
      const sp = specimens.find((s) => s.id === key.slice(5));
      if (sp && PLANTS[sp.speciesId]) return { speciesId: sp.speciesId, specimen: sp };
    }
    const id = key.startsWith('sp:') ? key.slice(3) : key;
    return { speciesId: PLANTS[id] ? id : ownedIds[0] || 'raumuong' };
  };

  const pA = resolveParent(parentAKey);
  const pB = resolveParent(parentBKey);
  const lvA = pA.specimen ? pA.specimen.traits : getTraitLevels(state, pA.speciesId);
  const lvB = pB.specimen ? pB.specimen.traits : getTraitLevels(state, pB.speciesId);
  const matchingRecipe = pA.speciesId !== pB.speciesId ? findRecipeForParents(pA.speciesId, pB.speciesId) : undefined;
  const isDiscovered = matchingRecipe && state.discoveredRecipes.includes(matchingRecipe.id);
  const canAffordBreed = state.coin >= BREED_COST.coin && state.water >= BREED_COST.water;
  const env = getMutationEnvironment(state.t);
  const pollinator = getPollinatorBonus(state);

  const activeMutItem: MutationItemKey | null =
    selectedItem !== 'none' && (state.mutationItems?.[selectedItem] || 0) > 0 ? selectedItem : null;

  const estimatedMutChance = activeMutItem
    ? Math.min(98, 72 + Math.min(30, pollinator.mutationPct))
    : env.naturalMutation !== 'none'
      ? Math.min(85, env.naturalChancePct + pollinator.mutationPct)
      : pA.specimen?.mutation !== 'none' || pB.specimen?.mutation !== 'none'
        ? Math.min(70, 28 + Math.round(pollinator.mutationPct * 0.6))
        : 0;

  const treeRoot =
    activeSpecs.find((s) => s.id === selectedTreeId) || activeSpecs[0] || null;

  const findSpecimen = (id?: string) => (id ? specimens.find((s) => s.id === id) : undefined);
  const nodeParentA = treeRoot ? findSpecimen(treeRoot.parentAId) : undefined;
  const nodeParentB = treeRoot ? findSpecimen(treeRoot.parentBId) : undefined;
  const nodeGPAA = nodeParentA ? findSpecimen(nodeParentA.parentAId) : undefined;
  const nodeGPAB = nodeParentA ? findSpecimen(nodeParentA.parentBId) : undefined;
  const nodeGPBA = nodeParentB ? findSpecimen(nodeParentB.parentAId) : undefined;
  const nodeGPBB = nodeParentB ? findSpecimen(nodeParentB.parentBId) : undefined;

  const inspectedSpec = inspectedNodeId ? findSpecimen(inspectedNodeId) || treeRoot : treeRoot;

  const sourceMutSpec = activeSpecs.find((s) => s.id === extractSourceSpecId && s.mutation !== 'none');
  const canExtract =
    state.coin >= EXTRACT_COST.coin &&
    state.essence >= EXTRACT_COST.essence &&
    (extractMode !== 'mutation' || Boolean(sourceMutSpec));
  const safeTargetSpecId = activeSpecs.some((s) => s.id === targetSpecId)
    ? targetSpecId
    : activeSpecs[0]?.id || '';

  const renderParentSelect = (label: string, value: string, onChange: (val: string) => void) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
    >
      <optgroup label="Loài đã sở hữu">
        {ownedIds.map((id) => (
          <option key={`sp:${id}`} value={`sp:${id}`}>
            {PLANTS[id].n} ({TIERS[PLANTS[id].tier].name})
          </option>
        ))}
      </optgroup>
      {activeSpecs.length > 0 && (
        <optgroup label="Cá thể lai tạo (F1–Fn)">
          {activeSpecs.map((s) => (
            <option key={`spec:${s.id}`} value={`spec:${s.id}`}>
              {s.nickname} · {MUTATIONS[s.mutation].name} · Thuần {s.purity}%
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Phòng di truyền &amp; Lai giống</h2>
          <p className="text-sm text-[var(--mut)]">
            Săn đột biến ngoại cảnh, chiết xuất đoạn gen quý và theo dõi cây gia phả từ F1 đến Fn.
          </p>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('guide')}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-bold text-[var(--ink)] shadow-[0_2px_0_var(--line)] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[var(--green)]" />
            Sổ tay chăm sóc
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-xl w-fit">
        {[
          { key: 'breed' as LabTab, label: 'Lai tạo & Đột biến', icon: <Dna className="w-4 h-4" /> },
          { key: 'graft' as LabTab, label: `Chiết xuất & Cấy ghép (${state.geneExtracts?.length || 0})`, icon: <TestTube2 className="w-4 h-4" /> },
          { key: 'tree' as LabTab, label: `Cây gia phả (${activeSpecs.length})`, icon: <GitBranch className="w-4 h-4" /> },
          { key: 'p5' as LabTab, label: 'Nghiên cứu di truyền', icon: <FlaskConical className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.key
                ? 'bg-purple-600 text-white'
                : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CROSSBREEDING & ENVIRONMENTAL MUTATIONS */}
      {tab === 'breed' && (
        <div className="space-y-6">
          {/* Environment & Pollinator Strip */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[var(--mut)]">Môi trường thụ phấn hiện tại</div>
              <div className="font-display font-bold text-lg text-[var(--ink)]">
                {env.label}
                {env.naturalMutation !== 'none' && (
                  <span style={{ color: MUTATIONS[env.naturalMutation].color }}>
                    {' '}· Cơ hội {MUTATIONS[env.naturalMutation].name}
                  </span>
                )}
              </div>
              <div className="text-xs text-[var(--mut)]">
                {env.naturalMutation !== 'none'
                  ? MUTATIONS[env.naturalMutation].desc
                  : 'Đêm Trăng Tròn kích hoạt Phát sáng, Mưa Bão kích hoạt Pha lê, Nắng Gắt kích hoạt Cổ đại — hoặc dùng vật phẩm bên dưới.'}
              </div>
            </div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums space-y-0.5 text-right">
              <div>Hỗ trợ ong &amp; bướm: +{pollinator.mutationPct}% đột biến</div>
              <div>Kế thừa gen trội: +{pollinator.inheritPct}% · Lai bởi: {breederName}</div>
            </div>
          </section>

          {/* Crossbreeding Workbench */}
          <section className="rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_6px_0_var(--wood-dark)] p-5 space-y-5">
            <div className="grid gap-5 md:grid-cols-11 items-center">
              {/* Parent A */}
              <div className="md:col-span-4 space-y-2.5">
                <label className="text-xs font-semibold text-[var(--mut)] block">Cây bố / mẹ 1</label>
                {renderParentSelect('Chọn cây bố mẹ 1', parentAKey, setParentAKey)}
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-col items-center gap-1">
                  <div className="w-full h-32">
                    <PlantArt
                      id={pA.speciesId}
                      mutation={pA.specimen?.mutation}
                      leafHue={pA.specimen?.leafHue}
                      className="w-full h-32"
                    />
                  </div>
                  <div className="text-xs text-[var(--mut)] tabular-nums text-center">
                    {pA.specimen ? `F${pA.specimen.generation} · ${MUTATIONS[pA.specimen.mutation].name} · ` : ''}
                    {lvA.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
                  </div>
                </div>
              </div>

              {/* Center Combine Controls */}
              <div className="md:col-span-3 flex flex-col items-center justify-center text-center gap-2.5 py-2">
                <div className="w-12 h-12 rounded-2xl bg-purple-600/15 text-purple-700 dark:text-purple-300 flex items-center justify-center">
                  <Dna className="w-6 h-6" />
                </div>

                {matchingRecipe ? (
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {isDiscovered
                      ? `Công thức chuẩn: ${PLANTS[matchingRecipe.resultId].n}`
                      : 'Cặp gen có công thức ẩn!'}
                  </div>
                ) : (
                  <div className="text-xs text-[var(--mut)] tabular-nums">
                    Bậc dự kiến: ~{TIERS[Math.round((PLANTS[pA.speciesId].tier + PLANTS[pB.speciesId].tier) / 2)].name}
                  </div>
                )}

                {/* Optional Mutation Activator */}
                <div className="w-full space-y-1 text-left">
                  <label className="text-[11px] font-semibold text-[var(--mut)] block text-center">
                    Chất kích hoạt đột biến (tùy chọn)
                  </label>
                  <select
                    aria-label="Chọn vật phẩm đột biến"
                    value={selectedItem}
                    onChange={(e) => setSelectedItem(e.target.value as MutationItemKey | 'none')}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)]"
                  >
                    <option value="none">Không dùng (theo thời tiết)</option>
                    {MUTATION_ITEM_KEYS.map((ik) => (
                      <option key={ik} value={ik} disabled={(state.mutationItems?.[ik] || 0) <= 0}>
                        {RESOURCE_NAMES[ik]} (có {state.mutationItems?.[ik] || 0})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-xs font-semibold text-[var(--ink)] tabular-nums">
                  Tỷ lệ biến thể hiếm: <span className="text-purple-700 dark:text-purple-300">{estimatedMutChance}%</span>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-[var(--ink)] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <CoinIcon className="w-4 h-4" />
                    {BREED_COST.coin}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <DropIcon className="w-4 h-4" />
                    {BREED_COST.water}
                  </span>
                </div>
                <button
                  onClick={() =>
                    onBreed(pA.speciesId, pB.speciesId, {
                      parentASpecimenId: pA.specimen?.id,
                      parentBSpecimenId: pB.specimen?.id,
                      mutationItem: activeMutItem,
                    })
                  }
                  disabled={!canAffordBreed || pA.speciesId === pB.speciesId}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold shadow-[0_4px_0_#581c87] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Lai giống ngay
                </button>
                {pA.speciesId === pB.speciesId && (
                  <span className="text-[11px] text-rose-600">Hãy chọn 2 loài khác nhau</span>
                )}
              </div>

              {/* Parent B */}
              <div className="md:col-span-4 space-y-2.5">
                <label className="text-xs font-semibold text-[var(--mut)] block">Cây bố / mẹ 2</label>
                {renderParentSelect('Chọn cây bố mẹ 2', parentBKey, setParentBKey)}
                <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex flex-col items-center gap-1">
                  <div className="w-full h-32">
                    <PlantArt
                      id={pB.speciesId}
                      mutation={pB.specimen?.mutation}
                      leafHue={pB.specimen?.leafHue}
                      className="w-full h-32"
                    />
                  </div>
                  <div className="text-xs text-[var(--mut)] tabular-nums text-center">
                    {pB.specimen ? `F${pB.specimen.generation} · ${MUTATIONS[pB.specimen.mutation].name} · ` : ''}
                    {lvB.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
                  </div>
                </div>
              </div>
            </div>

            {/* Last Breed Result */}
            {lastBreed && (
              <div className="pop-bounce rounded-xl bg-[var(--paper-alt)] border-2 border-purple-500/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-24 h-24 shrink-0">
                    <PlantArt
                      id={lastBreed.resultId}
                      mutation={lastBreed.mutation}
                      leafHue={lastBreed.specimen?.leafHue}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="text-center sm:text-left space-y-1">
                    <div className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                      {lastBreed.isRecipe ? 'Lai tạo công thức đặc biệt!' : 'Kết quả lai giống'}
                      {lastBreed.specimen ? ` · Thế hệ F${lastBreed.specimen.generation}` : ''}
                    </div>
                    <div className="text-xl font-extrabold font-display text-[var(--ink)]">
                      {PLANTS[lastBreed.resultId].n}{' '}
                      {lastBreed.mutation && lastBreed.mutation !== 'none' && (
                        <span style={{ color: MUTATIONS[lastBreed.mutation].color }}>
                          · {MUTATIONS[lastBreed.mutation].name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--mut)] tabular-nums">
                      {lastBreed.isNew ? 'Đã mở khóa thẻ cây mới trong Sổ cây!' : `Nhận +${lastBreed.isRecipe ? 2 : 1} thẻ trùng.`}{' '}
                      {lastBreed.specimen &&
                        `Thuần chủng ${lastBreed.specimen.purity}% · Độ đột biến ${lastBreed.specimen.mutationRate}% · Lai bởi ${lastBreed.specimen.breederName}.`}
                    </p>
                  </div>
                </div>
                {lastBreed.specimen && (
                  <button
                    onClick={() => {
                      setSelectedTreeId(lastBreed.specimen!.id);
                      setTab('tree');
                    }}
                    className="btn-tactile px-4 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-bold text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Xem gia phả
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Mutation Item Inventory Quick Strip */}
          <section className="grid gap-3 sm:grid-cols-3">
            {MUTATION_ITEM_KEYS.map((ik) => {
              const targetMut: MutationKey =
                ik === 'moon_dust' ? 'luminous' : ik === 'crystal_dew' ? 'crystal' : 'ancient';
              return (
                <div
                  key={ik}
                  className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <ResourceIcon type={ik} className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="font-display font-bold text-sm text-[var(--ink)]">{RESOURCE_NAMES[ik]}</div>
                      <div className="text-xs text-[var(--mut)]">
                        Mở khóa {MUTATIONS[targetMut].name} ({MUTATIONS[targetMut].envLabel})
                      </div>
                    </div>
                  </div>
                  <div className="text-lg font-extrabold font-display text-[var(--ink)] tabular-nums">
                    {state.mutationItems?.[ik] || 0}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Discovery Journal */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold text-[var(--ink)]">
                Sổ công thức lai ({state.discoveredRecipes.length}/{BREED_RECIPES.length})
              </h3>
              <span className="text-xs text-[var(--mut)]">
                Đúng công thức nhận +15 tinh chất và 2 thẻ trùng (nếu đã có)
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BREED_RECIPES.map((rc) => {
                const found = state.discoveredRecipes.includes(rc.id);
                const hasBoth = Boolean(state.lv[rc.parentA] && state.lv[rc.parentB]);
                return (
                  <div
                    key={rc.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2 ${
                      found
                        ? 'bg-[var(--paper)] border-emerald-500/45'
                        : 'bg-[var(--paper)] border-[var(--line)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[var(--ink)]">
                        {found ? PLANTS[rc.resultId].n : 'Giống lai bí ẩn'}
                      </span>
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: TIERS[PLANTS[rc.resultId].tier].color }}
                      >
                        {TIERS[PLANTS[rc.resultId].tier].name}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--mut)]">
                      {found ? `${PLANTS[rc.parentA].n} + ${PLANTS[rc.parentB].n}` : `Gợi ý: ${rc.hint}`}
                    </p>
                    {hasBoth && !found && (
                      <button
                        onClick={() => {
                          setParentAKey(`sp:${rc.parentA}`);
                          setParentBKey(`sp:${rc.parentB}`);
                        }}
                        className="text-xs font-semibold text-purple-700 dark:text-purple-300 text-left hover:underline cursor-pointer"
                      >
                        Điền cặp bố mẹ này
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: GENE EXTRACTION & GRAFTING */}
      {tab === 'graft' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* Extraction Workbench */}
          <section className="lg:col-span-6 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-purple-600" />
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">1. Chiết xuất đoạn gen</h3>
            </div>
            <p className="text-xs text-[var(--mut)]">
              Trích xuất gen tăng trưởng, kháng bệnh, biến thể đột biến hoặc sắc lá thành Ống gen để cấy sang cây khác.
            </p>

            <div className="flex flex-wrap gap-1.5 p-1 bg-[var(--paper-alt)] border border-[var(--line)] rounded-xl">
              {[
                { id: 'trait' as const, label: 'Gen đặc tính (8 loại)' },
                { id: 'mutation' as const, label: 'Gen đột biến' },
                { id: 'leaf_tint' as const, label: 'Gen đổi màu lá' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setExtractMode(m.id)}
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    extractMode === m.id ? 'bg-purple-600 text-white' : 'text-[var(--mut)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {extractMode === 'trait' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--mut)] block mb-1">Cây nguồn</label>
                  <select
                    value={extractSourceSpecies}
                    onChange={(e) => setExtractSourceSpecies(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                  >
                    {ownedIds.map((id) => (
                      <option key={id} value={id}>
                        {PLANTS[id].n} ({TIERS[PLANTS[id].tier].name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--mut)] block mb-1">Đoạn gen trích xuất</label>
                  <select
                    value={extractTraitIdx}
                    onChange={(e) => setExtractTraitIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                  >
                    {TRAITS.map((tr) => {
                      const lv = getTraitLevels(state, extractSourceSpecies)[tr.index];
                      return (
                        <option key={tr.index} value={tr.index}>
                          {tr.name} ({tr.code}) — hiện cấp {lv}/5
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            )}

            {extractMode === 'mutation' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--mut)] block">Chọn cá thể có đột biến</label>
                {activeSpecs.filter((s) => s.mutation !== 'none').length === 0 ? (
                  <p className="text-xs text-[var(--mut)] rounded-xl bg-[var(--paper-alt)] p-3 border border-[var(--line)]">
                    Chưa có cá thể đột biến nào. Hãy lai tạo vào Đêm Trăng Tròn, Mưa Bão hoặc dùng Bụi Trăng / Tinh Thể Sương trước nhé.
                  </p>
                ) : (
                  <select
                    value={extractSourceSpecId}
                    onChange={(e) => setExtractSourceSpecId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                  >
                    {activeSpecs
                      .filter((s) => s.mutation !== 'none')
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nickname} · {MUTATIONS[s.mutation].name}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            )}

            {extractMode === 'leaf_tint' && (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[var(--mut)]">Chọn sắc lá cần tổng hợp</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {LEAF_TINT_PRESETS.filter((p) => p.hue !== 0).map((preset) => (
                    <button
                      key={preset.hue}
                      onClick={() => setExtractLeafHue(preset.hue)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                        extractLeafHue === preset.hue
                          ? 'border-purple-600 bg-purple-600/10 text-[var(--ink)]'
                          : 'border-[var(--line)] bg-[var(--paper-alt)] text-[var(--mut)]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.swatch }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <CoinIcon className="w-4 h-4" />
                  {EXTRACT_COST.coin} xu
                </span>
                <span className="inline-flex items-center gap-1">
                  <EssenceIcon className="w-4 h-4" />
                  {EXTRACT_COST.essence} tinh chất
                </span>
              </span>
              <button
                onClick={() => {
                  if (extractMode === 'trait') {
                    const lv = getTraitLevels(state, extractSourceSpecies)[extractTraitIdx];
                    onExtractGene({
                      sourceSpecies: extractSourceSpecies,
                      kind: 'trait',
                      traitIdx: extractTraitIdx,
                      power: Math.max(1, lv),
                    });
                  } else if (extractMode === 'mutation' && sourceMutSpec) {
                    onExtractGene({
                      sourceSpecies: sourceMutSpec.speciesId,
                      kind: 'mutation',
                      mutation: sourceMutSpec.mutation,
                      power: 1,
                    });
                  } else if (extractMode === 'leaf_tint') {
                    onExtractGene({
                      sourceSpecies: extractSourceSpecies,
                      kind: 'leaf_tint',
                      leafHue: extractLeafHue,
                      power: 1,
                    });
                  }
                }}
                disabled={!canExtract}
                className="btn-tactile px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shadow-[0_3px_0_#581c87] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Chiết xuất ống gen
              </button>
            </div>
          </section>

          {/* Grafting Bench & Extract Inventory */}
          <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_3px_0_var(--line)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <TestTube2 className="w-5 h-5 text-emerald-600" />
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">2. Cấy ghép vào cá thể đích</h3>
            </div>

            {activeSpecs.length === 0 ? (
              <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-5 text-xs text-[var(--mut)] space-y-2">
                <p>Hãy thực hiện ít nhất 1 lần lai giống ở tab đầu tiên để tạo ra cá thể F1 trước khi cấy ghép gen.</p>
                <button
                  onClick={() => setTab('breed')}
                  className="text-purple-700 dark:text-purple-300 font-bold hover:underline cursor-pointer"
                >
                  Qua tab Lai tạo &amp; Đột biến →
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-xs font-semibold text-[var(--mut)] block mb-1">Cá thể nhận gen</label>
                  <select
                    value={safeTargetSpecId}
                    onChange={(e) => setTargetSpecId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
                  >
                    {activeSpecs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nickname} · {MUTATIONS[s.mutation].name} · Thuần {s.purity}%
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-xs text-[var(--mut)] tabular-nums">
                  Chi phí cấy: {GRAFT_COST.coin} xu · {GRAFT_COST.essence} tinh chất · Tỷ lệ thành công:{' '}
                  <strong className="text-[var(--ink)]">{Math.min(96, 76 + pollinator.inheritPct)}%</strong>
                </div>

                <div className="space-y-2">
                  {(state.geneExtracts || []).length === 0 ? (
                    <p className="text-xs text-[var(--mut)] rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-4 text-center">
                      Kho Ống gen đang trống. Hãy chiết xuất một đoạn gen ở khung bên trái.
                    </p>
                  ) : (
                    state.geneExtracts.map((ext) => {
                      const desc =
                        ext.kind === 'trait' && ext.traitIdx !== undefined
                          ? `Gen ${TRAITS[ext.traitIdx].name} (+1 cấp)`
                          : ext.kind === 'mutation' && ext.mutation
                            ? `Biến thể ${MUTATIONS[ext.mutation].name}`
                            : `Sắc lá ${LEAF_TINT_PRESETS.find((p) => p.hue === ext.leafHue)?.label || 'Tùy biến'}`;
                      return (
                        <div
                          key={ext.id}
                          className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-display font-bold text-sm text-[var(--ink)]">{desc}</div>
                            <div className="text-[11px] text-[var(--mut)]">Từ nguồn: {ext.sourceName}</div>
                          </div>
                          <button
                            onClick={() => onGraftGene(ext.id, safeTargetSpecId)}
                            disabled={state.coin < GRAFT_COST.coin || state.essence < GRAFT_COST.essence}
                            className="btn-tactile px-3 py-1.5 rounded-xl bg-[var(--green)] text-white text-xs font-bold shadow-[0_2px_0_var(--green-dark)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                          >
                            Cấy ngay
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: GENEALOGY TREE (F1 -> Fn) */}
      {tab === 'tree' && (
        <div className="space-y-4">
          {!treeRoot ? (
            <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-8 text-center space-y-3">
              <p className="text-sm text-[var(--mut)]">
                Chưa có cá thể lai tạo nào để dựng Cây gia phả. Hãy lai 2 loài cây ở tab đầu tiên để khởi tạo thế hệ F1 nhé.
              </p>
              <button
                onClick={() => setTab('breed')}
                className="btn-tactile px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold shadow-[0_3px_0_#581c87] cursor-pointer"
              >
                Bắt đầu lai tạo F1
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  aria-label="Chọn cá thể xem gia phả"
                  value={treeRoot.id}
                  onChange={(e) => {
                    setSelectedTreeId(e.target.value);
                    setInspectedNodeId(e.target.value);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)] max-w-full"
                >
                  {activeSpecs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nickname} · {MUTATIONS[s.mutation].name} · Thuần {s.purity}%
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[var(--mut)] tabular-nums">
                  Người lai tạo đầu tiên: <strong className="text-[var(--ink)]">{treeRoot.breederName}</strong>
                </span>
              </div>

              <div className="grid gap-5 lg:grid-cols-12 items-start">
                {/* Interactive Tree Diagram */}
                <section className="lg:col-span-8 rounded-2xl border-4 border-[var(--wood)] bg-[var(--paper)] shadow-[0_5px_0_var(--wood-dark)] p-5 space-y-6 overflow-x-auto">
                  {/* Grandparent Row */}
                  {(nodeGPAA || nodeGPAB || nodeGPBA || nodeGPBB) && (
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[nodeGPAA, nodeGPAB, nodeGPBA, nodeGPBB].map((gp, idx) => (
                        <button
                          key={idx}
                          disabled={!gp}
                          onClick={() => gp && setInspectedNodeId(gp.id)}
                          className={`rounded-xl border p-2 text-xs transition-colors ${
                            gp
                              ? 'bg-[var(--paper-alt)] border-[var(--line)] hover:border-purple-500 cursor-pointer'
                              : 'border-dashed border-[var(--line)] opacity-45'
                          }`}
                        >
                          <div className="font-bold text-[var(--ink)] truncate">
                            {gp ? gp.nickname : 'Gốc tự nhiên'}
                          </div>
                          {gp && (
                            <div className="text-[10px] text-[var(--mut)]">
                              {MUTATIONS[gp.mutation].name}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Parent Row */}
                  <div className="grid grid-cols-2 gap-4 items-center">
                    {[
                      { spec: nodeParentA, fallbackId: treeRoot.parentASpecies, label: 'Bố / Mẹ 1' },
                      { spec: nodeParentB, fallbackId: treeRoot.parentBSpecies, label: 'Bố / Mẹ 2' },
                    ].map((parent, idx) => (
                      <button
                        key={idx}
                        onClick={() => parent.spec && setInspectedNodeId(parent.spec.id)}
                        className={`rounded-xl border p-3 flex items-center gap-3 text-left transition-colors ${
                          parent.spec
                            ? 'bg-[var(--paper-alt)] border-[var(--line)] hover:border-purple-500 cursor-pointer'
                            : 'bg-[var(--paper-alt)]/60 border-dashed border-[var(--line)]'
                        }`}
                      >
                        <div className="w-14 h-14 shrink-0">
                          <PlantArt
                            id={parent.spec?.speciesId || parent.fallbackId}
                            mutation={parent.spec?.mutation}
                            leafHue={parent.spec?.leafHue}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] text-[var(--mut)]">{parent.label}</div>
                          <div className="font-display font-bold text-sm text-[var(--ink)] truncate">
                            {parent.spec ? parent.spec.nickname : PLANTS[parent.fallbackId]?.n || 'Loài gốc'}
                          </div>
                          <div className="text-[11px] text-[var(--mut)] tabular-nums">
                            {parent.spec
                              ? `F${parent.spec.generation} · ${MUTATIONS[parent.spec.mutation].name} · ${parent.spec.purity}%`
                              : 'Giống thuần ban đầu'}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Connector SVG */}
                  <div className="flex justify-center -my-3" aria-hidden="true">
                    <svg className="w-full max-w-[420px] h-10 text-[var(--wood)]" viewBox="0 0 420 40" fill="none">
                      <path d="M105 0 V18 H315 V0 M210 18 V40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="210" cy="18" r="4" fill="currentColor" />
                    </svg>
                  </div>

                  {/* Current Root Specimen */}
                  <div className="flex justify-center">
                    <button
                      onClick={() => setInspectedNodeId(treeRoot.id)}
                      className="rounded-2xl border-2 border-purple-500/60 bg-[var(--paper-alt)] p-4 flex items-center gap-4 max-w-md w-full text-left cursor-pointer"
                    >
                      <div className="w-20 h-20 shrink-0">
                        <PlantArt
                          id={treeRoot.speciesId}
                          mutation={treeRoot.mutation}
                          leafHue={treeRoot.leafHue}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                          Thế hệ F{treeRoot.generation} · {MUTATIONS[treeRoot.mutation].name}
                        </div>
                        <div className="font-display font-extrabold text-xl text-[var(--ink)] truncate">
                          {treeRoot.nickname}
                        </div>
                        <div className="text-xs text-[var(--mut)] tabular-nums">
                          Thuần chủng {treeRoot.purity}% · Đột biến {treeRoot.mutationRate}%
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Node Inspector Card */}
                {inspectedSpec && (
                  <aside className="lg:col-span-4 rounded-2xl bg-[var(--paper)] border border-[var(--line)] shadow-[0_3px_0_var(--line)] p-4 space-y-3">
                    <div className="h-32 rounded-xl bg-[var(--paper-alt)] p-2">
                      <PlantArt
                        id={inspectedSpec.speciesId}
                        mutation={inspectedSpec.mutation}
                        leafHue={inspectedSpec.leafHue}
                        className="w-full h-full"
                      />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg text-[var(--ink)]">
                        {inspectedSpec.nickname}
                      </h3>
                      <p className="text-xs text-[var(--mut)]">
                        {PLANTS[inspectedSpec.speciesId]?.n} · {TIERS[PLANTS[inspectedSpec.speciesId]?.tier || 0].name}
                      </p>
                    </div>
                    <div className="space-y-1 text-xs tabular-nums border-t border-[var(--line)] pt-2.5">
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">Người lai tạo</span>
                        <span className="font-semibold text-[var(--ink)]">{inspectedSpec.breederName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">Biến thể</span>
                        <span className="font-semibold" style={{ color: MUTATIONS[inspectedSpec.mutation].color }}>
                          {MUTATIONS[inspectedSpec.mutation].name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">Độ thuần chủng</span>
                        <span className="font-semibold text-[var(--ink)]">{inspectedSpec.purity}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">Độ đột biến</span>
                        <span className="font-semibold text-[var(--ink)]">{inspectedSpec.mutationRate}%</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--mut)] shrink-0">Môi trường</span>
                        <span className="font-semibold text-[var(--ink)] text-right truncate">
                          {inspectedSpec.environment}
                        </span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[var(--line)] text-xs text-[var(--mut)] tabular-nums">
                      Gen: {inspectedSpec.traits.map((v, i) => `${TRAITS[i].code}${v}`).join(' · ')}
                    </div>
                  </aside>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: P5 GENETIC RESEARCH, PREDICTION, SELECTION & SEED BANK */}
      {tab === 'p5' && (
        <GeneticsResearchPanel
          state={state}
          onSaveBreedingLine={onSaveBreedingLine || (() => {})}
          onAddSeedBank={onAddSeedBank || (() => {})}
          onRemoveSeedBank={onRemoveSeedBank || (() => {})}
          onRecordSimulation={onRecordSimulation || (() => {})}
          onClaimConservation={onClaimConservation || (() => {})}
        />
      )}
    </div>
  );
};
