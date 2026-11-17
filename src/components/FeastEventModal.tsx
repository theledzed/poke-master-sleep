import React from 'react';
import { createPortal } from 'react-dom';
import { X, UtensilsCrossed, Sparkles, CheckCircle2, Info, MapPin } from 'lucide-react';
import { SnorlaxConfig } from '../types/pokemon';
import { getBerrySpriteUrl, getPokemonAvatarUrl, getIngredientSpriteUrl } from '../services/pokeApiService';

interface FeastEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SnorlaxConfig;
  onChangeConfig: (newConfig: SnorlaxConfig) => void;
}

export const FeastEventModal: React.FC<FeastEventModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig
}) => {
  if (!isOpen) return null;

  const isEventEnabled = config.feastEventActive !== false;

  const handleToggleEvent = () => {
    onChangeConfig({
      ...config,
      feastEventActive: !isEventEnabled
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div className="glass-dreamy rounded-[32px] border border-amber-500/30 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative my-auto overflow-hidden bg-gradient-to-br from-amber-950/90 via-stone-950/95 to-slate-950/95 animate-dreamy-tab-enter">
        {/* Ambient Glow Orbs */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-5 sm:p-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-md relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/30 to-orange-600/30 border border-amber-400/40 flex items-center justify-center text-2xl shadow-inner flex-shrink-0">
              <span>🥜</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Semana de la comilona copiosa vol. 1
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  En curso
                </span>
              </div>
              <p className="text-xs text-amber-200/70 mt-0.5">
                Del lun. 16 de nov. (04:00) al lun. 23 de nov. (03:59) • Todas las zonas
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
                <span>⚡ Bonus en Optimizador y Chef IA</span>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                Activa "¡Lo que sea!", +30 puchero, ×1,5 vigor con Frutos Secos y el super buff a especialistas en Ingredientes.
              </p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleEvent}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isEventEnabled
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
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
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Bonus Diarios del Evento (Todas las Zonas)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 mb-1">
                  <span>🍽️</span>
                  <span>Categoría "¡Lo que sea!"</span>
                </div>
                <p className="text-[11px] text-white/65 leading-relaxed">
                  Puedes preparar <strong>cualquier plato</strong> (Curris, Ensaladas o Postres) sin importar la categoría de tu Snorlax.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 mb-1">
                  <span>🍲</span>
                  <span>Puchero +30 Ingredientes</span>
                </div>
                <p className="text-[11px] text-white/65 leading-relaxed">
                  Podrás echar <strong>30 ingredientes más</strong> en tu puchero en cada comida durante toda la semana.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 mb-1">
                  <span>🎒</span>
                  <span>Super Buff Esp. "Ingredientes"</span>
                </div>
                <p className="text-[11px] text-white/65 leading-relaxed">
                  Traen <strong>+1 ingrediente adicional</strong> + <strong>Frutos Secos de Picoteo ×1</strong> en cada ayuda de ingrediente, y tienen <strong>+10 de inventario</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 mb-1">
                  <span>🥜</span>
                  <span>Vigor ×1,5 con Frutos Secos</span>
                </div>
                <p className="text-[11px] text-white/65 leading-relaxed">
                  Los platos cuya receta pida <strong>Frutos Secos de Picoteo</strong> multiplican su vigor por <strong>1,5</strong>, y cada unidad extra añadida también vale <strong>×1,5</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: 3 New Recipes */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-emerald-300">
              <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
              <span>3 Nuevas Recetas con Frutos Secos de Picoteo (Vigor ×1,5 en Evento)</span>
            </h4>

            <div className="space-y-2">
              <div className="p-3.5 rounded-2xl bg-amber-950/35 border border-amber-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-amber-200">🍲 Curri con Naan "Bomba Germen"</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                      39 ing.
                    </span>
                  </div>
                  <p className="text-[11px] text-white/75 mt-1">
                    Frutos Secos de Picoteo ×15 • Calabaza Suculenta ×12 • Maíz Verdegal ×12
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-black text-emerald-300 tabular-nums">11,925 pts (×1,5)</div>
                  <div className="text-[10px] text-white/50 tabular-nums">Base Nv.1: 7,950</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-emerald-200">🥗 Wrap de Ensalada "Hierba Lazo"</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                      121 ing.
                    </span>
                  </div>
                  <p className="text-[11px] text-white/75 mt-1">
                    Frutos Secos de Picoteo ×30 • Aguacate ×22 • Jengibre ×36 • Siestomate ×33
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-black text-emerald-300 tabular-nums">39,525 pts (×1,5)</div>
                  <div className="text-[10px] text-white/50 tabular-nums">Base Nv.1: 26,350</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-pink-950/35 border border-pink-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-pink-200">☕ Brazo de Gitano de Cola de Slowpoke</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-200 border border-pink-400/30">
                      91 ing.
                    </span>
                  </div>
                  <p className="text-[11px] text-white/75 mt-1">
                    Frutos Secos de Picoteo ×26 • Cola de Slowpoke ×10 • Soja Verdegal ×22 • Huevo Selecto ×33
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-black text-emerald-300 tabular-nums">29,769 pts (×1,5)</div>
                  <div className="text-[10px] text-white/50 tabular-nums">Base Nv.1: 19,846</div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: How the 1.5x Multiplier Works */}
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
            <div className="font-bold text-amber-200 text-xs flex items-center gap-1.5">
              <Info className="w-4 h-4 text-amber-400" />
              <span>¿Cómo funciona el multiplicador ×1,5 de Frutos Secos de Picoteo (112 pts base → 168 pts)?</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-white/75 list-disc list-inside">
              <li>
                <strong>Ejemplo 1 (Plato con Frutos Secos en su receta):</strong> El vigor total de la receta se multiplica por <strong>1,5</strong>.
              </li>
              <li>
                <strong>Ejemplo 2 (Plato con Frutos Secos + unidades extra):</strong> La receta se multiplica por <strong>1,5</strong> y cada unidad extra de Frutos Secos también vale <strong>×1,5 (168 pts)</strong>.
              </li>
              <li>
                <strong>Ejemplo 3 (Cualquier otro plato + Frutos Secos de relleno):</strong> El plato mantiene su vigor normal, pero cada Fruto Seco de Picoteo de relleno se multiplica por <strong>1,5 (168 pts)</strong>.
              </li>
            </ul>
          </div>

          {/* Section 4: Featured Spawns */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-pink-300">
              <MapPin className="w-4 h-4 text-pink-400" />
              <span>Nuevos Ayudantes con Probabilidad de Encuentro Alta</span>
            </h4>

            <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center -space-x-2">
                  <img
                    src={getPokemonAvatarUrl('Cottonee')}
                    alt="Cottonee"
                    className="w-10 h-10 rounded-full bg-white/10 border border-white/20 object-contain p-1"
                  />
                  <img
                    src={getPokemonAvatarUrl('Whimsicott')}
                    alt="Whimsicott"
                    className="w-10 h-10 rounded-full bg-white/10 border border-white/20 object-contain p-1"
                  />
                </div>
                <div>
                  <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-2">
                    <span>Cottonee y Whimsicott</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-200 border border-pink-400/30 flex items-center gap-1">
                      <img src={getBerrySpriteUrl('Baya Meloc')} alt="Meloc" className="w-3 h-3" />
                      Hada • Ingredientes
                    </span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <img src={getIngredientSpriteUrl('Frutos Secos de Picoteo')} alt="Frutos Secos" className="w-3.5 h-3.5" />
                    <span>Recolectan: <strong>Frutos Secos de Picoteo</strong>, Aguacate y Siestomate • Sueño: Dormitando</span>
                  </p>
                  <p className="text-[10px] text-white/50 mt-0.5">
                    Zonas: Isla Verdegal (normal y experto), Playa Turquesa (normal y experto) y Desfiladero Ámbar.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 sm:p-5 border-t border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 relative z-10">
          <span className="text-[11px] text-white/50">
            El optimizador ya incluye las 3 recetas, el puchero +30 y el producción extra de Frutos Secos.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-dreamy-pearl px-5 py-2 text-xs rounded-full font-bold text-indigo-950"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
