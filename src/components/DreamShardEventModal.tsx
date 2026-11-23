import React from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, CheckCircle2, Info, Zap, Candy } from 'lucide-react';
import { SnorlaxConfig } from '../types/pokemon';

interface DreamShardEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SnorlaxConfig;
  onChangeConfig: (newConfig: SnorlaxConfig) => void;
}

export const DreamShardEventModal: React.FC<DreamShardEventModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig
}) => {
  if (!isOpen) return null;

  const isEventEnabled = config.dreamShardEventActive !== false;

  const handleToggleEvent = () => {
    onChangeConfig({
      ...config,
      dreamShardEventActive: !isEventEnabled
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div className="glass-dreamy rounded-[32px] border border-cyan-400/30 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative my-auto overflow-hidden bg-gradient-to-br from-cyan-950/90 via-indigo-950/95 to-slate-950/95 animate-dreamy-tab-enter">
        {/* Ambient Glow Orbs */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-5 sm:p-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-md relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-indigo-600/30 border border-cyan-400/40 flex items-center justify-center text-2xl shadow-inner flex-shrink-0">
              <span>💎</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Semana de fragmentos de sueños vol. 3
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                  En curso
                </span>
              </div>
              <p className="text-xs text-cyan-200/70 mt-0.5">
                Del lun. 23 de nov. (04:00) al lun. 30 de nov. (03:59) • Todas las zonas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto relative z-10 custom-scrollbar text-xs sm:text-sm">
          {/* Quick Actions & Switch */}
          <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white flex items-center gap-2">
                <span>⚡ Bonus en Optimizador y Coach IA</span>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                Multiplica por <strong>×1,25</strong> la probabilidad de habilidad principal de todo tu equipo en los cálculos.
              </p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleEvent}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isEventEnabled
                    ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/30'
                    : 'bg-white/10 text-white/60 hover:bg-white/20'
                }`}
              >
                {isEventEnabled ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                <span>{isEventEnabled ? 'Bonus Activo' : 'Bonus Desactivado'}</span>
              </button>
            </div>
          </div>

          {/* Section 1: Event Bonuses */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-cyan-300">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Bonus Oficiales del Evento (Todos los días)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-cyan-950/35 border border-cyan-500/25 space-y-1">
                <div className="font-bold text-cyan-200 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <span>Activación de Habilidad ×1,25</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  La probabilidad de activación de la habilidad principal de <strong>todos</strong> los Pokémon ayudantes se multiplica por <strong>1,25</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-indigo-950/35 border border-indigo-500/25 space-y-1">
                <div className="font-bold text-indigo-200 flex items-center gap-1.5">
                  <span>💎</span>
                  <span>Fragmentos de Sueños ×1,5</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  Los fragmentos obtenidos tras el estudio del sueño y por habilidades principales se multiplican por <strong>1,5</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-950/35 border border-amber-500/25 space-y-1 sm:col-span-2">
                <div className="font-bold text-amber-200 flex items-center gap-1.5">
                  <Candy className="w-4 h-4 text-amber-400" />
                  <span>Miniendulzador por tiempo limitado</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  Duplica la EXP obtenida por caramelo gastando más fragmentos de sueños (con límite diario). Ideal para llevar Pokémon clave a Nv. 25, Nv. 30 o Nv. 50 antes de que termine el evento.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Tactical Advice */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <div className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-emerald-300">
              <Info className="w-4 h-4 text-emerald-400" />
              <span>Estrategia recomendada para esta semana</span>
            </div>
            <ul className="space-y-1.5 text-xs text-white/75 leading-relaxed list-disc pl-4">
              <li>
                <strong>Brillan los especialistas en Habilidades y Sanadores:</strong> Con el ×1,25 global, Pokémon como <em>Mew (Metrónomo)</em>, <em>Ampharos</em>, <em>Espeon</em>, <em>Gardevoir</em> o expansores de puchero activan mucho más seguido.
              </li>
              <li>
                <strong>Si te faltan Fragmentos:</strong> Es la mejor semana del mes para usar inciensos de <em>Suerte</em> en domingo o alinear un Pokémon con <em>Imán de fragmentos de sueño S</em> (Swalot, Lucario, Sableye).
              </li>
              <li>
                <strong>Nota oficial:</strong> Si una habilidad principal tiene varios efectos, solo se multiplica por 1,5 la cantidad de fragmentos de sueño obtenidos. El día del evento comienza a las 04:00.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
