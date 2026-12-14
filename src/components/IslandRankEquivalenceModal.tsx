import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowRight,
  Sparkles,
  Scale,
  TrendingUp,
  Trophy,
  Compass
} from 'lucide-react';
import {
  IslaId,
  ISLAS_METADATA,
  ISLAS_NO_VERDEGAL,
  NOMBRES_RANGOS,
  UMBRALES_ISLAS,
  normalizeIslaId,
  calcularEquivalenciaVerdegal,
  obtenerEquivalenciaPorRango,
  construirTablaEquivalenciaVerdegal,
  getCategoriaRango,
  NombreRango
} from '../data/islandRanks';
import { getRankPokeballUrl } from '../services/pokeApiService';

interface IslandRankEquivalenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentIslandRaw: string;
  currentCalibratedVigor?: number;
  projectedSundayVigor?: number;
}

type ConsultMode = 'rank' | 'vigor';
type TierCategory = 'Todas' | 'Común' | 'Súper' | 'Ultra' | 'Máster';

function getTierBadgeStyle(rango: NombreRango): string {
  if (rango.startsWith('Máster')) {
    return 'bg-purple-500/25 text-purple-100 border-purple-400/40';
  }
  if (rango.startsWith('Ultra')) {
    return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35';
  }
  if (rango.startsWith('Súper')) {
    return 'bg-sky-500/20 text-sky-200 border-sky-400/35';
  }
  return 'bg-white/10 text-slate-200 border-white/15';
}

export const IslandRankEquivalenceModal: React.FC<IslandRankEquivalenceModalProps> = ({
  isOpen,
  onClose,
  currentIslandRaw,
  currentCalibratedVigor = 0,
  projectedSundayVigor = 0
}) => {
  const normalizedCurrent = normalizeIslaId(currentIslandRaw);
  const defaultIsland: IslaId = normalizedCurrent !== 'verdegal' ? normalizedCurrent : 'lazulita';

  const [selectedIsland, setSelectedIsland] = useState<IslaId>(defaultIsland);
  const [mode, setMode] = useState<ConsultMode>(currentCalibratedVigor > 0 ? 'vigor' : 'rank');
  const [selectedRankIdx, setSelectedRankIdx] = useState<number>(10); // Ultra 1 default
  const [selectedTierTab, setSelectedTierTab] = useState<'Común' | 'Súper' | 'Ultra' | 'Máster'>('Ultra');
  const [vigorInput, setVigorInput] = useState<number>(
    currentCalibratedVigor > 0 ? currentCalibratedVigor : projectedSundayVigor > 0 ? projectedSundayVigor : 250000
  );
  const [tableFilter, setTableFilter] = useState<TierCategory>('Todas');

  // Re-sync when modal opens so it always reflects the user's latest island & points
  useEffect(() => {
    if (!isOpen) return;
    const norm = normalizeIslaId(currentIslandRaw);
    const nextIsland: IslaId = norm !== 'verdegal' ? norm : 'lazulita';
    setSelectedIsland(nextIsland);

    if (currentCalibratedVigor > 0) {
      setVigorInput(currentCalibratedVigor);
      setMode('vigor');
      const eq = calcularEquivalenciaVerdegal(nextIsland, currentCalibratedVigor);
      setSelectedRankIdx(eq.estadoIsla.indiceRango);
      setSelectedTierTab(getCategoriaRango(eq.estadoIsla.rangoActual));
    } else if (projectedSundayVigor > 0) {
      setVigorInput(projectedSundayVigor);
      const eq = calcularEquivalenciaVerdegal(nextIsland, projectedSundayVigor);
      setSelectedRankIdx(eq.estadoIsla.indiceRango);
      setSelectedTierTab(getCategoriaRango(eq.estadoIsla.rangoActual));
    }
  }, [isOpen, currentIslandRaw, currentCalibratedVigor, projectedSundayVigor]);

  // Prevent background scroll when open
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const islandMeta = ISLAS_METADATA[selectedIsland];
  const fullTable = useMemo(() => construirTablaEquivalenciaVerdegal(selectedIsland), [selectedIsland]);

  const rankEquivalence = useMemo(
    () => obtenerEquivalenciaPorRango(selectedIsland, selectedRankIdx),
    [selectedIsland, selectedRankIdx]
  );

  const vigorEquivalence = useMemo(
    () => calcularEquivalenciaVerdegal(selectedIsland, vigorInput),
    [selectedIsland, vigorInput]
  );

  const todayRankIdxOnSelected = useMemo(() => {
    if (currentCalibratedVigor <= 0) return -1;
    return calcularEquivalenciaVerdegal(selectedIsland, currentCalibratedVigor).estadoIsla.indiceRango;
  }, [selectedIsland, currentCalibratedVigor]);

  const sundayRankIdxOnSelected = useMemo(() => {
    if (projectedSundayVigor <= 0) return -1;
    return calcularEquivalenciaVerdegal(selectedIsland, projectedSundayVigor).estadoIsla.indiceRango;
  }, [selectedIsland, projectedSundayVigor]);

  const filteredTable = useMemo(() => {
    if (tableFilter === 'Todas') return fullTable;
    return fullTable.filter(row => row.categoria === tableFilter);
  }, [fullTable, tableFilter]);

  const rankChoicesForTier = useMemo(() => {
    return NOMBRES_RANGOS.map((name, idx) => ({ name, idx }))
      .filter(item => getCategoriaRango(item.name) === selectedTierTab);
  }, [selectedTierTab]);

  if (!isOpen) return null;

  const isSameAsActiveIsland = selectedIsland === normalizedCurrent;

  return createPortal(
    <div className="fixed inset-0 z-[125] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div className="glass-dreamy rounded-[32px] border border-emerald-400/30 w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl relative my-auto overflow-hidden bg-gradient-to-br from-emerald-950/90 via-indigo-950/95 to-slate-950/95 animate-dreamy-tab-enter">
        {/* Ambient Glows */}
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-4 sm:p-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-md relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-teal-500/25 border border-emerald-400/40 flex items-center justify-center text-xl shadow-inner flex-shrink-0">
              <Scale className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Equivalencia de Ligas vs Isla Verdegal
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                  🌿 Referencia 1.0×
                </span>
              </div>
              <p className="text-xs text-emerald-100/75 mt-0.5">
                Las islas avanzadas piden mucho más vigor por liga. Aquí ves tu progreso real traducido a Isla Verdegal.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/10 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto relative z-10 custom-scrollbar text-xs sm:text-sm">
          {/* 1. Selector de Isla */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Elige la isla a comparar contra Isla Verdegal</span>
              </span>
              <span className="text-[11px] text-white/60">
                Exigencia en Máster 1 vs Verdegal
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ISLAS_NO_VERDEGAL.map((isl) => {
                const isSelected = selectedIsland === isl.id;
                const isActiveCamp = normalizedCurrent === isl.id;
                return (
                  <button
                    key={isl.id}
                    type="button"
                    onClick={() => setSelectedIsland(isl.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-lg shadow-emerald-500/25 font-black'
                        : 'bg-white/[0.05] text-white/80 border-white/10 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{isl.emoji}</span>
                    <span>{isl.nombreCorto}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                      isSelected ? 'bg-slate-950/15 text-slate-950 font-black' : 'bg-white/10 text-emerald-200'
                    }`}>
                      ×{isl.factorMaster1}
                    </span>
                    {isActiveCamp && (
                      <span className={`text-[9px] uppercase tracking-wider font-black ${
                        isSelected ? 'text-emerald-950' : 'text-amber-300'
                      }`}>
                        • Aquí
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Mode Toggle: Por Liga vs Por Puntos */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex rounded-2xl bg-black/35 p-1 border border-white/10 gap-1">
              <button
                type="button"
                onClick={() => setMode('rank')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  mode === 'rank'
                    ? 'bg-white text-indigo-950 shadow font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Traducir por Liga</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('vigor')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  mode === 'vigor'
                    ? 'bg-white text-indigo-950 shadow font-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Traducir por Puntos exactos</span>
              </button>
            </div>

            {/* Quick context buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {currentCalibratedVigor > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setVigorInput(currentCalibratedVigor);
                    setMode('vigor');
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-500/25 hover:bg-purple-500/35 text-purple-100 border border-purple-400/40 transition-colors"
                >
                  🎮 Usar hoy ({currentCalibratedVigor.toLocaleString()} pts)
                </button>
              )}
              {projectedSundayVigor > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setVigorInput(projectedSundayVigor);
                    setMode('vigor');
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/25 hover:bg-indigo-500/35 text-indigo-100 border border-indigo-400/40 transition-colors"
                >
                  🏁 Usar domingo (~{projectedSundayVigor.toLocaleString()} pts)
                </button>
              )}
            </div>
          </div>

          {/* 3A. MODE: POR LIGA */}
          {mode === 'rank' ? (
            <div className="p-4 sm:p-5 rounded-[26px] bg-white/[0.04] border border-white/10 space-y-4">
              {/* Tier & Rank Picker */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-slate-200">
                    Selecciona tu liga actual en <strong className="text-white">{islandMeta.nombre}</strong>:
                  </span>
                  <div className="flex gap-1">
                    {(['Común', 'Súper', 'Ultra', 'Máster'] as const).map(tier => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          setSelectedTierTab(tier);
                          const firstIdx = NOMBRES_RANGOS.findIndex(r => r.startsWith(tier));
                          if (firstIdx >= 0) setSelectedRankIdx(firstIdx);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                          selectedTierTab === tier
                            ? 'bg-emerald-500/25 text-emerald-100 border-emerald-400/45'
                            : 'bg-white/[0.04] text-slate-400 border-white/10 hover:text-white'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {rankChoicesForTier.map(({ name, idx }) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedRankIdx(idx)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold tabular-nums transition-all border ${
                        selectedRankIdx === idx
                          ? 'bg-white text-indigo-950 border-white shadow font-black'
                          : 'bg-black/30 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {name.replace(`${selectedTierTab} `, '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Side-by-side Result Card */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 pt-1">
                {/* Current Island Box */}
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <img
                    src={getRankPokeballUrl(rankEquivalence.rangoIsla)}
                    alt={rankEquivalence.rangoIsla}
                    className="w-11 h-11 object-contain flex-shrink-0 drop-shadow"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block truncate">
                      {islandMeta.emoji} {islandMeta.nombre}
                    </span>
                    <div className="text-lg font-display font-black text-white leading-tight">
                      {rankEquivalence.rangoIsla}
                    </div>
                    <div className="text-[11px] text-slate-300 tabular-nums mt-0.5">
                      {rankEquivalence.indiceRango === 34
                        ? `${rankEquivalence.vigorInicio.toLocaleString()}+ pts`
                        : `${rankEquivalence.vigorInicio.toLocaleString()} – ${rankEquivalence.vigorFin.toLocaleString()} pts`}
                    </div>
                  </div>
                </div>

                {/* Bridge Pill */}
                <div className="flex sm:flex-col items-center justify-center gap-1.5 px-1">
                  <div className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-black tabular-nums whitespace-nowrap">
                    {rankEquivalence.saltoRangos > 0 ? `+${rankEquivalence.saltoRangos} ligas` : 'Mismo tope'}
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-300 hidden sm:block" />
                  <span className="text-[10px] text-amber-200/90 font-bold tabular-nums whitespace-nowrap">
                    ×{rankEquivalence.factorVsVerdegal} vigor
                  </span>
                </div>

                {/* Verdegal Equivalent Box */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-teal-500/15 to-white/[0.04] border border-emerald-400/45 shadow-lg shadow-emerald-500/10 flex items-center gap-3">
                  <img
                    src={getRankPokeballUrl(rankEquivalence.rangoVerdegalInicio)}
                    alt={rankEquivalence.rangoVerdegalInicio}
                    className="w-11 h-11 object-contain flex-shrink-0 drop-shadow-[0_4px_12px_rgba(16,185,129,0.45)]"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                      🌿 Equivalente en Isla Verdegal
                    </span>
                    <div className="text-lg font-display font-black text-white leading-tight">
                      {rankEquivalence.rangoVerdegalInicio === rankEquivalence.rangoVerdegalFin
                        ? rankEquivalence.rangoVerdegalInicio
                        : `${rankEquivalence.rangoVerdegalInicio} – ${rankEquivalence.rangoVerdegalFin}`}
                    </div>
                    <div className="text-[11px] text-emerald-200/85 mt-0.5">
                      Con el mismo vigor acumulado
                    </div>
                  </div>
                </div>
              </div>

              {/* Encouraging insight */}
              <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-400/25 text-xs text-emerald-100/90 flex items-start gap-2 leading-relaxed">
                <Sparkles className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                <span>
                  Alcanzar <strong>{rankEquivalence.rangoIsla}</strong> en <strong>{islandMeta.nombre}</strong> requiere{' '}
                  <strong>{rankEquivalence.vigorInicio.toLocaleString()} pts</strong> (
                  <strong>×{rankEquivalence.factorVsVerdegal}</strong> lo que pide {rankEquivalence.rangoIsla} en Isla Verdegal:{' '}
                  {UMBRALES_ISLAS.verdegal[rankEquivalence.indiceRango].toLocaleString()} pts). ¡No vas lento: estás jugando en una isla mucho más exigente!
                </span>
              </div>
            </div>
          ) : (
            /* 3B. MODE: POR PUNTOS EXACTOS */
            <div className="p-4 sm:p-5 rounded-[26px] bg-white/[0.04] border border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-slate-200 mb-1.5">
                    Puntos de vigor de tu Snorlax en <strong className="text-white">{islandMeta.nombre}</strong>:
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={vigorInput || ''}
                    onChange={(e) => setVigorInput(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    placeholder="Ej. 350000"
                    className="w-full bg-black/40 border border-emerald-400/35 text-white tabular-nums font-black text-base rounded-2xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-400 focus:outline-none"
                  />
                </div>

                {/* Quick presets */}
                <div className="flex flex-wrap gap-1.5">
                  {[100000, 250000, 500000, 1000000, 2000000].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setVigorInput(preset)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold tabular-nums border transition-colors ${
                        vigorInput === preset
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300 font-black'
                          : 'bg-white/[0.05] text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {preset >= 1000000 ? `${preset / 1000000}M` : `${preset / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Exact Comparison Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
                {/* Island card */}
                <div className="p-4 rounded-2xl bg-black/30 border border-white/10 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={getRankPokeballUrl(vigorEquivalence.estadoIsla.rangoActual)}
                      alt={vigorEquivalence.estadoIsla.rangoActual}
                      className="w-11 h-11 object-contain flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block truncate">
                        {islandMeta.emoji} {islandMeta.nombre}
                      </span>
                      <div className="text-xl font-display font-black text-white leading-tight">
                        {vigorEquivalence.estadoIsla.rangoActual}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-slate-300 tabular-nums mb-1">
                      <span>
                        {vigorEquivalence.estadoIsla.siguienteRango
                          ? `Hacia ${vigorEquivalence.estadoIsla.siguienteRango}`
                          : 'Máximo alcanzado'}
                      </span>
                      <span className="font-bold text-white">
                        {vigorEquivalence.estadoIsla.porcentajeProgresoSiguiente}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-purple-400 transition-all duration-300"
                        style={{ width: `${Math.max(4, vigorEquivalence.estadoIsla.porcentajeProgresoSiguiente)}%` }}
                      />
                    </div>
                    {vigorEquivalence.estadoIsla.siguienteRango && (
                      <div className="text-[10px] text-slate-400 tabular-nums mt-1">
                        Faltan {vigorEquivalence.estadoIsla.vigorFaltanteSiguiente.toLocaleString()} pts
                      </div>
                    )}
                  </div>
                </div>

                {/* Bridge */}
                <div className="flex sm:flex-col items-center justify-center gap-1.5 px-1">
                  <div className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-black tabular-nums whitespace-nowrap">
                    {vigorEquivalence.diferenciaRangos > 0
                      ? `+${vigorEquivalence.diferenciaRangos} ligas`
                      : 'Tope Máster 20'}
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-300 hidden sm:block" />
                  <span className="text-[10px] text-amber-200/90 font-bold tabular-nums whitespace-nowrap">
                    ×{vigorEquivalence.factorExigencia} exig.
                  </span>
                </div>

                {/* Verdegal card */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-teal-500/15 to-white/[0.04] border border-emerald-400/45 shadow-lg shadow-emerald-500/10 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={getRankPokeballUrl(vigorEquivalence.estadoVerdegal.rangoActual)}
                      alt={vigorEquivalence.estadoVerdegal.rangoActual}
                      className="w-11 h-11 object-contain flex-shrink-0 drop-shadow-[0_4px_12px_rgba(16,185,129,0.45)]"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                        🌿 Equivalente en Isla Verdegal
                      </span>
                      <div className="text-xl font-display font-black text-white leading-tight">
                        {vigorEquivalence.estadoVerdegal.rangoActual}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-emerald-100/85 tabular-nums mb-1">
                      <span>
                        {vigorEquivalence.estadoVerdegal.siguienteRango
                          ? `Hacia ${vigorEquivalence.estadoVerdegal.siguienteRango}`
                          : 'Máster 20 superado'}
                      </span>
                      <span className="font-bold text-white">
                        {vigorEquivalence.estadoVerdegal.porcentajeProgresoSiguiente}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-300"
                        style={{ width: `${Math.max(4, vigorEquivalence.estadoVerdegal.porcentajeProgresoSiguiente)}%` }}
                      />
                    </div>
                    {vigorEquivalence.estadoVerdegal.siguienteRango && (
                      <div className="text-[10px] text-emerald-200/75 tabular-nums mt-1">
                        A {vigorEquivalence.estadoVerdegal.vigorFaltanteSiguiente.toLocaleString()} pts de {vigorEquivalence.estadoVerdegal.siguienteRango}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Motivational Banner */}
              <div className="p-3 rounded-2xl bg-emerald-950/45 border border-emerald-400/30 text-xs text-emerald-100 flex items-start gap-2 leading-relaxed">
                <Sparkles className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                <span>{vigorEquivalence.mensajeMotivacional}</span>
              </div>
            </div>
          )}

          {/* 4. Full Reference Table (35 Ranks) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <span>📊</span>
                <span>Tabla Completa: {islandMeta.nombre} vs Isla Verdegal</span>
              </h4>

              <div className="flex gap-1 flex-wrap">
                {(['Todas', 'Común', 'Súper', 'Ultra', 'Máster'] as TierCategory[]).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTableFilter(cat)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors border ${
                      tableFilter === cat
                        ? 'bg-emerald-500/25 text-emerald-100 border-emerald-400/45'
                        : 'bg-white/[0.04] text-white/60 border-white/10 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 overflow-hidden">
              <div className="max-h-72 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-md border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">{islandMeta.emoji} {islandMeta.nombreCorto}</th>
                      <th className="py-2.5 px-2 font-bold text-right">Vigor mín.</th>
                      <th className="py-2.5 px-3 font-bold">🌿 En Isla Verdegal</th>
                      <th className="py-2.5 px-3 font-bold text-right">Brecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredTable.map((row) => {
                      const isTodayRow = isSameAsActiveIsland && row.indiceRango === todayRankIdxOnSelected;
                      const isSundayRow = isSameAsActiveIsland && row.indiceRango === sundayRankIdxOnSelected;
                      const isActiveSelection = mode === 'rank'
                        ? row.indiceRango === selectedRankIdx
                        : row.indiceRango === vigorEquivalence.estadoIsla.indiceRango;

                      return (
                        <tr
                          key={row.indiceRango}
                          onClick={() => {
                            setSelectedRankIdx(row.indiceRango);
                            setSelectedTierTab(row.categoria);
                            setVigorInput(row.vigorInicio);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isActiveSelection
                              ? 'bg-emerald-500/20'
                              : isTodayRow
                              ? 'bg-purple-500/15'
                              : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <img
                                src={getRankPokeballUrl(row.rangoIsla)}
                                alt=""
                                className="w-4 h-4 object-contain flex-shrink-0"
                              />
                              <span className="font-bold text-white whitespace-nowrap">{row.rangoIsla}</span>
                              {isTodayRow && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-emerald-400 text-slate-950 uppercase">
                                  Hoy
                                </span>
                              )}
                              {isSundayRow && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-purple-400 text-slate-950 uppercase">
                                  Dom
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-slate-300 font-medium">
                            {row.vigorInicio.toLocaleString()}
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <img
                                src={getRankPokeballUrl(row.rangoVerdegalInicio)}
                                alt=""
                                className="w-4 h-4 object-contain flex-shrink-0"
                              />
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${getTierBadgeStyle(row.rangoVerdegalInicio)}`}>
                                {row.rangoVerdegalInicio === row.rangoVerdegalFin
                                  ? row.rangoVerdegalInicio
                                  : `${row.rangoVerdegalInicio} → ${row.rangoVerdegalFin}`}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <span className="text-[11px] font-black text-emerald-300 tabular-nums">
                              {row.saltoRangos > 0 ? `+${row.saltoRangos}` : '—'}
                            </span>
                            <span className="text-[10px] text-slate-400 tabular-nums ml-1.5">
                              (×{row.factorVsVerdegal})
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-3">
          <span className="text-[11px] text-white/55 hidden sm:inline">
            Toca cualquier fila de la tabla para inspeccionar su equivalencia exacta.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors ml-auto"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
