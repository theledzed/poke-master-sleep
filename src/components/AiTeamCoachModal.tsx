import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Brain,
  Sparkles,
  X,
  AlertTriangle,
  Sun,
  Moon,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Zap,
  RefreshCw,
  Award
} from 'lucide-react';
import { Pokemon, SnorlaxConfig } from '../types/pokemon';
import { getPokemonAvatarUrl, SpriteStyle } from '../services/pokeApiService';
import {
  analyzeTeamWithAiCoach,
  AiCoachResponse,
  HydratedSwap
} from '../services/aiCoachService';

interface AiTeamCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTeam: Pokemon[];
  allPokemons: Pokemon[];
  config: SnorlaxConfig;
  onApplySwap: (removePokemonId: string, addPokemon: Pokemon) => void;
  spriteStyle?: SpriteStyle;
}

export const AiTeamCoachModal: React.FC<AiTeamCoachModalProps> = ({
  isOpen,
  onClose,
  currentTeam,
  allPokemons,
  config,
  onApplySwap,
  spriteStyle = 'sleep'
}) => {
  const [analysis, setAnalysis] = useState<AiCoachResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [appliedSwapKey, setAppliedSwapKey] = useState<string | null>(null);

  const fetchAnalysis = async () => {
    if (currentTeam.length === 0) return;
    setIsLoading(true);
    setAppliedSwapKey(null);
    try {
      const result = await analyzeTeamWithAiCoach(currentTeam, allPokemons, config);
      setAnalysis(result);
    } catch (err) {
      console.error('Error fetching Coach IA:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAnalysis();
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, currentTeam, config]);

  if (!isOpen) return null;

  const handleExecuteSwap = (swap: HydratedSwap) => {
    const key = `${swap.removePokemon.id}->${swap.addPokemon.id}`;
    setAppliedSwapKey(key);
    onApplySwap(swap.removePokemon.id, swap.addPokemon);
  };

  const getGradeStyle = (grade: string) => {
    switch (grade) {
      case 'S+':
        return 'from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border-amber-300 shadow-amber-500/40';
      case 'S':
        return 'from-emerald-400 to-teal-500 text-slate-950 border-emerald-300 shadow-emerald-500/40';
      case 'A':
        return 'from-sky-400 to-indigo-500 text-white border-sky-300 shadow-sky-500/40';
      case 'B':
        return 'from-amber-500 to-orange-600 text-white border-amber-400 shadow-orange-500/30';
      default:
        return 'from-rose-500 to-red-600 text-white border-rose-400 shadow-rose-500/30';
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div className="glass-dreamy rounded-[32px] border border-indigo-500/30 w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl relative my-auto overflow-hidden bg-gradient-to-br from-indigo-950/90 via-slate-950/95 to-slate-950/95 animate-dreamy-tab-enter">
        {/* Ambient Glows */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-5 sm:p-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-md relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-purple-600/30 border border-indigo-400/40 flex items-center justify-center text-2xl shadow-inner flex-shrink-0">
              <Brain className="w-6 h-6 text-indigo-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Coach Táctico IA
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  Gemini Flash + Motor Determinista
                </span>
              </div>
              <p className="text-xs text-indigo-200/70 mt-0.5">
                Diagnóstico estratégico, cuellos de botella y rotación Día/Noche verificada
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchAnalysis}
              disabled={isLoading}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/10 transition-colors disabled:opacity-50"
              title="Volver a analizar"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto relative z-10 custom-scrollbar text-xs sm:text-sm">
          {isLoading && !analysis && (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center animate-spin">
                <Brain className="w-7 h-7 text-indigo-300" />
              </div>
              <p className="text-sm font-bold text-white">Analizando sinergias y simulando rotaciones...</p>
              <p className="text-xs text-white/60">Verificando producción culinaria y bolsas de inventario</p>
            </div>
          )}

          {analysis && (
            <>
              {/* Tier Grade & Summary Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center gap-4 relative overflow-hidden">
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br border flex flex-col items-center justify-center font-display font-black text-2xl sm:text-3xl shadow-xl flex-shrink-0 ${getGradeStyle(
                    analysis.tierGrade
                  )}`}
                >
                  <span className="leading-none">{analysis.tierGrade}</span>
                  <span className="text-[9px] uppercase tracking-wider font-bold opacity-80 mt-1">Tier</span>
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-display font-black text-sm sm:text-base text-white">
                      {analysis.headline}
                    </h4>
                    {analysis.isFallback && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        ⚡ Motor Local (0 Tokens)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis.executiveSummary}
                  </p>
                </div>
              </div>

              {/* Day vs Night Tactical Plan */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-indigo-300">
                  <Zap className="w-4 h-4 text-indigo-400" />
                  <span>Plan Táctico de Rotación Día / Noche</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/25 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs">
                      <Sun className="w-4 h-4" />
                      <span>Estrategia de Día (Activo)</span>
                    </div>
                    <p className="text-xs text-amber-100/80 leading-relaxed">
                      {analysis.dayNightPlan.dayStrategy}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/25 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-indigo-300 font-bold text-xs">
                      <Moon className="w-4 h-4" />
                      <span>Rotación Nocturna (Sueño 8.5h)</span>
                    </div>
                    <p className="text-xs text-indigo-100/80 leading-relaxed">
                      {analysis.dayNightPlan.nightSwapSuggestion}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottlenecks & RNG Alerts */}
              {analysis.bottlenecks.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-rose-300">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    <span>Cuellos de Botella & Riesgos de RNG</span>
                  </h4>
                  <div className="space-y-2">
                    {analysis.bottlenecks.map((item, idx) => {
                      const isHigh = item.severity === 'high';
                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                            isHigh
                              ? 'bg-rose-950/35 border-rose-500/30 text-rose-200'
                              : 'bg-amber-950/35 border-amber-500/30 text-amber-200'
                          }`}
                        >
                          <span className="text-sm mt-0.5">{isHigh ? '🔴' : '🟡'}</span>
                          <div className="space-y-0.5">
                            <div className="font-bold text-xs text-white">{item.title}</div>
                            <p className="text-xs opacity-85 leading-snug">{item.detail}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommended Swaps (1-click action) */}
              {analysis.recommendedSwaps.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-emerald-300">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      <span>Mejoras Directas Verificadas (1-Swap)</span>
                    </h4>
                    <span className="text-[10px] text-white/50">Calculado con evaluateTeam()</span>
                  </div>

                  <div className="space-y-3">
                    {analysis.recommendedSwaps.map((swap, idx) => {
                      const key = `${swap.removePokemon.id}->${swap.addPokemon.id}`;
                      const isApplied = appliedSwapKey === key;
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-emerald-500/30 transition-all space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            {/* Pokemon Comparison */}
                            <div className="flex items-center gap-3">
                              {/* Remove Mon */}
                              <div className="flex items-center gap-2">
                                <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-rose-500/40 p-1 flex items-center justify-center relative">
                                  <img
                                    src={getPokemonAvatarUrl(swap.removePokemon.name)}
                                    alt={swap.removePokemon.name}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-slate-300">{swap.removePokemon.name}</div>
                                  <div className="text-[10px] text-slate-400">
                                    Nv. {swap.removePokemon.level} • {swap.removePokemon.specialty}
                                  </div>
                                </div>
                              </div>

                              <ArrowRight className="w-4 h-4 text-emerald-400 flex-shrink-0" />

                              {/* Add Mon */}
                              <div className="flex items-center gap-2">
                                <div className="w-10 h-10 rounded-xl bg-emerald-950/40 border border-emerald-400/50 p-1 flex items-center justify-center relative shadow-sm shadow-emerald-500/20">
                                  <img
                                    src={getPokemonAvatarUrl(swap.addPokemon.name)}
                                    alt={swap.addPokemon.name}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center gap-1">
                                    <span>{swap.addPokemon.name}</span>
                                  </div>
                                  <div className="text-[10px] text-emerald-300">
                                    Nv. {swap.addPokemon.level} • {swap.addPokemon.specialty}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Vigor Delta & Apply Button */}
                            <div className="flex items-center gap-2.5 self-end sm:self-auto">
                              {swap.vigorDelta > 0 && (
                                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                                  +{swap.vigorDelta.toLocaleString()} Vigor
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleExecuteSwap(swap)}
                                disabled={isApplied}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  isApplied
                                    ? 'bg-emerald-600 text-white cursor-default'
                                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black shadow-lg shadow-emerald-500/25 active:scale-95'
                                }`}
                              >
                                {isApplied ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                                <span>{isApplied ? '¡Aplicado!' : 'Aplicar cambio'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Reason */}
                          <p className="text-xs text-white/70 bg-black/20 p-2.5 rounded-xl border border-white/5">
                            💡 <strong>Motivo táctico:</strong> {swap.reason}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Wins / Investment Advice */}
              {analysis.quickWins.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-300">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Quick Wins & Próximas Metas</span>
                  </h4>
                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                    {analysis.quickWins.map((win, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="text-amber-400 font-bold">•</span>
                        <span>{win}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-xs text-white/60">
          <span>El Coach IA no sobreescribe tus datos sin tu confirmación.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
