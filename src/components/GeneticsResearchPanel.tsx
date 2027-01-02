import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Dna,
  GitBranch,
  Leaf,
  Save,
  ShieldCheck,
  Sprout,
  Trash2,
} from 'lucide-react';
import { PLANTS, TRAITS } from '../game/data';
import {
  CONSERVATION_MISSIONS,
  GENETIC_EXPERIMENTS,
  SELECTION_OBJECTIVE_ORDER,
  SELECTION_OBJECTIVES,
  TRAIT_INHERITANCE_META,
  buildGeneticProfile,
  buildPedigreeTree,
  calculateGeneticDiversityIndex,
  calculateSelectionScore,
  ensureGeneticsState,
  getTraitSummary,
  predictInheritance,
  runMultiRegionGxE,
  runSelectionTrial,
  simulateMendelianCross,
} from '../game/genetics';
import { REGION_DEFS, REGION_ORDER, ensureWorldState } from '../game/world';
import type {
  BreedingLineRecord,
  GameState,
  GeneticSimulationRecord,
  PedigreeNode,
  RegionKey,
  SeedBankEntry,
  SelectionObjectiveKey,
} from '../game/types';

interface GeneticsResearchPanelProps {
  state: GameState;
  onSaveBreedingLine: (line: BreedingLineRecord) => void;
  onAddSeedBank: (entry: SeedBankEntry) => void;
  onRemoveSeedBank: (entryId: string) => void;
  onRecordSimulation: (sim: GeneticSimulationRecord) => void;
  onClaimConservation: (missionId: string) => void;
}

const PedigreeBranch: React.FC<{ node: PedigreeNode; depth?: number }> = ({ node, depth = 0 }) => (
  <div className={depth > 0 ? 'pl-4 border-l border-[var(--line)] mt-2' : ''}>
    <div className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2 text-xs inline-flex flex-col gap-0.5 min-w-[160px]">
      <div className="font-bold text-[var(--ink)]">
        {node.label} {node.generation > 0 ? `(F${node.generation})` : '(Gốc)'}
      </div>
      <div className="text-[11px] text-[var(--mut)] tabular-nums">
        {node.isLegacyUnknown ? 'Nguồn gốc cũ (chưa lưu bố mẹ)' : getTraitSummary(node.traits).join(' ') || 'Chưa nâng gen'}
      </div>
    </div>
    {(node.parentA || node.parentB) && (
      <div className="mt-1 space-y-1">
        {node.parentA && <PedigreeBranch node={node.parentA} depth={depth + 1} />}
        {node.parentB && <PedigreeBranch node={node.parentB} depth={depth + 1} />}
      </div>
    )}
  </div>
);

export const GeneticsResearchPanel: React.FC<GeneticsResearchPanelProps> = ({
  state,
  onSaveBreedingLine,
  onAddSeedBank,
  onRemoveSeedBank,
  onRecordSimulation,
  onClaimConservation,
}) => {
  const [sub, setSub] = useState<'genome' | 'predict' | 'selection' | 'bank'>('genome');

  const ownedIds = useMemo(() => {
    const keys = Object.keys(state.lv || {}).filter((id) => PLANTS[id]);
    return keys.length > 0 ? keys : ['raumuong', 'cachua'];
  }, [state.lv]);

  const [speciesA, setSpeciesA] = useState<string>(ownedIds[0] || 'raumuong');
  const [speciesB, setSpeciesB] = useState<string>(ownedIds[1] || ownedIds[0] || 'cachua');
  const [mendelA, setMendelA] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [mendelB, setMendelB] = useState<'AA' | 'Aa' | 'aa'>('Aa');
  const [objective, setObjective] = useState<SelectionObjectiveKey>('drought_resistant');
  const world = useMemo(() => ensureWorldState(state), [state]);
  const [trialRegion, setTrialRegion] = useState<RegionKey>(world.activeRegionId);
  const [bankFilter, setBankFilter] = useState('');
  const [bankRegionFilter, setBankRegionFilter] = useState<RegionKey | 'all'>('all');
  const [pedigreeTarget, setPedigreeTarget] = useState<string>(
    state.specimens?.[0]?.id || ownedIds[0] || 'raumuong'
  );

  const genState = useMemo(() => ensureGeneticsState(state), [state]);
  const profA = useMemo(() => buildGeneticProfile(state, speciesA, undefined, trialRegion), [state, speciesA, trialRegion]);
  const profB = useMemo(() => buildGeneticProfile(state, speciesB, undefined, trialRegion), [state, speciesB, trialRegion]);
  const prediction = useMemo(() => predictInheritance(state, speciesA, speciesB), [state, speciesA, speciesB]);
  const mendel = useMemo(() => simulateMendelianCross(mendelA, mendelB, 'Tính trạng trội–lặn minh họa'), [mendelA, mendelB]);
  const trialRes = useMemo(() => runSelectionTrial(state, speciesA, profA.traits, trialRegion), [state, speciesA, profA.traits, trialRegion]);
  const selScore = useMemo(
    () => calculateSelectionScore(state, speciesA, profA.traits, objective, trialRegion),
    [state, speciesA, profA.traits, objective, trialRegion]
  );
  const gxeRows = useMemo(() => runMultiRegionGxE(state, speciesA, profA.traits), [state, speciesA, profA.traits]);
  const diversity = useMemo(() => calculateGeneticDiversityIndex(state), [state]);
  const pedigreeTree = useMemo(() => buildPedigreeTree(state, pedigreeTarget), [state, pedigreeTarget]);

  const filteredBank = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    return genState.seedBank.filter((e) => {
      if (bankRegionFilter !== 'all' && e.regionId !== bankRegionFilter) return false;
      if (!q) return true;
      return (
        e.label.toLowerCase().includes(q) ||
        e.plantId.toLowerCase().includes(q) ||
        e.highlightedTraits.join(' ').toLowerCase().includes(q)
      );
    });
  }, [genState.seedBank, bankFilter, bankRegionFilter]);

  const handleSaveLine = () => {
    const line: BreedingLineRecord = {
      lineId: `line-${speciesA}-${objective}-${Math.round(state.t)}-${genState.breedingLines.length}`,
      name: `${profA.commonName} · ${SELECTION_OBJECTIVES[objective].label}`,
      sourcePlantId: speciesA,
      parentAId: speciesA,
      parentBId: speciesB !== speciesA ? speciesB : null,
      generation: profA.generation + 1,
      objective,
      selectionScore: selScore,
      geneticStability: profA.geneticStability,
      traitsSnapshot: [...profA.traits],
      highlightedTraits: getTraitSummary(profA.traits),
      regionId: trialRegion,
      trialResult: trialRes,
      createdAt: state.t,
    };
    onSaveBreedingLine(line);
  };

  const handleSaveToBank = () => {
    const entry: SeedBankEntry = {
      entryId: `sb-${speciesA}-${trialRegion}-${profA.traits.join('')}-${genState.seedBank.length}`,
      plantId: speciesA,
      label: `${profA.commonName} (${REGION_DEFS[trialRegion].shortName})`,
      generation: profA.generation,
      regionId: trialRegion,
      traitsSnapshot: [...profA.traits],
      highlightedTraits: getTraitSummary(profA.traits),
      source: 'selection',
      storedAt: state.t,
    };
    onAddSeedBank(entry);
  };

  const handleSavePredictionLog = (expLabel: string) => {
    onRecordSimulation({
      simId: `sim-${prediction.simulationSeed}-${Math.round(state.t)}`,
      experimentType: expLabel,
      parentAId: speciesA,
      parentBId: speciesB,
      seed: prediction.simulationSeed,
      modelVersion: prediction.modelVersion,
      summary: `${PLANTS[speciesA]?.n} × ${PLANTS[speciesB]?.n}: ${prediction.compatibilityLabel}, tương đồng ${prediction.geneticSimilarity}%.`,
      createdAt: state.t,
    });
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-navigation: 4 main P5 interfaces */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--paper)] border border-[var(--line)]">
          {[
            { id: 'genome', label: 'Hồ sơ gen (Genome)' },
            { id: 'predict', label: 'Dự đoán lai & Punnett' },
            { id: 'selection', label: 'Chọn lọc dòng cây' },
            { id: 'bank', label: `Ngân hàng gen & Phả hệ (${genState.seedBank.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSub(t.id as typeof sub)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                sub === t.id ? 'bg-purple-600 text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Chọn cây A"
            value={speciesA}
            onChange={(e) => setSpeciesA(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] font-semibold"
          >
            {ownedIds.map((id) => (
              <option key={id} value={id}>A: {PLANTS[id].n}</option>
            ))}
          </select>
          <select
            aria-label="Chọn cây B"
            value={speciesB}
            onChange={(e) => setSpeciesB(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] font-semibold"
          >
            {ownedIds.map((id) => (
              <option key={id} value={id}>B: {PLANTS[id].n}</option>
            ))}
          </select>
          <select
            aria-label="Chọn vùng môi trường"
            value={trialRegion}
            onChange={(e) => setTrialRegion(e.target.value as RegionKey)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] font-semibold"
          >
            {REGION_ORDER.map((rid) => (
              <option key={rid} value={rid}>{REGION_DEFS[rid].shortName}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 1. GENOME EXPLORER */}
      {sub === 'genome' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <Dna className="w-4 h-4 text-purple-600" />
                  Kiểu gen &amp; Kiểu hình: {profA.commonName}
                </h3>
                <span className="text-[var(--mut)] tabular-nums">
                  Tổng {profA.totalGeneLevel}/40 · Ổn định {profA.geneticStability}%
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {TRAIT_INHERITANCE_META.map((m) => (
                  <div key={m.code} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 space-y-0.5">
                    <div className="flex justify-between font-bold text-[var(--ink)]">
                      <span>{m.code} · {m.name}</span>
                      <span className="tabular-nums">C{profA.traits[m.index]}/5</span>
                    </div>
                    <div className="text-[11px] text-[var(--mut)]">
                      {m.geneType === 'trội' ? 'Gen trội' : 'Gen lặn'} · {m.modeLabel}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
                <div className="font-bold text-[var(--ink)]">
                  Kiểu hình biểu hiện tại {REGION_DEFS[trialRegion].regionName} (hệ số môi trường: {profA.envModifierPct}%)
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[var(--mut)]">
                  {profA.phenotypeSummary.map((line) => <li key={line}>{line}</li>)}
                </ul>
              </div>
              <div className="text-[11px] text-[var(--mut)]">
                Lưu ý: 8 đặc tính trên là mô hình di truyền gameplay đơn giản hóa, giữ nguyên bonus gốc của Vườn Mầm.
              </div>
            </section>

            {/* Compare A vs B */}
            <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
              <h3 className="font-display font-bold text-base text-[var(--ink)]">
                So sánh {profA.commonName} vs {profB.commonName}
              </h3>
              <div className="text-[var(--mut)] tabular-nums">
                Độ tương đồng di truyền: <strong className="text-[var(--ink)]">{prediction.geneticSimilarity}%</strong>
              </div>
              <div className="space-y-1.5">
                {TRAITS.map((t, i) => {
                  const a = profA.traits[i];
                  const b = profB.traits[i];
                  return (
                    <div key={t.code} className="grid grid-cols-12 items-center gap-2 tabular-nums">
                      <span className="col-span-4 font-semibold text-[var(--ink)] truncate">{t.code} {t.name}</span>
                      <div className="col-span-3 flex items-center gap-1">
                        <div className="h-2 flex-1 rounded-full bg-[var(--line)] overflow-hidden">
                          <div className="h-full bg-purple-600" style={{ width: `${(a / 5) * 100}%` }} />
                        </div>
                        <span className="w-4 text-right font-bold">{a}</span>
                      </div>
                      <div className="col-span-3 flex items-center gap-1">
                        <div className="h-2 flex-1 rounded-full bg-[var(--line)] overflow-hidden">
                          <div className="h-full bg-emerald-600" style={{ width: `${(b / 5) * 100}%` }} />
                        </div>
                        <span className="w-4 text-right font-bold">{b}</span>
                      </div>
                      <span className="col-span-2 text-right text-[11px] text-[var(--mut)]">
                        {a === b ? '=' : a > b ? 'A+' : 'B+'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Genotype x Environment Matrix (5 P3 regions) */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-2.5 overflow-x-auto">
            <h3 className="font-display font-bold text-base text-[var(--ink)]">
              Tương tác Kiểu gen × Môi trường (5 vùng P3) — {profA.commonName}
            </h3>
            <table className="w-full text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--mut)]">
                  <th className="py-1.5 pr-3">Vùng sinh thái</th>
                  <th className="py-1.5 px-2">Tăng trưởng</th>
                  <th className="py-1.5 px-2">Tiêu thụ nước</th>
                  <th className="py-1.5 px-2">Hợp vùng</th>
                  <th className="py-1.5 px-2">Chất lượng thu</th>
                  <th className="py-1.5 pl-2">Kháng bệnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {gxeRows.map((row) => (
                  <tr key={row.regionId}>
                    <td className="py-1.5 pr-3 font-semibold text-[var(--ink)]">{row.regionName}</td>
                    <td className="py-1.5 px-2">{row.growthRate}</td>
                    <td className="py-1.5 px-2">{row.waterConsumption}</td>
                    <td className="py-1.5 px-2 font-bold text-emerald-700 dark:text-emerald-400">{row.envCompatibility}%</td>
                    <td className="py-1.5 px-2">{row.harvestQuality}</td>
                    <td className="py-1.5 pl-2">{row.diseaseResistance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* 2. INHERITANCE SIMULATOR & PUNNETT SQUARE */}
      {sub === 'predict' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <section className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[var(--ink)]">
                Dự đoán kế thừa: {profA.commonName} × {profB.commonName}
              </h3>
              <span className="font-bold text-purple-700 dark:text-purple-400">{prediction.compatibilityLabel}</span>
            </div>
            <p className="text-[var(--mut)]">{prediction.potentialPhenotype}</p>
            <div className="text-[11px] text-[var(--mut)] tabular-nums">
              Chi phí khi lai thật: <strong>{prediction.resourceCost.coin} xu</strong> · <strong>{prediction.resourceCost.water} nước</strong> (xem dự đoán không tốn tài nguyên)
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {prediction.traitForecasts.map((f) => (
                <div key={f.code} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 flex items-center justify-between gap-2 tabular-nums">
                  <div>
                    <div className="font-bold text-[var(--ink)]">{f.code} · {f.name}</div>
                    <div className="text-[11px] text-[var(--mut)]">
                      Bố mẹ: {f.parentALevel}×{f.parentBLevel} → Dự đoán C{f.predictedMin}–{f.predictedMax}
                    </div>
                  </div>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">{f.expressionProbability}%</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => handleSavePredictionLog(GENETIC_EXPERIMENTS[1].title)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 text-white font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu bản mô phỏng dự đoán (Seed #{prediction.simulationSeed})
            </button>
          </section>

          {/* Educational Punnett Square */}
          <section className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--ink)]">Sơ đồ Punnett (Mendel minh họa)</h3>
            <div className="flex items-center gap-2">
              <select value={mendelA} onChange={(e) => setMendelA(e.target.value as 'AA' | 'Aa' | 'aa')} className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] font-bold">
                <option value="AA">Bố/Mẹ A: AA</option>
                <option value="Aa">Bố/Mẹ A: Aa</option>
                <option value="aa">Bố/Mẹ A: aa</option>
              </select>
              <span>×</span>
              <select value={mendelB} onChange={(e) => setMendelB(e.target.value as 'AA' | 'Aa' | 'aa')} className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] font-bold">
                <option value="AA">Bố/Mẹ B: AA</option>
                <option value="Aa">Bố/Mẹ B: Aa</option>
                <option value="aa">Bố/Mẹ B: aa</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center tabular-nums">
              {mendel.grid.map((cell, i) => (
                <div
                  key={i}
                  className={`rounded-xl p-3 border ${
                    cell.phenotype === 'dominant'
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-amber-500/10 border-amber-500/40'
                  }`}
                >
                  <div className="text-[11px] text-[var(--mut)]">{cell.cell}</div>
                  <div className="text-lg font-extrabold text-[var(--ink)]">{cell.genotype}</div>
                  <div className="text-[11px] font-semibold">
                    {cell.phenotype === 'dominant' ? 'Kiểu hình trội' : 'Kiểu hình lặn'}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1 tabular-nums">
              <div><strong>Tỷ lệ kiểu gen:</strong> AA {mendel.genotypeRatio.AA}% · Aa {mendel.genotypeRatio.Aa}% · aa {mendel.genotypeRatio.aa}%</div>
              <div><strong>Tỷ lệ kiểu hình:</strong> Trội {mendel.phenotypeRatio.dominant}% · Lặn {mendel.phenotypeRatio.recessive}%</div>
            </div>
            <p className="text-[11px] text-[var(--mut)]">{mendel.disclaimer}</p>
          </section>
        </div>
      )}

      {/* 3. SELECTIVE BREEDING LAB */}
      {sub === 'selection' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--ink)]">Mục tiêu chọn giống (7 hướng)</h3>
            <div className="flex flex-wrap gap-1.5">
              {SELECTION_OBJECTIVE_ORDER.map((key) => (
                <button
                  key={key}
                  onClick={() => setObjective(key)}
                  className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    objective === key
                      ? 'bg-[var(--green)] text-white border-transparent'
                      : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)]'
                  }`}
                >
                  {SELECTION_OBJECTIVES[key].label}
                </button>
              ))}
            </div>
            <p className="text-[var(--mut)]">{SELECTION_OBJECTIVES[objective].desc}</p>

            <div className="rounded-xl bg-[var(--paper-alt)] p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[var(--mut)]">Điểm chọn lọc tại {REGION_DEFS[trialRegion].shortName}</div>
                <div className="text-3xl font-extrabold text-[var(--green)] tabular-nums">{selScore}/100</div>
              </div>
              <button
                onClick={handleSaveLine}
                className="btn-tactile px-3.5 py-2 rounded-xl bg-purple-600 text-white font-bold cursor-pointer"
              >
                Lưu dòng chọn lọc
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Tốc độ lớn</div><div className="font-bold text-sm">{trialRes.growthRate}</div></div>
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Chất lượng thu</div><div className="font-bold text-sm">{trialRes.harvestQuality}</div></div>
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Dùng nước</div><div className="font-bold text-sm">{trialRes.waterConsumption}</div></div>
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Kháng bệnh</div><div className="font-bold text-sm">{trialRes.diseaseResistance}</div></div>
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Hợp vùng</div><div className="font-bold text-sm">{trialRes.envCompatibility}%</div></div>
              <div className="rounded-lg bg-[var(--paper-alt)] p-2.5"><div className="text-[var(--mut)]">Sống sót</div><div className="font-bold text-sm">{trialRes.survivalPerformance}</div></div>
            </div>
            <div className="text-[11px] text-[var(--mut)]">
              Thử nghiệm mô phỏng không thay đổi luống cây thật và không tự nâng cấp Gen lên tối đa.
            </div>
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--ink)]">
              Dòng cây đã lưu ({genState.breedingLines.length})
            </h3>
            {genState.breedingLines.length === 0 ? (
              <p className="text-[var(--mut)]">Chưa có dòng chọn lọc nào. Hãy chọn mục tiêu và bấm “Lưu dòng chọn lọc”.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {genState.breedingLines.map((line) => (
                  <div key={line.lineId} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[var(--ink)]">{line.name}</div>
                      <div className="text-[11px] text-[var(--mut)] tabular-nums">
                        F{line.generation} · Điểm {line.selectionScore}/100 · {REGION_DEFS[line.regionId].shortName} · {line.highlightedTraits.join(' ') || 'Gốc'}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        onAddSeedBank({
                          entryId: `sb-line-${line.lineId}`,
                          plantId: line.sourcePlantId,
                          label: line.name,
                          breedingLineId: line.lineId,
                          generation: line.generation,
                          regionId: line.regionId,
                          traitsSnapshot: [...line.traitsSnapshot],
                          highlightedTraits: [...line.highlightedTraits],
                          source: 'selection',
                          storedAt: state.t,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border border-[var(--line)] font-semibold shrink-0 cursor-pointer"
                    >
                      Cất ngân hàng
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* 4. SEED BANK, DIVERSITY, PEDIGREE & CONSERVATION */}
      {sub === 'bank' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12 items-start">
            <section className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Đa dạng di truyền
                </h3>
                <span className="text-lg font-extrabold text-[var(--green)] tabular-nums">
                  {diversity.score}/100 ({diversity.labelVi})
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 tabular-nums text-[11px]">
                <div className="rounded-lg bg-[var(--paper-alt)] p-2">Đặc tính: <strong>{diversity.traitDiversity}</strong></div>
                <div className="rounded-lg bg-[var(--paper-alt)] p-2">Dòng giống: <strong>{diversity.lineageDiversity}</strong></div>
                <div className="rounded-lg bg-[var(--paper-alt)] p-2">Bố mẹ: <strong>{diversity.parentDiversity}</strong></div>
                <div className="rounded-lg bg-[var(--paper-alt)] p-2">Biến thiên: <strong>{diversity.populationVariation}</strong></div>
              </div>
              <p className="text-[11px] text-[var(--mut)]">{diversity.note}</p>

              <div className="pt-2 border-t border-[var(--line)] space-y-2">
                <div className="font-bold text-[var(--ink)]">Nhiệm vụ bảo tồn nguồn gen</div>
                {CONSERVATION_MISSIONS.map((m) => {
                  const res = m.check(state, genState, diversity);
                  const claimed = genState.conservationClaimed.includes(m.id);
                  return (
                    <div key={m.id} className="rounded-xl bg-[var(--paper-alt)] p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ink)]">{m.title}</div>
                        <div className="text-[11px] text-[var(--mut)] tabular-nums">
                          {res.current}/{res.target} · +{m.reward.coin} xu · +{m.reward.essence} tinh chất
                        </div>
                      </div>
                      {claimed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : res.met ? (
                        <button
                          onClick={() => onClaimConservation(m.id)}
                          className="btn-tactile px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold cursor-pointer"
                        >
                          Nhận
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-[var(--green)]" />
                  Ngân hàng hạt giống (bản tham chiếu — không nhân đôi vật phẩm)
                </h3>
                <button
                  onClick={handleSaveToBank}
                  className="btn-tactile px-3 py-1.5 rounded-xl bg-[var(--green)] text-white font-semibold cursor-pointer"
                >
                  Lưu mẫu {profA.commonName}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={bankFilter}
                  onChange={(e) => setBankFilter(e.target.value)}
                  placeholder="Tìm theo loài, gen..."
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)]"
                />
                <select
                  value={bankRegionFilter}
                  onChange={(e) => setBankRegionFilter(e.target.value as RegionKey | 'all')}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)]"
                >
                  <option value="all">Mọi vùng</option>
                  {REGION_ORDER.map((rid) => (
                    <option key={rid} value={rid}>{REGION_DEFS[rid].shortName}</option>
                  ))}
                </select>
              </div>

              {filteredBank.length === 0 ? (
                <p className="text-[var(--mut)]">Chưa có mẫu giống nào khớp bộ lọc.</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {filteredBank.map((e) => (
                    <div key={e.entryId} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ink)] flex items-center gap-1">
                          <Sprout className="w-3.5 h-3.5 text-[var(--green)]" />
                          {e.label}
                        </div>
                        <div className="text-[11px] text-[var(--mut)] tabular-nums">
                          F{e.generation} · {REGION_DEFS[e.regionId].shortName} · {e.highlightedTraits.join(' ') || 'Gốc'}
                        </div>
                      </div>
                      <button
                        onClick={() => onRemoveSeedBank(e.entryId)}
                        className="p-1.5 rounded-lg text-[var(--mut)] hover:text-rose-600 cursor-pointer"
                        aria-label="Xóa khỏi ngân hàng"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Pedigree Tree (cycle-safe, supports Legacy unknown parents) */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-purple-600" />
                Cây phả hệ di truyền (hỗ trợ Legacy)
              </h3>
              <select
                value={pedigreeTarget}
                onChange={(e) => setPedigreeTarget(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] font-semibold"
              >
                {ownedIds.map((id) => (
                  <option key={id} value={id}>Loài gốc: {PLANTS[id].n}</option>
                ))}
                {(state.specimens || []).map((sp) => (
                  <option key={sp.id} value={sp.id}>Cá thể: {sp.nickname}</option>
                ))}
              </select>
            </div>
            <PedigreeBranch node={pedigreeTree} />
          </section>
        </div>
      )}
    </div>
  );
};
