import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Leaf,
  Lock,
  Microscope,
  Play,
  Save,
  Sprout,
} from 'lucide-react';
import { PLANTS, PLANT_IDS, TRAITS } from '../game/data';
import { SOIL_TYPES, getPlotSoil } from '../game/ecosystem';
import { ensureLivingEcosystemState } from '../game/livingEcosystem';
import {
  KNOWLEDGE_ARTICLES,
  PLANT_HORMONES,
  RESEARCH_BRANCHES,
  RESEARCH_BRANCH_ORDER,
  RESEARCH_XP_LEVELS,
} from '../game/researchData';
import {
  EXPERIMENT_TEMPLATES,
  computePlantResearchStatus,
  getPlantGrowthStages,
  getPlantScientificProfile,
  getResearchOverview,
  getResearchStatusLabel,
  runExperiment,
  runLimitingFactorSweep,
  simulateHormonePhenomenon,
  simulatePhotosynthesis,
  simulateRespiration,
  simulateTranspiration,
  simulateWaterMineralUptake,
} from '../game/research';
import { REGION_DEFS, REGION_ORDER, getPlantRegionalSuitability } from '../game/world';
import { PlantExplorer3D } from './PlantExplorer3D';
import { ScientificBarChart, ScientificLineChart, StomataDiagramSvg } from './ResearchCharts';
import type {
  ExperimentRunRecord,
  ExperimentTemplateId,
  GameState,
  HormoneDef,
  ResearchBranchKey,
  SoilTypeKey,
} from '../game/types';
import type { HormonePhenomenonKey } from '../game/research';

interface ResearchCenterViewProps {
  state: GameState;
  onDiscoverArticle: (articleId: string) => void;
  onSaveExperiment: (run: ExperimentRunRecord) => void;
  onMarkSpecies: (plantId: string, field: 'anatomyStudied' | 'physiologyStudied' | 'ecologyStudied') => void;
}

export const ResearchCenterView: React.FC<ResearchCenterViewProps> = ({
  state,
  onDiscoverArticle,
  onSaveExperiment,
  onMarkSpecies,
}) => {
  const [screen, setScreen] = useState<'hub' | 'explorer' | 'workbench' | 'journal'>('hub');
  const [selectedBranch, setSelectedBranch] = useState<ResearchBranchKey | 'all'>('all');
  const [specimenId, setSpecimenId] = useState<string>(
    state.plots.find(Boolean)?.id || Object.keys(state.got)[0] || 'cachua'
  );

  // Explorer extra sub-sections
  const [explorerMode, setExplorerMode] = useState<'anatomy' | 'growth' | 'adaptation'>('anatomy');
  const [hormoneId, setHormoneId] = useState<HormoneDef['id']>('auxin');
  const [phenomenon, setPhenomenon] = useState<HormonePhenomenonKey>('phototropism');
  const [stimulus, setStimulus] = useState(65);

  // Physiology live simulator state
  const [wbMode, setWbMode] = useState<'sim' | 'experiment' | 'compare'>('sim');
  const [simTab, setSimTab] = useState<'photo' | 'transp' | 'uptake' | 'resp' | 'limit'>('photo');
  const plot0Soil = getPlotSoil(state, 0);
  const [photoParams, setPhotoParams] = useState({
    light: 65,
    co2: 420,
    temperature: 25,
    water: 70,
    chlorophyll: 85,
    nutrients: 75,
  });
  const [limitVar, setLimitVar] = useState<'light' | 'co2' | 'temperature' | 'water' | 'nutrients'>('light');
  const [transpParams, setTranspParams] = useState({
    airTemp: 27,
    airHumidity: 58,
    windSpeed: 10,
    light: 75,
    stomatalConductance: 85,
    soilMoisture: Math.round(plot0Soil.moisture),
  });
  const [uptakeParams, setUptakeParams] = useState<{
    soilType: SoilTypeKey;
    soilMoisture: number;
    soilPh: number;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    rootHealth: number;
  }>({
    soilType: plot0Soil.soilType,
    soilMoisture: Math.round(plot0Soil.moisture),
    soilPh: Number(plot0Soil.pH.toFixed(1)),
    nitrogen: Math.round(plot0Soil.nitrogen),
    phosphorus: Math.round(plot0Soil.phosphorus),
    potassium: Math.round(plot0Soil.potassium),
    rootHealth: 85,
  });
  const [respParams, setRespParams] = useState({
    glucose: 78,
    oxygen: 92,
    temperature: 26,
  });

  // Experiment workbench state
  const [tplId, setTplId] = useState<ExperimentTemplateId>('exp_light_photo');
  const [expParams, setExpParams] = useState<Record<string, number>>({});
  const [lastRun, setLastRun] = useState<ExperimentRunRecord | null>(null);
  const [conclusion, setConclusion] = useState('');

  // Species comparison & journal search
  const [compareIdB, setCompareIdB] = useState<string>('cactus');
  const [journalSearch, setJournalSearch] = useState('');

  const overview = useMemo(() => getResearchOverview(state), [state]);
  const living = useMemo(() => ensureLivingEcosystemState(state), [state]);
  const specimenProf = useMemo(() => getPlantScientificProfile(specimenId), [specimenId]);
  const compareProfB = useMemo(() => getPlantScientificProfile(compareIdB), [compareIdB]);
  const activePlotGrowth = state.plots.find((p) => p?.id === specimenId)?.growth ?? 0;
  const growthStages = useMemo(
    () => getPlantGrowthStages(specimenId, activePlotGrowth),
    [specimenId, activePlotGrowth]
  );

  // Owned species selector (read-only — never removes plants from collection)
  const specimenOptions = useMemo(() => {
    const owned = Object.keys(state.got || {}).filter((id) => PLANTS[id]);
    const base = owned.length > 0 ? owned : PLANT_IDS.slice(0, 24);
    return Array.from(new Set(['cachua', 'raumuong', 'lotus', 'cactus', 'bap', 'mushroom', ...base])).filter(
      (id) => PLANTS[id]
    );
  }, [state.got]);

  const photoRes = useMemo(() => simulatePhotosynthesis(photoParams), [photoParams]);
  const transpRes = useMemo(() => simulateTranspiration(transpParams), [transpParams]);
  const uptakeRes = useMemo(() => simulateWaterMineralUptake(uptakeParams), [uptakeParams]);
  const respRes = useMemo(
    () => simulateRespiration({ ...respParams, photosynthesisRate: photoRes.rate }),
    [respParams, photoRes.rate]
  );
  const limitPoints = useMemo(() => runLimitingFactorSweep(photoParams, limitVar), [photoParams, limitVar]);
  const hormoneSim = useMemo(() => simulateHormonePhenomenon(phenomenon, stimulus), [phenomenon, stimulus]);
  const activeHormone = PLANT_HORMONES.find((h) => h.id === hormoneId) || PLANT_HORMONES[0];

  const activeTpl = EXPERIMENT_TEMPLATES.find((t) => t.id === tplId) || EXPERIMENT_TEMPLATES[0];
  const mergedExpParams = useMemo(
    () => ({ ...activeTpl.defaultParams, ...expParams }),
    [activeTpl, expParams]
  );

  const xpNextIdx = Math.min(RESEARCH_XP_LEVELS.length - 1, overview.level);
  const xpTarget = RESEARCH_XP_LEVELS[xpNextIdx] || 1300;
  const visibleArticles =
    selectedBranch === 'all'
      ? KNOWLEDGE_ARTICLES
      : KNOWLEDGE_ARTICLES.filter((a) => a.branch === selectedBranch);

  const filteredSpecies = useMemo(() => {
    const q = journalSearch.trim().toLowerCase();
    return specimenOptions
      .filter((id) => {
        if (!q) return true;
        const p = PLANTS[id];
        return p.n.toLowerCase().includes(q) || id.toLowerCase().includes(q);
      })
      .slice(0, 40);
  }, [specimenOptions, journalSearch]);

  const handleRunExp = () => {
    const run = runExperiment(tplId, mergedExpParams, specimenId, state);
    setLastRun(run);
    setConclusion('');
  };

  const handleCommitExp = () => {
    if (!lastRun) return;
    onSaveExperiment({ ...lastRun, conclusion: conclusion.trim() || lastRun.summary });
    onMarkSpecies(specimenId, 'physiologyStudied');
    setLastRun(null);
    setConclusion('');
  };

  const geneLevels = state.lv[specimenId] || [0, 0, 0, 0, 0, 0, 0, 0];

  return (
    <div className="space-y-5">
      {/* Header + 4 main screens */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[var(--ink)] flex items-center gap-2">
            <Microscope className="w-6 h-6 text-[var(--green)]" />
            Trung tâm nghiên cứu thực vật
          </h2>
          <p className="text-sm text-[var(--mut)]">
            Cấp {overview.level} · {overview.xp} XP · {overview.discoveredCount}/{overview.totalArticles} bài học · {overview.completedProjects}/{overview.totalTemplates} thí nghiệm · {overview.studiedSpeciesCount} loài đã khảo sát
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <label className="text-[var(--mut)] font-semibold" htmlFor="research-specimen">
            Mẫu vật:
          </label>
          <select
            id="research-specimen"
            value={specimenId}
            onChange={(e) => setSpecimenId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-[var(--ink)] font-semibold"
          >
            {specimenOptions.map((id) => (
              <option key={id} value={id}>
                {PLANTS[id].n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 primary Research Center screens */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[var(--paper)] border border-[var(--line)] w-fit">
        {[
          { id: 'hub', label: 'Trung tâm' },
          { id: 'explorer', label: 'Khám phá' },
          { id: 'workbench', label: 'Thí nghiệm' },
          { id: 'journal', label: 'Nhật ký' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setScreen(tab.id as typeof screen)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              screen === tab.id ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== 1. RESEARCH HUB ==================== */}
      {screen === 'hub' && (
        <div className="space-y-5">
          {/* Progress bar + 5 branches */}
          <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--ink)]">Tiến trình nghiên cứu (không phải tiền tệ)</span>
              <span className="tabular-nums text-[var(--mut)]">
                {overview.xp}/{xpTarget} XP lên cấp {overview.level + 1}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--line)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--green)] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((overview.xp / Math.max(1, xpTarget)) * 100))}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 pt-2">
              {overview.branchSummary.map(({ branchId, done, total, xp }) => {
                const b = RESEARCH_BRANCHES[branchId];
                const active = selectedBranch === branchId;
                return (
                  <button
                    key={branchId}
                    onClick={() => setSelectedBranch(active ? 'all' : branchId)}
                    className={`rounded-xl p-3 text-left border cursor-pointer transition-colors space-y-1 ${
                      active ? 'bg-[var(--paper-alt)] border-[var(--ink)]' : 'bg-[var(--paper)] border-[var(--line)] hover:bg-[var(--paper-alt)]'
                    }`}
                  >
                    <div className="text-xs font-bold" style={{ color: b.color }}>
                      {b.shortName}
                    </div>
                    <div className="text-[11px] text-[var(--mut)] tabular-nums">
                      {done}/{total} bài · {xp} XP
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ backgroundColor: b.color, width: `${Math.round((done / Math.max(1, total)) * 100)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6 Lab shortcuts */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {[
              { title: 'Phòng Giải phẫu thực vật', desc: 'Cây hoàn chỉnh, mặt cắt, mô phân sinh/bảo vệ/cơ bản/dẫn.', go: () => { setScreen('explorer'); setExplorerMode('anatomy'); } },
              { title: 'Phòng Sinh học tế bào', desc: 'Mô hình tế bào 10 bào quan, lục lạp, màng, không bào & kính hiển vi.', go: () => { setScreen('explorer'); setExplorerMode('anatomy'); } },
              { title: 'Phòng Sinh lý thực vật', desc: 'Quang hợp, thoát hơi nước, hấp thụ pH/NPK và hô hấp.', go: () => { setScreen('workbench'); setWbMode('sim'); } },
              { title: 'Phòng Sinh trưởng & Hormone', desc: 'Giai đoạn phát triển và 5 hormone thực vật.', go: () => { setScreen('explorer'); setExplorerMode('growth'); } },
              { title: 'Phòng Sinh thái & Thích nghi', desc: 'So sánh thích nghi qua 5 vùng P3 và thụ phấn P2.', go: () => { setScreen('explorer'); setExplorerMode('adaptation'); } },
              { title: 'Kho lưu trữ nghiên cứu', desc: 'Lịch sử thí nghiệm, kết luận và hồ sơ 300 loài.', go: () => setScreen('journal') },
            ].map((lab) => (
              <button
                key={lab.title}
                onClick={lab.go}
                className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 text-left hover:border-[var(--green)] transition-colors cursor-pointer space-y-1"
              >
                <div className="font-bold text-sm text-[var(--ink)]">{lab.title}</div>
                <div className="text-[var(--mut)]">{lab.desc}</div>
              </button>
            ))}
          </section>

          {/* Knowledge Tree Cards */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-[var(--ink)]">
                Cây kiến thức khoa học ({selectedBranch === 'all' ? '5 nhánh' : RESEARCH_BRANCHES[selectedBranch].name})
              </h3>
              {selectedBranch !== 'all' && (
                <button
                  onClick={() => setSelectedBranch('all')}
                  className="text-xs font-semibold text-[var(--green)] cursor-pointer"
                >
                  Hiện tất cả
                </button>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {visibleArticles.map((art) => {
                const done = overview.research.discoveredArticles.includes(art.articleId);
                const prereqsMet = art.prerequisiteIds.every((pid) =>
                  overview.research.discoveredArticles.includes(pid)
                );
                const br = RESEARCH_BRANCHES[art.branch];
                return (
                  <article
                    key={art.articleId}
                    className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 flex flex-col justify-between gap-3 text-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold" style={{ color: br.color }}>
                          {br.shortName} · +{art.xpReward} XP
                        </span>
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : !prereqsMet ? (
                          <Lock className="w-3.5 h-3.5 text-[var(--mut)] shrink-0" />
                        ) : null}
                      </div>
                      <h4 className="font-bold text-sm text-[var(--ink)]">{art.title}</h4>
                      <p className="text-[var(--mut)]">{art.summary}</p>
                      <ul className="list-disc pl-4 space-y-1 text-[var(--ink)]">
                        {art.keyPoints.map((k) => <li key={k}>{k}</li>)}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-[var(--line)] space-y-2">
                      <div className="text-[10px] text-[var(--mut)]">
                        Nguồn: {art.sourceMeta.sourceName} ·{' '}
                        {art.sourceMeta.reviewStatus === 'verified' ? 'Đã đối chiếu giáo trình' : 'Mô hình đơn giản hóa'}
                      </div>
                      {!done && (
                        <button
                          onClick={() => onDiscoverArticle(art.articleId)}
                          disabled={!prereqsMet}
                          className="btn-tactile w-full py-2 rounded-xl bg-[var(--green)] text-white font-semibold disabled:opacity-45 cursor-pointer"
                        >
                          {prereqsMet ? 'Hoàn thành bài nghiên cứu' : 'Cần học bài tiên quyết'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== 2. PLANT EXPLORER ==================== */}
      {screen === 'explorer' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'anatomy', label: 'Giải phẫu, Mô & Tế bào' },
              { id: 'growth', label: 'Sinh trưởng & Hormone' },
              { id: 'adaptation', label: 'Sinh sản & Thích nghi' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setExplorerMode(m.id as typeof explorerMode)}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  explorerMode === m.id
                    ? 'bg-[var(--ink)] text-white border-transparent'
                    : 'bg-[var(--paper)] border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {explorerMode === 'anatomy' && (
            <PlantExplorer3D
              plantId={specimenId}
              onMarkAnatomyStudied={() => onMarkSpecies(specimenId, 'anatomyStudied')}
            />
          )}

          {explorerMode === 'growth' && (
            <div className="space-y-4 text-xs">
              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-[var(--ink)]">
                    Chu kỳ phát triển: {specimenProf.commonName}
                  </h3>
                  <span className="text-[var(--mut)] tabular-nums">
                    Chu kỳ trong game: {PLANTS[specimenId].days} ngày · Tiến độ vườn: {activePlotGrowth.toFixed(1)} ngày
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {growthStages.map((st, idx) => (
                    <div
                      key={st.id}
                      className={`rounded-xl p-3 border ${
                        st.isCurrent
                          ? 'bg-emerald-500/10 border-emerald-500/50'
                          : 'bg-[var(--paper-alt)] border-[var(--line)]'
                      }`}
                    >
                      <div className="font-bold text-[var(--ink)]">
                        {idx + 1}. {st.label}
                      </div>
                      <div className="text-[11px] text-[var(--mut)] mt-0.5">{st.desc}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid gap-4 lg:grid-cols-12 items-start">
                <div className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                  <h3 className="font-display font-bold text-lg text-[var(--ink)]">5 Hormone thực vật</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {PLANT_HORMONES.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setHormoneId(h.id)}
                        className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                          hormoneId === h.id ? 'text-white border-transparent' : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)]'
                        }`}
                        style={hormoneId === h.id ? { backgroundColor: h.color } : undefined}
                      >
                        {h.name}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2 pt-2 border-t border-[var(--line)]">
                    <div><strong>Nơi tổng hợp:</strong> <span className="text-[var(--mut)]">{activeHormone.synthesisSite}</span></div>
                    <div><strong>Vận chuyển:</strong> <span className="text-[var(--mut)]">{activeHormone.transport}</span></div>
                    <ul className="list-disc pl-4 space-y-1 text-[var(--ink)]">
                      {activeHormone.functions.map((f) => <li key={f}>{f}</li>)}
                    </ul>
                    <div className="rounded-xl bg-[var(--paper-alt)] p-3 text-[var(--mut)]">
                      Ví dụ: {activeHormone.examples}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                  <h3 className="font-display font-bold text-lg text-[var(--ink)]">Mô phỏng đáp ứng sinh trưởng</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'phototropism', label: 'Hướng sáng' },
                      { id: 'gravitropism', label: 'Hướng trọng lực' },
                      { id: 'apical_dominance', label: 'Ưu thế ngọn' },
                      { id: 'germination', label: 'Nảy mầm' },
                      { id: 'ripening', label: 'Chín quả' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setPhenomenon(p.id as HormonePhenomenonKey)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                          phenomenon === p.id
                            ? 'bg-[var(--green)] text-white border-transparent'
                            : 'border-[var(--line)] text-[var(--ink)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[var(--ink)]">Cường độ kích thích</span>
                      <span className="tabular-nums font-bold">{stimulus}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stimulus}
                      onChange={(e) => setStimulus(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>

                  <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-2">
                    <div className="font-bold text-[var(--ink)]">{hormoneSim.title}</div>
                    <div className="flex items-center gap-4">
                      {(phenomenon === 'phototropism' || phenomenon === 'gravitropism') && (
                        <svg viewBox="0 0 120 90" className="w-28 h-auto shrink-0">
                          <line x1="20" y1="80" x2="100" y2="80" stroke="#9c6644" strokeWidth="3" />
                          <path
                            d={
                              phenomenon === 'phototropism'
                                ? `M 60 80 Q ${60 + hormoneSim.angleDeg * 0.4} 45 ${60 + hormoneSim.angleDeg} 16`
                                : `M 60 20 Q ${60 - hormoneSim.angleDeg * 0.2} 50 ${60 - hormoneSim.angleDeg * 0.15} ${50 + hormoneSim.angleDeg * 0.6}`
                            }
                            fill="none"
                            stroke={phenomenon === 'phototropism' ? '#16a34a' : '#9c6644'}
                            strokeWidth="6"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                      <div className="space-y-1">
                        <div className="text-lg font-extrabold text-[var(--green)] tabular-nums">
                          Đáp ứng: {hormoneSim.responsePct}%
                        </div>
                        <p className="text-[var(--mut)]">{hormoneSim.hormoneNote}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {explorerMode === 'adaptation' && (
            <div className="grid gap-4 lg:grid-cols-2 text-xs">
              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Sinh sản & Liên kết thụ phấn (P2)</h3>
                <div className="text-[var(--mut)]">
                  Loài đang chọn: <strong className="text-[var(--ink)]">{specimenProf.commonName}</strong> — {specimenProf.reproductionLabel}
                </div>
                <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1 tabular-nums">
                  <div>Chỉ số thụ phấn vườn hiện tại (P2): <strong>{Math.round(living.pollinationIndex)}/100</strong></div>
                  <div>Đa dạng sinh học hiện tại (P2): <strong>{Math.round(living.biodiversityScore)}/100</strong></div>
                </div>
                <p className="text-[var(--mut)] leading-relaxed">
                  {specimenProf.hasTrueFlowers
                    ? 'Thực vật có hoa tạo hạt qua quá trình thụ phấn → thụ tinh kép → hình thành phôi và nội nhũ. P4 đọc trực tiếp dữ liệu thụ phấn từ P2 và không thay thế công thức lai giống của Hệ thống Gen.'
                    : 'Loài này KHÔNG sinh sản bằng hoa nên không áp dụng cấu trúc nhị/nhụy hay thụ tinh kép.'}
                </p>
                <div className="pt-2 border-t border-[var(--line)] space-y-1">
                  <div className="font-bold text-[var(--ink)]">Liên kết đọc 8 chỉ số Gen (Read-only)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 tabular-nums">
                    {TRAITS.map((tr, i) => (
                      <div key={tr.index} className="rounded-lg bg-[var(--paper-alt)] px-2 py-1 text-[11px]">
                        <span className="text-[var(--mut)]">{tr.name}:</span> <strong>C{geneLevels[i] || 0}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-[var(--ink)]">Thích nghi qua 5 vùng P3</h3>
                  <button
                    onClick={() => onMarkSpecies(specimenId, 'ecologyStudied')}
                    className="px-2.5 py-1 rounded-lg border border-[var(--line)] font-semibold cursor-pointer"
                  >
                    Lưu đã khảo sát sinh thái
                  </button>
                </div>
                <div className="text-[var(--mut)]">
                  Nhóm thích nghi: <strong className="text-[var(--ink)]">{specimenProf.adaptationLabel}</strong>
                </div>
                <div className="space-y-2">
                  {REGION_ORDER.map((rid) => {
                    const suit = getPlantRegionalSuitability(specimenId, rid);
                    return (
                      <div key={rid} className="rounded-xl bg-[var(--paper-alt)] px-3 py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[var(--ink)]">{REGION_DEFS[rid].regionName}</div>
                          <div className="text-[11px] text-[var(--mut)]">{REGION_DEFS[rid].classification}</div>
                        </div>
                        <span className={`font-semibold text-[11px] ${suit.isNative ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--mut)]'}`}>
                          {suit.suitabilityLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== 3. RESEARCH WORKBENCH ==================== */}
      {screen === 'workbench' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'sim', label: 'Mô phỏng sinh lý' },
              { id: 'experiment', label: 'Thí nghiệm mẫu (6)' },
              { id: 'compare', label: 'So sánh 2 loài' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setWbMode(m.id as typeof wbMode)}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  wbMode === m.id
                    ? 'bg-[var(--ink)] text-white border-transparent'
                    : 'bg-[var(--paper)] border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {wbMode === 'sim' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--paper)] border border-[var(--line)] w-fit">
                {[
                  { id: 'photo', label: 'Quang hợp' },
                  { id: 'transp', label: 'Thoát hơi nước' },
                  { id: 'uptake', label: 'Hút nước & Khoáng' },
                  { id: 'resp', label: 'Hô hấp tế bào' },
                  { id: 'limit', label: 'Yếu tố giới hạn' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSimTab(s.id as typeof simTab)}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      simTab === s.id ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-4">
                {simTab === 'photo' && (
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-2.5">
                      <h4 className="font-display font-bold text-base text-[var(--ink)]">
                        Quang hợp: 6CO₂ + 6H₂O + Ánh sáng → C₆H₁₂O₆ + 6O₂
                      </h4>
                      {[
                        { key: 'light', label: 'Cường độ ánh sáng', min: 0, max: 100, unit: '%' },
                        { key: 'co2', label: 'Nồng độ CO₂', min: 50, max: 1200, unit: 'ppm' },
                        { key: 'temperature', label: 'Nhiệt độ', min: 5, max: 45, unit: '°C' },
                        { key: 'water', label: 'Nước khả dụng', min: 0, max: 100, unit: '%' },
                        { key: 'chlorophyll', label: 'Hàm lượng diệp lục', min: 0, max: 100, unit: '%' },
                        { key: 'nutrients', label: 'Dinh dưỡng khoáng', min: 0, max: 100, unit: '%' },
                      ].map((sl) => (
                        <label key={sl.key} className="block space-y-0.5">
                          <div className="flex justify-between">
                            <span>{sl.label}</span>
                            <strong className="tabular-nums">{photoParams[sl.key as keyof typeof photoParams]} {sl.unit}</strong>
                          </div>
                          <input
                            type="range"
                            min={sl.min}
                            max={sl.max}
                            value={photoParams[sl.key as keyof typeof photoParams]}
                            onChange={(e) =>
                              setPhotoParams((prev) => ({ ...prev, [sl.key]: Number(e.target.value) }))
                            }
                            className="w-full"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="lg:col-span-6 space-y-3">
                      <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Tốc độ quang hợp</div>
                          <div className="text-2xl font-extrabold text-[var(--green)]">{photoRes.rate}</div>
                        </div>
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Tạo Oxy (tương đối)</div>
                          <div className="text-2xl font-extrabold text-sky-700 dark:text-sky-400">{photoRes.oxygenProduction}</div>
                        </div>
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Cố định Carbon</div>
                          <div className="text-xl font-bold text-[var(--ink)]">{photoRes.carbonAssimilation}</div>
                        </div>
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Yếu tố đang giới hạn</div>
                          <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{photoRes.limitingFactor}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => onMarkSpecies(specimenId, 'physiologyStudied')}
                        className="px-3 py-2 rounded-xl bg-[var(--green)] text-white font-semibold cursor-pointer"
                      >
                        Đánh dấu đã mô phỏng sinh lý cho {specimenProf.commonName}
                      </button>
                      <div className="text-[11px] text-[var(--mut)]">
                        Thử nghiệm trong môi trường ảo — không làm thay đổi cây đang trồng trong vườn.
                      </div>
                    </div>
                  </div>
                )}

                {simTab === 'transp' && (
                  <div className="grid gap-5 lg:grid-cols-12 items-center">
                    <div className="lg:col-span-6 space-y-2.5">
                      <h4 className="font-display font-bold text-base text-[var(--ink)]">
                        Thoát hơi nước & Điều tiết khí khổng
                      </h4>
                      {[
                        { key: 'airTemp', label: 'Nhiệt độ không khí', min: 5, max: 45, unit: '°C' },
                        { key: 'airHumidity', label: 'Độ ẩm KHÔNG KHÍ', min: 15, max: 100, unit: '%' },
                        { key: 'soilMoisture', label: 'Độ ẩm ĐẤT', min: 0, max: 100, unit: '%' },
                        { key: 'windSpeed', label: 'Tốc độ gió', min: 0, max: 40, unit: 'km/g' },
                        { key: 'light', label: 'Ánh sáng', min: 0, max: 100, unit: '%' },
                      ].map((sl) => (
                        <label key={sl.key} className="block space-y-0.5">
                          <div className="flex justify-between">
                            <span>{sl.label}</span>
                            <strong className="tabular-nums">{transpParams[sl.key as keyof typeof transpParams]} {sl.unit}</strong>
                          </div>
                          <input
                            type="range"
                            min={sl.min}
                            max={sl.max}
                            value={transpParams[sl.key as keyof typeof transpParams]}
                            onChange={(e) =>
                              setTranspParams((prev) => ({ ...prev, [sl.key]: Number(e.target.value) }))
                            }
                            className="w-full"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="lg:col-span-6 flex flex-col items-center gap-3">
                      <StomataDiagramSvg aperturePct={transpRes.stomatalAperture} />
                      <div className="w-full rounded-xl bg-[var(--paper-alt)] p-3 space-y-1 tabular-nums text-center">
                        <div className="text-lg font-extrabold text-[var(--ink)]">
                          Thoát hơi nước: {transpRes.rate}/100 · VPD: {transpRes.vpdKpa} kPa
                        </div>
                        <div className="font-semibold text-[var(--green)]">{transpRes.statusLabel}</div>
                      </div>
                    </div>
                  </div>
                )}

                {simTab === 'uptake' && (
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-2.5">
                      <h4 className="font-display font-bold text-base text-[var(--ink)]">
                        Đất → Lông hút → Vỏ rễ → Xylem → Thân → Lá
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(SOIL_TYPES) as SoilTypeKey[]).map((st) => (
                          <button
                            key={st}
                            onClick={() => setUptakeParams((prev) => ({ ...prev, soilType: st }))}
                            className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                              uptakeParams.soilType === st ? 'bg-[var(--green)] text-white border-transparent' : 'border-[var(--line)]'
                            }`}
                          >
                            {SOIL_TYPES[st].shortName}
                          </button>
                        ))}
                      </div>
                      {[
                        { key: 'soilMoisture', label: 'Độ ẩm đất', min: 0, max: 100, step: 1, unit: '%' },
                        { key: 'soilPh', label: 'pH đất', min: 4, max: 9, step: 0.1, unit: '' },
                        { key: 'nitrogen', label: 'Nitơ (N)', min: 0, max: 100, step: 1, unit: '' },
                        { key: 'phosphorus', label: 'Phốt-pho (P)', min: 0, max: 100, step: 1, unit: '' },
                        { key: 'potassium', label: 'Kali (K)', min: 0, max: 100, step: 1, unit: '' },
                        { key: 'rootHealth', label: 'Sức khỏe rễ', min: 10, max: 100, step: 1, unit: '%' },
                      ].map((sl) => (
                        <label key={sl.key} className="block space-y-0.5">
                          <div className="flex justify-between">
                            <span>{sl.label}</span>
                            <strong className="tabular-nums">{uptakeParams[sl.key as keyof typeof uptakeParams]} {sl.unit}</strong>
                          </div>
                          <input
                            type="range"
                            min={sl.min}
                            max={sl.max}
                            step={sl.step}
                            value={Number(uptakeParams[sl.key as keyof typeof uptakeParams])}
                            onChange={(e) =>
                              setUptakeParams((prev) => ({ ...prev, [sl.key]: Number(e.target.value) }))
                            }
                            className="w-full"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="lg:col-span-6 space-y-3">
                      <ScientificBarChart
                        yLabel="Hiệu quả hấp thụ N – P – K (%)"
                        points={[
                          { x: 0, xLabel: 'N (Đạm)', y: uptakeRes.effectiveUptake.n },
                          { x: 1, xLabel: 'P (Lân)', y: uptakeRes.effectiveUptake.p },
                          { x: 2, xLabel: 'K (Kali)', y: uptakeRes.effectiveUptake.k },
                          { x: 3, xLabel: 'Dòng nước', y: uptakeRes.waterFlux },
                        ]}
                      />
                      <div className="rounded-xl bg-[var(--paper-alt)] p-3 text-[var(--ink)]">{uptakeRes.note}</div>
                    </div>
                  </div>
                )}

                {simTab === 'resp' && (
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-2.5">
                      <h4 className="font-display font-bold text-base text-[var(--ink)]">
                        Hô hấp tế bào: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP
                      </h4>
                      {[
                        { key: 'glucose', label: 'Đường Glucose', min: 0, max: 100, unit: '%' },
                        { key: 'oxygen', label: 'Oxy (O₂)', min: 0, max: 100, unit: '%' },
                        { key: 'temperature', label: 'Nhiệt độ', min: 5, max: 45, unit: '°C' },
                      ].map((sl) => (
                        <label key={sl.key} className="block space-y-0.5">
                          <div className="flex justify-between">
                            <span>{sl.label}</span>
                            <strong className="tabular-nums">{respParams[sl.key as keyof typeof respParams]} {sl.unit}</strong>
                          </div>
                          <input
                            type="range"
                            min={sl.min}
                            max={sl.max}
                            value={respParams[sl.key as keyof typeof respParams]}
                            onChange={(e) =>
                              setRespParams((prev) => ({ ...prev, [sl.key]: Number(e.target.value) }))
                            }
                            className="w-full"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="lg:col-span-6 space-y-3 tabular-nums">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Tạo năng lượng ATP</div>
                          <div className="text-2xl font-extrabold text-amber-600">{respRes.atpProduction}</div>
                        </div>
                        <div className="rounded-xl bg-[var(--paper-alt)] p-3">
                          <div className="text-[var(--mut)]">Cân bằng Carbon ròng</div>
                          <div className={`text-2xl font-extrabold ${respRes.netCarbonBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {respRes.netCarbonBalance >= 0 ? `+${respRes.netCarbonBalance}` : respRes.netCarbonBalance}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--paper-alt)] p-3 text-[var(--ink)]">{respRes.balanceNote}</div>
                    </div>
                  </div>
                )}

                {simTab === 'limit' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display font-bold text-base text-[var(--ink)]">
                        Thí nghiệm yếu tố giới hạn (quét 1 biến độc lập)
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {(['light', 'co2', 'temperature', 'water', 'nutrients'] as const).map((k) => (
                          <button
                            key={k}
                            onClick={() => setLimitVar(k)}
                            className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                              limitVar === k ? 'bg-[var(--green)] text-white border-transparent' : 'border-[var(--line)]'
                            }`}
                          >
                            {k === 'light' ? 'Ánh sáng' : k === 'co2' ? 'CO₂' : k === 'temperature' ? 'Nhiệt độ' : k === 'water' ? 'Nước' : 'Khoáng'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <ScientificLineChart
                      points={limitPoints}
                      xLabel="Biến độc lập đang khảo sát"
                      yLabel="Tốc độ quang hợp (mô phỏng)"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {wbMode === 'experiment' && (
            <div className="grid gap-4 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
                <div className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4 text-[var(--green)]" />
                  Chọn thí nghiệm mẫu
                </div>
                <div className="space-y-1.5">
                  {EXPERIMENT_TEMPLATES.map((tpl) => {
                    const done = overview.research.completedTemplates.includes(tpl.id);
                    return (
                      <button
                        key={tpl.id}
                        onClick={() => {
                          setTplId(tpl.id);
                          setExpParams({});
                          setLastRun(null);
                        }}
                        className={`w-full rounded-xl p-2.5 border text-left cursor-pointer flex items-center justify-between gap-2 ${
                          tplId === tpl.id
                            ? 'bg-[var(--paper-alt)] border-[var(--ink)]'
                            : 'border-[var(--line)] hover:bg-[var(--paper-alt)]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-[var(--ink)]">{tpl.title}</div>
                          <div className="text-[11px] text-[var(--mut)]">{tpl.description}</div>
                        </div>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[var(--line)] space-y-2">
                  <div className="font-bold text-[var(--ink)]">Biến kiểm soát (giữ cố định)</div>
                  {activeTpl.controls.map((c) => (
                    <label key={c.key} className="block space-y-0.5">
                      <div className="flex justify-between">
                        <span>{c.label}</span>
                        <strong className="tabular-nums">{mergedExpParams[c.key]} {c.unit}</strong>
                      </div>
                      <input
                        type="range"
                        min={c.min}
                        max={c.max}
                        step={c.step}
                        value={mergedExpParams[c.key]}
                        onChange={(e) =>
                          setExpParams((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))
                        }
                        className="w-full"
                      />
                    </label>
                  ))}
                </div>

                <button
                  onClick={handleRunExp}
                  className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Chạy mô phỏng thí nghiệm
                </button>
              </div>

              <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-4">
                {!lastRun ? (
                  <div className="py-10 text-center space-y-2 text-[var(--mut)]">
                    <FlaskConical className="w-8 h-8 mx-auto opacity-50" />
                    <div>Chọn mẫu vật, điều chỉnh biến kiểm soát và bấm <strong>Chạy mô phỏng thí nghiệm</strong>.</div>
                    <div className="text-[11px]">Mô hình hoàn toàn tất định — cùng điều kiện đầu vào luôn cho cùng kết quả.</div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="text-[11px] text-[var(--mut)]">
                        Biến độc lập: {lastRun.independentVar} · Mẫu: {PLANTS[lastRun.plantId]?.n}
                      </div>
                      <h4 className="font-display font-bold text-lg text-[var(--ink)]">{lastRun.title}</h4>
                    </div>

                    {lastRun.templateId === 'exp_region_adaptation' ? (
                      <ScientificBarChart points={lastRun.points} yLabel={lastRun.dependentVar} />
                    ) : (
                      <ScientificLineChart
                        points={lastRun.points}
                        xLabel={lastRun.independentVar}
                        yLabel={lastRun.dependentVar}
                        secondaryLabel={lastRun.templateId === 'exp_temp_growth' ? 'Hô hấp' : undefined}
                      />
                    )}

                    <div className="rounded-xl bg-[var(--paper-alt)] p-3 text-[var(--ink)]">
                      <strong>Nhận xét tự động:</strong> {lastRun.summary}
                    </div>

                    <label className="block space-y-1">
                      <span className="font-bold text-[var(--ink)]">Kết luận nghiên cứu của bạn</span>
                      <textarea
                        rows={2}
                        value={conclusion}
                        onChange={(e) => setConclusion(e.target.value)}
                        placeholder={lastRun.summary}
                        className="w-full rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 text-[var(--ink)]"
                      />
                    </label>

                    <button
                      onClick={handleCommitExp}
                      className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--green)] text-white font-bold cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      Lưu kết quả vào Nhật ký nghiên cứu
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {wbMode === 'compare' && (
            <section className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-[var(--ink)]">Bảng so sánh hai loài cây</h3>
                <select
                  value={compareIdB}
                  onChange={(e) => setCompareIdB(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] font-semibold"
                >
                  {specimenOptions.map((id) => (
                    <option key={id} value={id}>{PLANTS[id].n}</option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[var(--mut)]">
                      <th className="py-2 pr-3">Tiêu chí</th>
                      <th className="py-2 px-3 text-[var(--ink)]">{specimenProf.commonName}</th>
                      <th className="py-2 pl-3 text-[var(--ink)]">{compareProfB.commonName}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Tên khoa học</td>
                      <td className="py-2 px-3 italic">{specimenProf.scientificName || 'Chưa xác minh'}</td>
                      <td className="py-2 pl-3 italic">{compareProfB.scientificName || 'Chưa xác minh'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Họ thực vật</td>
                      <td className="py-2 px-3">{specimenProf.family || 'Chưa xác minh'}</td>
                      <td className="py-2 pl-3">{compareProfB.family || 'Chưa xác minh'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Phân loại</td>
                      <td className="py-2 px-3">{specimenProf.taxonomicLabel}</td>
                      <td className="py-2 pl-3">{compareProfB.taxonomicLabel}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Kiểu sinh sản</td>
                      <td className="py-2 px-3">{specimenProf.reproductionLabel}</td>
                      <td className="py-2 pl-3">{compareProfB.reproductionLabel}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Nhóm thích nghi</td>
                      <td className="py-2 px-3">{specimenProf.adaptationLabel}</td>
                      <td className="py-2 pl-3">{compareProfB.adaptationLabel}</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-[var(--mut)]">Chu kỳ (trong game)</td>
                      <td className="py-2 px-3 tabular-nums">{PLANTS[specimenId].days} ngày</td>
                      <td className="py-2 pl-3 tabular-nums">{PLANTS[compareIdB].days} ngày</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== 4. RESEARCH JOURNAL & ENCYCLOPEDIA ==================== */}
      {screen === 'journal' && (
        <div className="grid gap-5 lg:grid-cols-12 items-start text-xs">
          <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
            <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--green)]" />
              Nhật ký & Kết quả thí nghiệm ({overview.research.journal.length})
            </h3>
            {overview.research.journal.length === 0 ? (
              <p className="text-[var(--mut)]">Chưa có bản ghi nghiên cứu nào. Hãy học một bài hoặc chạy thí nghiệm đầu tiên!</p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {overview.research.journal.map((entry) => (
                  <div key={entry.id} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 space-y-1">
                    <div className="font-bold text-[var(--ink)]">{entry.title}</div>
                    <div className="text-[var(--mut)]">{entry.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
                <Leaf className="w-5 h-5 text-[var(--green)]" />
                Hồ sơ khoa học loài cây
              </h3>
              <input
                type="search"
                value={journalSearch}
                onChange={(e) => setJournalSearch(e.target.value)}
                placeholder="Tìm loài cây..."
                className="px-2.5 py-1 rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] text-xs"
              />
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredSpecies.map((id) => {
                const p = getPlantScientificProfile(id);
                const prog = overview.research.species[id];
                const status = computePlantResearchStatus(prog);
                return (
                  <div key={id} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-3 flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-[var(--ink)] flex items-center gap-1.5">
                        <Sprout className="w-3.5 h-3.5 text-[var(--green)] shrink-0" />
                        <span className="truncate">{p.commonName}</span>
                      </div>
                      <div className="text-[11px] text-[var(--mut)] italic">
                        {p.scientificName || 'Chưa xác minh tên khoa học'}
                        {p.family ? ` · ${p.family}` : ''}
                      </div>
                      <div className="text-[11px] text-[var(--ink)]">
                        {getResearchStatusLabel(status)}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSpecimenId(id);
                        setScreen('explorer');
                        setExplorerMode('anatomy');
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[var(--line)] font-semibold shrink-0 cursor-pointer hover:bg-[var(--paper)]"
                    >
                      Mở mẫu
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
