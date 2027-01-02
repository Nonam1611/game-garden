import React, { useMemo, useRef, useState } from 'react';
import { Eye, Layers, Microscope, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { PLANTS } from '../game/data';
import {
  CELL_ORGANELLES,
  MICROSCOPE_SLIDES,
  PLANT_ORGANS,
  PLANT_TISSUES,
} from '../game/researchData';
import { getPlantScientificProfile } from '../game/research';
import type { PlantOrganDef, CellOrganelleDef } from '../game/types';

function project3d(
  p: { x: number; y: number; z: number },
  yawDeg: number,
  pitchDeg: number,
  zoom: number
) {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  const persp = 320 / (320 - z2);
  return {
    sx: 180 + x1 * persp * zoom,
    sy: 150 + y2 * persp * zoom,
    scale: persp * zoom,
    depth: z2,
  };
}

interface PlantExplorer3DProps {
  plantId: string;
  onMarkAnatomyStudied?: () => void;
}

export const PlantExplorer3D: React.FC<PlantExplorer3DProps> = ({
  plantId,
  onMarkAnatomyStudied,
}) => {
  const [subTab, setSubTab] = useState<'whole' | 'tissue' | 'cell' | 'microscope'>('whole');
  const [yaw, setYaw] = useState(18);
  const [pitch, setPitch] = useState(10);
  const [zoom, setZoom] = useState(1);
  const [cutaway, setCutaway] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [mode2d, setMode2d] = useState(false);
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const [selectedOrganId, setSelectedOrganId] = useState<PlantOrganDef['id']>('leaf');

  // Cell explorer state
  const [cellView, setCellView] = useState<'normal' | 'chloroplast' | 'membrane' | 'vacuole'>('normal');
  const [selectedOrgId, setSelectedOrgId] = useState<CellOrganelleDef['id']>('chloroplast');

  // Tissue & Microscope state
  const [selectedTissueId, setSelectedTissueId] = useState(PLANT_TISSUES[0].id);
  const [slideId, setSlideId] = useState(MICROSCOPE_SLIDES[0].id);
  const [magIdx, setMagIdx] = useState(1);

  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const profile = useMemo(() => getPlantScientificProfile(plantId), [plantId]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (mode2d) return;
    dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setYaw(dragRef.current.yaw + dx * 0.65);
    setPitch(Math.max(-55, Math.min(55, dragRef.current.pitch + dy * 0.45)));
  };
  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setYaw(18);
    setPitch(10);
    setZoom(1);
    setCutaway(false);
    setExploded(false);
  };

  const toggleLayer = (layer: string) => {
    setHiddenLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const activeOrgan = PLANT_ORGANS.find((o) => o.id === selectedOrganId) || PLANT_ORGANS[0];
  const activeOrganelle = CELL_ORGANELLES.find((o) => o.id === selectedOrgId) || CELL_ORGANELLES[0];
  const activeTissue = PLANT_TISSUES.find((t) => t.id === selectedTissueId) || PLANT_TISSUES[0];
  const activeSlide = MICROSCOPE_SLIDES.find((s) => s.id === slideId) || MICROSCOPE_SLIDES[0];
  const curMag = activeSlide.magnifications[Math.min(magIdx, activeSlide.magnifications.length - 1)];

  // Project whole plant organs
  const projectedOrgans = useMemo(() => {
    const expMult = exploded ? 1.42 : 1;
    return PLANT_ORGANS.filter((o) => !hiddenLayers[o.layer])
      .map((o) => {
        const pos = mode2d
          ? { x: o.pos3d.x * expMult, y: o.pos3d.y * expMult, z: 0 }
          : { x: o.pos3d.x * expMult, y: o.pos3d.y * expMult, z: o.pos3d.z * expMult };
        const pr = mode2d
          ? { sx: 180 + pos.x * zoom, sy: 150 + pos.y * zoom, scale: zoom, depth: 0 }
          : project3d(pos, yaw, pitch, zoom);
        return { organ: o, ...pr };
      })
      .sort((a, b) => a.depth - b.depth);
  }, [yaw, pitch, zoom, exploded, hiddenLayers, mode2d]);

  // Project cell organelles
  const projectedOrganelles = useMemo(() => {
    const expMult = exploded ? 1.25 : 1;
    return CELL_ORGANELLES.map((o) => {
      const pos = mode2d
        ? { x: o.pos3d.x * expMult, y: o.pos3d.y * expMult, z: 0 }
        : { x: o.pos3d.x * expMult, y: o.pos3d.y * expMult, z: o.pos3d.z * expMult };
      const pr = mode2d
        ? { sx: 180 + pos.x * zoom, sy: 150 + pos.y * zoom, scale: zoom, depth: 0 }
        : project3d(pos, yaw, pitch, zoom);
      return { organelle: o, ...pr };
    }).sort((a, b) => a.depth - b.depth);
  }, [yaw, pitch, zoom, exploded, mode2d]);

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--paper)] border border-[var(--line)]">
          {[
            { id: 'whole', label: 'Cây hoàn chỉnh' },
            { id: 'tissue', label: 'Mô thực vật' },
            { id: 'cell', label: 'Tế bào thực vật' },
            { id: 'microscope', label: 'Kính hiển vi ảo' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                subTab === t.id ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {onMarkAnatomyStudied && (
          <button
            onClick={onMarkAnatomyStudied}
            className="px-3 py-1.5 rounded-xl bg-[var(--paper)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--paper-alt)] cursor-pointer whitespace-nowrap"
          >
            Lưu đã khảo sát giải phẫu ({profile.commonName})
          </button>
        )}
      </div>

      {/* WHOLE PLANT EXPLORER */}
      {subTab === 'whole' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <h4 className="font-display font-bold text-base text-[var(--ink)]">
                  Mô hình giải phẫu: {profile.commonName}
                </h4>
                <div className="text-[var(--mut)]">
                  {profile.taxonomicLabel} · {mode2d ? 'Sơ đồ 2D' : 'Kéo chuột để xoay mô hình'}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.12).toFixed(2))))}
                  className="p-1.5 rounded-lg border border-[var(--line)] cursor-pointer"
                  aria-label="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.12).toFixed(2))))}
                  className="p-1.5 rounded-lg border border-[var(--line)] cursor-pointer"
                  aria-label="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={resetView}
                  className="p-1.5 rounded-lg border border-[var(--line)] cursor-pointer"
                  aria-label="Đặt lại góc nhìn"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                onClick={() => setCutaway((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  cutaway ? 'bg-[var(--green)] text-white border-transparent' : 'border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                Mặt cắt
              </button>
              <button
                onClick={() => setExploded((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  exploded ? 'bg-[var(--green)] text-white border-transparent' : 'border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                Tách lớp
              </button>
              <button
                onClick={() => setMode2d((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  mode2d ? 'bg-slate-700 text-white border-transparent' : 'border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                {mode2d ? 'Chế độ 2D (Fallback)' : 'Chế độ 3D chiếu'}
              </button>
              {(['underground', 'support', 'canopy', 'reproduction'] as const).map((layer) => (
                <button
                  key={layer}
                  onClick={() => toggleLayer(layer)}
                  className={`px-2 py-1 rounded-lg border cursor-pointer inline-flex items-center gap-1 ${
                    hiddenLayers[layer] ? 'opacity-45 line-through border-[var(--line)]' : 'border-[var(--line)] text-[var(--mut)]'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  {layer === 'underground' ? 'Rễ' : layer === 'support' ? 'Thân' : layer === 'canopy' ? 'Lá' : 'Sinh sản'}
                </button>
              ))}
            </div>

            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`rounded-xl border border-[var(--line)] bg-gradient-to-b from-[#edf6ec] via-[#f6f1e4] to-[#e4d5c3] dark:from-[#1b2820] dark:via-[#22211d] dark:to-[#2b221b] select-none touch-none ${
                mode2d ? '' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              <svg viewBox="0 0 360 300" className="w-full h-auto" role="img" aria-label="Mô hình giải phẫu thực vật tương tác">
                {/* Soil horizon */}
                <line x1="20" y1="205" x2="340" y2="205" stroke="#8b6f4e" strokeWidth="1.5" strokeDasharray="4 4" />
                <text x="30" y="218" fontSize="9" fill="#7c5c3d">Mặt đất</text>

                {/* Connecting stem lines */}
                {!hiddenLayers.support && !hiddenLayers.underground && (
                  <line x1="180" y1="175" x2="180" y2="232" stroke="#588157" strokeWidth={cutaway ? 8 : 6} strokeLinecap="round" />
                )}
                {cutaway && !hiddenLayers.support && (
                  <g>
                    <line x1="178" y1="110" x2="178" y2="225" stroke="#0284c7" strokeWidth="2.5" opacity="0.85" />
                    <line x1="182" y1="110" x2="182" y2="225" stroke="#d97706" strokeWidth="2.5" opacity="0.85" />
                  </g>
                )}

                {projectedOrgans.map(({ organ, sx, sy, scale }) => {
                  const selected = selectedOrganId === organ.id;
                  const label =
                    organ.id === 'reproductive' && !profile.hasTrueFlowers
                      ? 'Thể bào tử'
                      : organ.name;
                  return (
                    <g
                      key={organ.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrganId(organ.id);
                      }}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={sx}
                        cy={sy}
                        r={organ.pos3d.r * scale}
                        fill={organ.color}
                        fillOpacity={cutaway ? 0.65 : 0.9}
                        stroke={selected ? '#111827' : '#ffffff'}
                        strokeWidth={selected ? 2.8 : 1.4}
                      />
                      {cutaway && (
                        <circle
                          cx={sx}
                          cy={sy}
                          r={organ.pos3d.r * scale * 0.5}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.2"
                          strokeDasharray="3 2"
                        />
                      )}
                      <text
                        x={sx}
                        y={sy + organ.pos3d.r * scale + 12}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={selected ? '800' : '600'}
                        fill="var(--ink)"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            {cutaway && (
              <div className="text-[11px] text-[var(--mut)]">
                Chú thích mặt cắt: Xanh dương = Mạch gỗ (Xylem, dẫn nước/khoáng lên) · Cam = Mạch rây (Phloem, dẫn đường).
              </div>
            )}
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3 text-xs">
            <div className="space-y-0.5">
              <div className="text-[11px] text-[var(--mut)]">{activeOrgan.scientificName}</div>
              <h4 className="font-display font-bold text-lg text-[var(--ink)]">
                {activeOrgan.id === 'reproductive' && !profile.hasTrueFlowers
                  ? 'Cơ quan bào tử (không có hoa)'
                  : activeOrgan.name}
              </h4>
              <p className="text-[var(--ink)] leading-relaxed">{activeOrgan.summary}</p>
            </div>

            <div className="space-y-1 pt-2 border-t border-[var(--line)]">
              <div className="font-bold text-[var(--ink)]">Chức năng chính</div>
              <ul className="list-disc pl-4 space-y-1 text-[var(--mut)]">
                {activeOrgan.functions.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink)]">Quan sát mặt cắt</div>
              <p className="text-[var(--mut)]">{activeOrgan.cutawayNote}</p>
            </div>

            {!profile.hasTrueFlowers && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3 text-amber-800 dark:text-amber-300">
                <strong>Lưu ý phân loại học:</strong> {activeOrgan.nonFloweringNote}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--line)]">
              {PLANT_ORGANS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedOrganId(o.id)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] font-semibold ${
                    selectedOrganId === o.id
                      ? 'bg-[var(--green)] text-white border-transparent'
                      : 'border-[var(--line)] text-[var(--ink)]'
                  }`}
                >
                  {o.id === 'reproductive' && !profile.hasTrueFlowers ? 'Bào tử' : o.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TISSUE EXPLORER */}
      {subTab === 'tissue' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-2">
            {(['meristematic', 'dermal', 'ground', 'vascular'] as const).map((grp) => {
              const items = PLANT_TISSUES.filter((t) => t.group === grp);
              return (
                <div key={grp} className="rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-3 space-y-1.5">
                  <div className="text-xs font-bold text-[var(--mut)]">{items[0].groupLabel}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTissueId(t.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          selectedTissueId === t.id
                            ? 'bg-[var(--green)] text-white border-transparent'
                            : 'bg-[var(--paper-alt)] text-[var(--ink)] border-[var(--line)]'
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-5 space-y-3 text-xs">
            <div>
              <div className="text-[11px] text-[var(--mut)]">{activeTissue.groupLabel} · {activeTissue.scientificName}</div>
              <h4 className="font-display font-bold text-xl text-[var(--ink)]">{activeTissue.name}</h4>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
                <div className="font-bold text-[var(--ink)]">Vị trí</div>
                <p className="text-[var(--mut)]">{activeTissue.location}</p>
              </div>
              <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
                <div className="font-bold text-[var(--ink)]">Cấu tạo cơ bản</div>
                <p className="text-[var(--mut)]">{activeTissue.structure}</p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-[var(--ink)]">Chức năng</div>
              <ul className="list-disc pl-4 space-y-1 text-[var(--mut)]">
                {activeTissue.functions.map((f) => <li key={f}>{f}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-[var(--ink)]">
              <strong>Ghi chú mô phỏng:</strong> {activeTissue.simulationNote}
            </div>
            <div className="text-[var(--mut)]">
              Ví dụ trong bộ sưu tập:{' '}
              <strong className="text-[var(--ink)]">
                {activeTissue.examplePlantIds.map((id) => PLANTS[id]?.n || id).join(', ')}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* PLANT CELL EXPLORER */}
      {subTab === 'cell' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--paper-alt)] border border-[var(--line)]">
                {[
                  { id: 'normal', label: 'Toàn tế bào' },
                  { id: 'chloroplast', label: 'Lục lạp' },
                  { id: 'membrane', label: 'Màng sinh chất' },
                  { id: 'vacuole', label: 'Không bào' },
                ].map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      const next = v.id as typeof cellView;
                      setCellView(next);
                      if (next === 'chloroplast') setSelectedOrgId('chloroplast');
                      if (next === 'membrane') setSelectedOrgId('cell_membrane');
                      if (next === 'vacuole') setSelectedOrgId('vacuole');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      cellView === v.id ? 'bg-[var(--green)] text-white' : 'text-[var(--mut)]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setMode2d((v) => !v)}
                className="px-2.5 py-1 rounded-lg border border-[var(--line)] text-[11px] font-semibold cursor-pointer"
              >
                {mode2d ? '2D' : '3D chiếu'}
              </button>
            </div>

            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="rounded-xl border border-[var(--line)] bg-gradient-to-br from-[#e7f5ee] to-[#e0f2fe] dark:from-[#162620] dark:to-[#17232c] select-none touch-none cursor-grab active:cursor-grabbing"
            >
              <svg viewBox="0 0 360 300" className="w-full h-auto" role="img" aria-label="Mô hình tế bào thực vật">
                {/* Cell wall polygon frame */}
                <polygon
                  points="92,42 268,42 308,150 268,258 92,258 52,150"
                  fill="#d8f3dc"
                  fillOpacity="0.45"
                  stroke="#40916c"
                  strokeWidth={cellView === 'normal' ? 7 : 4}
                />
                <polygon
                  points="100,50 260,50 296,150 260,250 100,250 64,150"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth={cellView === 'membrane' ? 4.5 : 2}
                  strokeDasharray={cellView === 'membrane' ? '6 3' : undefined}
                />

                {projectedOrganelles
                  .filter((o) => o.organelle.id !== 'cell_wall' && o.organelle.id !== 'cell_membrane')
                  .map(({ organelle, sx, sy, scale }) => {
                    const selected = selectedOrgId === organelle.id;
                    const focused =
                      cellView === 'normal' || organelle.viewHighlight === cellView || selected;
                    return (
                      <g
                        key={organelle.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrgId(organelle.id);
                        }}
                        className="cursor-pointer"
                        opacity={focused ? 1 : 0.3}
                      >
                        <circle
                          cx={sx}
                          cy={sy}
                          r={organelle.pos3d.r * scale * (cellView === organelle.viewHighlight && cellView !== 'normal' ? 1.25 : 1)}
                          fill={organelle.color}
                          fillOpacity={organelle.id === 'vacuole' ? 0.55 : 0.9}
                          stroke={selected ? '#111827' : '#ffffff'}
                          strokeWidth={selected ? 2.5 : 1.2}
                        />
                        <text
                          x={sx}
                          y={sy + organelle.pos3d.r * scale + 11}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight={selected ? '800' : '600'}
                          fill="var(--ink)"
                        >
                          {organelle.name}
                        </text>
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3 text-xs">
            <div>
              <div className="text-[11px] text-[var(--mut)]">{activeOrganelle.scientificName}</div>
              <h4 className="font-display font-bold text-lg text-[var(--ink)]">{activeOrganelle.name}</h4>
              <p className="text-[var(--ink)] mt-1 leading-relaxed">{activeOrganelle.functionSummary}</p>
            </div>
            <div className="rounded-xl bg-[var(--paper-alt)] p-3 space-y-1">
              <div className="font-bold text-[var(--ink)]">Cấu trúc</div>
              <p className="text-[var(--mut)]">{activeOrganelle.structure}</p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-[var(--ink)]">Liên kết bào quan</div>
              <ul className="list-disc pl-4 space-y-1 text-[var(--mut)]">
                {activeOrganelle.interactions.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div className="flex flex-wrap gap-1 pt-2 border-t border-[var(--line)]">
              {CELL_ORGANELLES.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedOrgId(o.id)}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    selectedOrgId === o.id
                      ? 'bg-[var(--green)] text-white border-transparent'
                      : 'border-[var(--line)] text-[var(--ink)]'
                  }`}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MICROSCOPIC OBSERVATION */}
      {subTab === 'microscope' && (
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display font-bold text-base text-[var(--ink)] flex items-center gap-1.5">
                <Microscope className="w-4 h-4 text-[var(--green)]" />
                {activeSlide.name} ({curMag}×)
              </div>
              <div className="flex gap-1">
                {activeSlide.magnifications.map((m, idx) => (
                  <button
                    key={m}
                    onClick={() => setMagIdx(idx)}
                    className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer tabular-nums ${
                      curMag === m ? 'bg-[var(--green)] text-white border-transparent' : 'border-[var(--line)] text-[var(--ink)]'
                    }`}
                  >
                    {m}×
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#0f1f18] p-4 flex items-center justify-center relative">
              <svg viewBox="0 0 260 260" className="w-full max-w-[280px] h-auto">
                <defs>
                  <clipPath id="lens-clip">
                    <circle cx="130" cy="130" r="112" />
                  </clipPath>
                </defs>
                <circle cx="130" cy="130" r="116" fill="#052e16" stroke="#6ee7b7" strokeWidth="3" />
                <g clipPath="url(#lens-clip)">
                  <rect width="260" height="260" fill="#dcfce7" />
                  <g
                    transform={`translate(130 130) scale(${curMag === 1000 ? 1.85 : curMag === 400 ? 1.45 : curMag === 100 ? 1.12 : 0.85}) translate(-130 -130)`}
                  >
                    {activeSlide.id === 'stem_cross' || activeSlide.id === 'root_cross' ? (
                      <>
                        <circle cx="130" cy="130" r="88" fill="#86efac" stroke="#166534" strokeWidth="5" />
                        <circle cx="130" cy="130" r="56" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" strokeDasharray="4 2" />
                        {[0, 60, 120, 180, 240, 300].map((deg) => {
                          const rad = (deg * Math.PI) / 180;
                          return (
                            <g key={deg}>
                              <circle cx={130 + Math.cos(rad) * 34} cy={130 + Math.sin(rad) * 34} r="9" fill="#0284c7" opacity="0.82" />
                              <circle cx={130 + Math.cos(rad) * 46} cy={130 + Math.sin(rad) * 46} r="6" fill="#d97706" opacity="0.85" />
                            </g>
                          );
                        })}
                      </>
                    ) : activeSlide.id === 'chloroplast_detail' ? (
                      <>
                        <ellipse cx="130" cy="130" rx="82" ry="48" fill="#22c55e" stroke="#14532d" strokeWidth="4" />
                        {[-42, -8, 28].map((dx) => (
                          <g key={dx}>
                            <rect x={120 + dx} y="102" width="20" height="8" rx="3" fill="#14532d" />
                            <rect x={120 + dx} y="114" width="20" height="8" rx="3" fill="#14532d" />
                            <rect x={120 + dx} y="126" width="20" height="8" rx="3" fill="#14532d" />
                            <rect x={120 + dx} y="138" width="20" height="8" rx="3" fill="#14532d" />
                          </g>
                        ))}
                      </>
                    ) : (
                      <>
                        {[-60, 0, 60].map((dy) =>
                          [-60, 0, 60].map((dx) => (
                            <rect
                              key={`${dx}-${dy}`}
                              x={102 + dx}
                              y={102 + dy}
                              width="56"
                              height="56"
                              rx="10"
                              fill="#86efac"
                              stroke="#166534"
                              strokeWidth="2.5"
                            />
                          ))
                        )}
                        <ellipse cx="122" cy="130" rx="9" ry="16" fill="#15803d" />
                        <ellipse cx="138" cy="130" rx="9" ry="16" fill="#15803d" />
                        <ellipse cx="130" cy="130" rx="4" ry="11" fill="#dbeafe" />
                      </>
                    )}
                  </g>
                </g>
                {/* Scale bar */}
                <line x1="175" y1="226" x2="225" y2="226" stroke="#ffffff" strokeWidth="2.5" />
                <text x="200" y="240" textAnchor="middle" fontSize="10" fill="#ecfdf5" fontWeight="700">
                  {activeSlide.scaleBarUm[curMag] || '50 µm'}
                </text>
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[var(--paper)] border border-[var(--line)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {MICROSCOPE_SLIDES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSlideId(s.id);
                    setMagIdx(0);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    slideId === s.id
                      ? 'bg-[var(--green)] text-white border-transparent'
                      : 'bg-[var(--paper-alt)] border-[var(--line)] text-[var(--ink)]'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[var(--line)] space-y-1">
              <div className="text-[var(--mut)]">{activeSlide.specimenLabel}</div>
              <div className="font-bold text-[var(--ink)] flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[var(--green)]" />
                Cấu trúc quan sát được
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[var(--mut)]">
                {activeSlide.keyStructures.map((k) => <li key={k}>{k}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-[var(--paper-alt)] p-3 text-[var(--ink)]">
              {activeSlide.observationNote}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
