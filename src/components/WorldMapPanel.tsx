import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CloudFog,
  Compass,
  Droplets,
  Lock,
  MapPin,
  Sprout,
  Sun,
  Thermometer,
  Trees,
  Wind,
} from 'lucide-react';
import { HELPERS, PLANTS } from '../game/data';
import { SOIL_TYPES } from '../game/ecosystem';
import { HABITAT_DEFS } from '../game/livingEcosystem';
import {
  MASTERY_XP_PER_LEVEL,
  REGION_DEFS,
  REGION_MISSIONS,
  REGION_ORDER,
  ensureWorldState,
  evaluateRegionUnlock,
  getWorldOverview,
} from '../game/world';
import type { GameState, RegionKey, RegionStatus } from '../game/types';

const ARCHETYPE_LABELS: Record<string, string> = {
  mushroom: 'Nấm rừng',
  tree: 'Cây cổ thụ',
  palm: 'Cây cọ / dừa',
  berry: 'Cây quả mọng',
  bell: 'Hoa chuông',
  crystal: 'Cây pha lê',
  spike: 'Cây gai',
  long: 'Cây thân leo',
  bamboo: 'Tre / trúc',
};

function getPlantTagLabel(tag: string): string {
  return PLANTS[tag]?.n || ARCHETYPE_LABELS[tag] || tag;
}

function statusMeta(status: RegionStatus): { label: string; cls: string } {
  if (status === 'fully_restored') return { label: 'Đã phục hồi', cls: 'text-emerald-700 dark:text-emerald-400' };
  if (status === 'developing') return { label: 'Đang phát triển', cls: 'text-amber-700 dark:text-amber-400' };
  if (status === 'unlocked') return { label: 'Đã mở khóa', cls: 'text-sky-700 dark:text-sky-400' };
  return { label: 'Chưa mở khóa', cls: 'text-[var(--mut)]' };
}

interface WorldMapPanelProps {
  state: GameState;
  mode: 'map' | 'journal';
  onSelectRegion: (regionId: RegionKey) => void;
  onUnlockRegion: (regionId: RegionKey) => void;
  onClaimMission: (regionId: RegionKey, missionId: string) => void;
  onEnterGarden: () => void;
}

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  state,
  mode,
  onSelectRegion,
  onUnlockRegion,
  onClaimMission,
  onEnterGarden,
}) => {
  const overview = useMemo(() => getWorldOverview(state), [state]);
  const world = useMemo(() => ensureWorldState(state), [state]);
  const [focusedId, setFocusedId] = useState<RegionKey>(world.activeRegionId);

  const focused = overview.find((o) => o.def.regionId === focusedId) || overview[0];
  const unlockCheck = useMemo(
    () => evaluateRegionUnlock(state, focused.def.regionId),
    [state, focused.def.regionId]
  );
  const missions = REGION_MISSIONS[focused.def.regionId];
  const nextXpIdx = Math.min(MASTERY_XP_PER_LEVEL.length - 1, focused.region.regionalMasteryLevel);
  const xpTarget = MASTERY_XP_PER_LEVEL[nextXpIdx] || 620;
  const stMeta = statusMeta(focused.status);

  if (mode === 'journal') {
    return (
      <section className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {overview.map(({ def, region }) => (
            <button
              key={def.regionId}
              onClick={() => setFocusedId(def.regionId)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                focusedId === def.regionId
                  ? 'text-white border-transparent'
                  : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--line)]'
              }`}
              style={focusedId === def.regionId ? { backgroundColor: def.themeColor } : undefined}
            >
              {def.shortName} {!region.unlocked ? '🔒' : ''}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-xl text-[var(--ink)] flex items-center gap-2">
                <BookOpen className="w-5 h-5" style={{ color: focused.def.themeColor }} />
                Sổ vùng đất: {focused.def.regionName}
              </h3>
              <p className="text-[var(--mut)] mt-0.5">{focused.def.description}</p>
            </div>
            <span className={`font-bold ${stMeta.cls}`}>{stMeta.label}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-3 border-t border-[var(--line)]">
            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink)]">Khí hậu đặc trưng</div>
              <div className="text-[var(--mut)]">{focused.def.classification}</div>
              <div className="tabular-nums text-[var(--ink)]">
                Hiện tại: {focused.env.currentTemperature}°C · {focused.env.weatherName}
              </div>
              <div className="tabular-nums text-[var(--mut)]">
                Ẩm khí {focused.env.humidity}% · Sáng {focused.env.sunlight}% · Mưa {focused.env.rainfall} mm/g
              </div>
            </div>
            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink)]">Đất &amp; Sinh cảnh</div>
              <div className="text-[var(--mut)]">
                Đất chủ đạo: <strong className="text-[var(--ink)]">{focused.def.soilDistribution.map((s) => SOIL_TYPES[s].shortName).join(', ')}</strong>
              </div>
              <div className="text-[var(--mut)]">
                Sinh cảnh hỗ trợ: {focused.def.supportedHabitats.map((h) => HABITAT_DEFS[h].shortName).join(', ')}
              </div>
              <div className="text-[var(--mut)]">
                Sinh vật ưa hợp: {focused.def.preferredHelpers.map((h) => HELPERS[h].name).join(', ')}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink)]">Tiến trình khám phá</div>
              <div className="tabular-nums text-[var(--ink)]">
                Thông thạo cấp {focused.region.regionalMasteryLevel}/5 ({focused.region.regionalMasteryXp} XP)
              </div>
              <div className="tabular-nums text-[var(--mut)]">
                Thu hoạch: {focused.region.totalRegionalHarvests} · Hợp vùng: {focused.region.adaptedHarvests}
              </div>
              <div className="tabular-nums text-[var(--mut)]">
                Đa dạng cao nhất: {focused.region.maxBiodiversityReached}/100
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-bold text-[var(--ink)]">Nhóm cây thích nghi tự nhiên</div>
            <p className="text-[var(--mut)]">
              {focused.def.nativePlantTags.map(getPlantTagLabel).join(' · ')}
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--line)]">
            <div className="font-bold text-[var(--ink)]">Hồ sơ khám phá thực tế ({focused.region.journal.length})</div>
            {focused.region.journal.length === 0 ? (
              <p className="text-[var(--mut)]">Chưa có ghi chép khám phá nào cho vùng đất này.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {focused.region.journal.map((rec) => (
                  <div key={rec.id} className="rounded-lg bg-[var(--paper-alt)] border border-[var(--line)] px-3 py-2">
                    <div className="font-bold text-[var(--ink)]">{rec.title}</div>
                    <div className="text-[11px] text-[var(--mut)]">{rec.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="grid gap-5 lg:grid-cols-12 items-start">
      {/* Interactive 2D World Map */}
      <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 shadow-[0_3px_0_var(--line)] space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-lg text-[var(--ink)] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[var(--green)]" />
              Bản đồ thế giới Vườn Mầm
            </h3>
            <p className="text-xs text-[var(--mut)]">
              Chọn một vùng đất để xem khí hậu, sinh thái, nhiệm vụ và chuyển sang khu vườn tương ứng (tối đa 36 luống).
            </p>
          </div>
          <span className="text-xs font-semibold text-[var(--mut)] tabular-nums">
            Đã mở {overview.filter((o) => o.region.unlocked).length}/{REGION_ORDER.length} vùng
          </span>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-[var(--line)] bg-gradient-to-br from-[#e7f3df] via-[#f4eedc] to-[#dff0f4] dark:from-[#1f2e24] dark:via-[#26231e] dark:to-[#1d2b31] aspect-[16/10]">
          <svg viewBox="0 0 100 100" className="w-full h-full" role="img" aria-label="Bản đồ 5 vùng sinh thái">
            {/* Soft terrain shapes */}
            <ellipse cx="48" cy="56" rx="22" ry="18" fill="rgba(134,194,95,0.28)" />
            <ellipse cx="76" cy="34" rx="18" ry="16" fill="rgba(5,150,105,0.25)" />
            <ellipse cx="24" cy="28" rx="19" ry="15" fill="rgba(99,102,241,0.18)" />
            <ellipse cx="74" cy="74" rx="19" ry="15" fill="rgba(14,165,233,0.22)" />
            <ellipse cx="24" cy="74" rx="19" ry="15" fill="rgba(217,119,6,0.2)" />

            {/* Exploration paths from Home Region */}
            {REGION_ORDER.filter((r) => r !== 'dong_bang_phu_sa').map((rid) => {
              const target = REGION_DEFS[rid];
              const home = REGION_DEFS.dong_bang_phu_sa;
              const unlocked = world.regions[rid].unlocked;
              return (
                <line
                  key={`path-${rid}`}
                  x1={home.mapPos.x}
                  y1={home.mapPos.y}
                  x2={target.mapPos.x}
                  y2={target.mapPos.y}
                  stroke={unlocked ? target.themeColor : '#94a3b8'}
                  strokeWidth={unlocked ? 1.1 : 0.7}
                  strokeDasharray={unlocked ? undefined : '2 2'}
                  opacity={unlocked ? 0.75 : 0.55}
                />
              );
            })}

            {/* Region Nodes */}
            {overview.map(({ def, region, status, env, isActive }) => {
              const selected = focusedId === def.regionId;
              const nodeColor = region.unlocked ? def.themeColor : '#64748b';
              return (
                <g
                  key={def.regionId}
                  onClick={() => setFocusedId(def.regionId)}
                  className="cursor-pointer"
                >
                  {(selected || isActive) && (
                    <circle
                      cx={def.mapPos.x}
                      cy={def.mapPos.y}
                      r={selected ? 9.5 : 8}
                      fill="none"
                      stroke={nodeColor}
                      strokeWidth={selected ? 1.2 : 0.8}
                      opacity={0.65}
                    />
                  )}
                  <circle
                    cx={def.mapPos.x}
                    cy={def.mapPos.y}
                    r={6.2}
                    fill={nodeColor}
                    stroke="#ffffff"
                    strokeWidth={1.1}
                  />
                  <text
                    x={def.mapPos.x}
                    y={def.mapPos.y + 11.2}
                    textAnchor="middle"
                    fontSize="4.1"
                    fontWeight="700"
                    fill="var(--ink)"
                  >
                    {def.shortName}
                  </text>
                  <text
                    x={def.mapPos.x}
                    y={def.mapPos.y + 15.2}
                    textAnchor="middle"
                    fontSize="3.1"
                    fill="var(--mut)"
                  >
                    {region.unlocked ? `${env.currentTemperature}°C · C${region.regionalMasteryLevel}` : 'Khóa'}
                  </text>
                  {!region.unlocked && (
                    <text
                      x={def.mapPos.x}
                      y={def.mapPos.y + 1.5}
                      textAnchor="middle"
                      fontSize="4.2"
                      fill="#ffffff"
                    >
                      🔒
                    </text>
                  )}
                  {status === 'fully_restored' && (
                    <text
                      x={def.mapPos.x}
                      y={def.mapPos.y + 1.6}
                      textAnchor="middle"
                      fontSize="4.2"
                      fill="#fef08a"
                    >
                      ★
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Compact region quick-select strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          {overview.map(({ def, region, isActive, plotCount }) => (
            <button
              key={def.regionId}
              onClick={() => setFocusedId(def.regionId)}
              className={`rounded-xl p-2 border text-left cursor-pointer transition-colors ${
                focusedId === def.regionId
                  ? 'bg-[var(--paper-alt)] border-[var(--ink)]'
                  : 'bg-[var(--paper)] border-[var(--line)]'
              }`}
            >
              <div className="font-bold text-[var(--ink)] truncate flex items-center gap-1">
                {!region.unlocked ? <Lock className="w-3 h-3 text-[var(--mut)] shrink-0" /> : <MapPin className="w-3 h-3 shrink-0" style={{ color: def.themeColor }} />}
                {def.shortName}
              </div>
              <div className="text-[11px] text-[var(--mut)] tabular-nums">
                {region.unlocked ? `${plotCount}/${def.maxPlots} ô${isActive ? ' · Đang ở' : ''}` : 'Chưa mở'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Region Detail Panel */}
      <div className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 shadow-[0_3px_0_var(--line)] space-y-4 text-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-xl text-[var(--ink)]" style={{ color: focused.def.themeColor }}>
              {focused.def.regionName}
            </h3>
            <span className={`font-bold ${stMeta.cls}`}>{stMeta.label}</span>
          </div>
          <div className="text-[11px] font-semibold text-[var(--mut)]">{focused.def.classification}</div>
          <p className="text-[var(--ink)] leading-relaxed">{focused.def.description}</p>
        </div>

        {/* Local Environment Snapshot */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--paper-alt)] p-3 tabular-nums">
          <div className="flex items-center gap-1.5">
            <Thermometer className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{focused.env.currentTemperature}°C · {focused.env.weatherName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Droplets className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Ẩm khí {focused.env.humidity}% · Mưa {focused.env.rainfall}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-yellow-600 shrink-0" />
            <span>Ánh sáng {focused.env.sunlight}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            {focused.env.weatherCondition === 'fog' ? (
              <CloudFog className="w-4 h-4 text-indigo-500 shrink-0" />
            ) : (
              <Wind className="w-4 h-4 text-teal-600 shrink-0" />
            )}
            <span>Gió {focused.env.windSpeed} km/g</span>
          </div>
        </div>

        <div className="text-[11px] text-[var(--mut)] space-y-1">
          <div>
            Đất chủ đạo: <strong className="text-[var(--ink)]">{focused.def.soilDistribution.map((s) => SOIL_TYPES[s].shortName).join(', ')}</strong>
          </div>
          <div>
            Cây hợp vùng: <strong className="text-[var(--ink)]">{focused.def.nativePlantTags.slice(0, 6).map(getPlantTagLabel).join(', ')}</strong>
          </div>
          {focused.def.waterloggedWarningNote && (
            <div className="text-amber-700 dark:text-amber-300 font-medium">{focused.def.waterloggedWarningNote}</div>
          )}
        </div>

        {!focused.region.unlocked ? (
          <div className="space-y-3 pt-3 border-t border-[var(--line)]">
            <div className="font-bold text-[var(--ink)] flex items-center gap-1.5">
              <Lock className="w-4 h-4" />
              Điều kiện mở khóa
            </div>
            <div className="space-y-2">
              {unlockCheck.items.map((item) => (
                <div key={item.label} className="space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span className={item.met ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[var(--ink)]'}>
                      {item.label}
                    </span>
                    <span className="font-bold text-[var(--mut)]">
                      {item.current}/{item.target}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--line)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.met ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min(100, Math.round((item.current / Math.max(1, item.target)) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {unlockCheck.canUnlock ? (
              <button
                onClick={() => onUnlockRegion(focused.def.regionId)}
                className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white font-bold text-sm shadow-[0_3px_0_var(--green-dark)] cursor-pointer"
              >
                Mở khóa vùng đất ({focused.def.unlockRequirements.coinCost} xu)
              </button>
            ) : (
              <div className="text-[11px] text-[var(--mut)] text-center">
                Hoàn thành đủ điều kiện trên để mở khóa khu vực này.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 pt-3 border-t border-[var(--line)]">
            <div className="flex items-center justify-between tabular-nums">
              <span className="font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Trees className="w-4 h-4 text-[var(--green)]" />
                Thông thạo cấp {focused.region.regionalMasteryLevel}/5
              </span>
              <span className="text-[var(--mut)]">
                Đa dạng: <strong className="text-[var(--ink)]">{focused.biodiversity}/100</strong>
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  backgroundColor: focused.def.themeColor,
                  width: `${Math.min(100, Math.round((focused.region.regionalMasteryXp / Math.max(1, xpTarget)) * 100))}%`,
                }}
              />
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[var(--ink)]">Nhiệm vụ khám phá vùng</div>
              {missions.map((m) => {
                const prog = focused.region.missions[m.missionId] || { progress: 0, completed: false, claimed: false };
                return (
                  <div key={m.missionId} className="rounded-xl bg-[var(--paper-alt)] border border-[var(--line)] p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--ink)] truncate">{m.title}</div>
                      <div className="text-[11px] text-[var(--mut)] tabular-nums">
                        {prog.progress}/{m.target} · +{m.reward.masteryXp} XP
                        {m.reward.coin ? ` · +${m.reward.coin} xu` : ''}
                        {m.reward.tk ? ` · +${m.reward.tk} vé` : ''}
                      </div>
                    </div>
                    {prog.claimed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : prog.completed ? (
                      <button
                        onClick={() => onClaimMission(focused.def.regionId, m.missionId)}
                        className="btn-tactile px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold shrink-0 cursor-pointer"
                      >
                        Nhận
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => {
                if (!focused.isActive) onSelectRegion(focused.def.regionId);
                onEnterGarden();
              }}
              className="btn-tactile w-full py-2.5 rounded-xl bg-[var(--green)] text-white font-bold text-sm shadow-[0_3px_0_var(--green-dark)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sprout className="w-4 h-4" />
              {focused.isActive ? `Đang ở ${focused.def.shortName} — Xem vườn` : `Di chuyển đến ${focused.def.shortName}`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
