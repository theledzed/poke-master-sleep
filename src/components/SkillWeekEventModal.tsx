import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, CheckCircle2, Info, Zap, Candy, MapPin, Star, Moon } from 'lucide-react';
import { SnorlaxConfig } from '../types/pokemon';

interface SkillWeekEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SnorlaxConfig;
  onChangeConfig: (newConfig: SnorlaxConfig) => void;
}

interface AreaSpawns {
  id: string;
  name: string;
  highRate: string[];
  slightlyHigher: string[];
  note?: string;
}

const EVENT_AREA_SPAWNS: AreaSpawns[] = [
  {
    id: 'greengrass',
    name: 'Isla Verdegal',
    highRate: ['Growlithe (Forma de Hisui)', 'Arcanine (Forma de Hisui)'],
    slightlyHigher: [
      'Sandshrew', 'Meowth', 'Psyduck', 'Growlithe', 'Slowpoke', 'Magnemite',
      'Eevee', 'Igglybuff', 'Togepi', 'Mareep', 'Murkrow', 'Misdreavus',
      'Shuckle', 'Heracross', 'Treecko', 'Plusle', 'Minun', 'Gulpin',
      'Wynaut', 'Turtwig', 'Chimchar', 'Drifloon', 'Bonsly', 'Riolu',
      'Rufflet', 'Hawlucha', 'Dedenne', 'Noibat', 'Togedemaru', 'Mimikyu',
      'Toxel', 'Pawmi'
    ]
  },
  {
    id: 'cyan',
    name: 'Playa Turquesa',
    highRate: [],
    slightlyHigher: [
      'Psyduck', 'Slowpoke', 'Eevee', 'Igglybuff', 'Shuckle', 'Heracross',
      'Treecko', 'Gulpin', 'Bonsly', 'Rufflet', 'Hawlucha'
    ]
  },
  {
    id: 'taupe',
    name: 'Cueva Pardagrís',
    highRate: ['Growlithe (Forma de Hisui)', 'Arcanine (Forma de Hisui)'],
    slightlyHigher: [
      'Sandshrew', 'Growlithe', 'Shuckle', 'Sableye', 'Turtwig',
      'Chimchar', 'Riolu', 'Noibat'
    ],
    note: 'Pool muy concentrado para cazar a Growlithe (Hisui), Turtwig, Chimchar y Sableye.'
  },
  {
    id: 'snowdrop',
    name: 'Tundra Galanto',
    highRate: ['Growlithe (Forma de Hisui)', 'Arcanine (Forma de Hisui)'],
    slightlyHigher: [
      'Mareep', 'Murkrow', 'Misdreavus', 'Gulpin', 'Riolu', 'Pawmi'
    ],
    note: 'Pool muy reducido: excelente probabilidad para Growlithe (Hisui), Pawmi y Misdreavus.'
  },
  {
    id: 'lapis',
    name: 'Lago Lazulita',
    highRate: [],
    slightlyHigher: [
      'Meowth', 'Togepi', 'Treecko', 'Ralts', 'Wynaut',
      'Turtwig', 'Hawlucha', 'Dedenne'
    ],
    note: 'Ideal para buscar a Ralts, Dedenne y Turtwig (sanadores y crítico culinario).'
  },
  {
    id: 'powerplant',
    name: 'Antigua Central Dorada',
    highRate: [],
    slightlyHigher: [
      'Magnemite', 'Murkrow', 'Misdreavus', 'Plusle', 'Minun',
      'Drifloon', 'Dedenne', 'Togedemaru', 'Mimikyu', 'Toxel', 'Pawmi'
    ],
    note: 'Top para Dedenne, Mimikyu, Pawmi, Magnemite y Misdreavus.'
  },
  {
    id: 'amber',
    name: 'Desfiladero Ámbar',
    highRate: [],
    slightlyHigher: [
      'Sandshrew', 'Eevee', 'Heracross', 'Plusle', 'Minun',
      'Chimchar', 'Dwebble', 'Rufflet', 'Noibat', 'Togedemaru', 'Toxel'
    ]
  },
  {
    id: 'greengrass_expert',
    name: 'Isla Verdegal (Experto)',
    highRate: ['Growlithe (Forma de Hisui)', 'Arcanine (Forma de Hisui)'],
    slightlyHigher: [
      'Sandshrew', 'Meowth', 'Growlithe', 'Magnemite', 'Eevee', 'Mareep',
      'Murkrow', 'Misdreavus', 'Shuckle', 'Heracross', 'Treecko', 'Ralts',
      'Sableye', 'Plusle', 'Minun', 'Turtwig', 'Chimchar', 'Drifloon',
      'Bonsly', 'Rufflet', 'Hawlucha', 'Dedenne', 'Noibat', 'Togedemaru',
      'Mimikyu', 'Toxel', 'Pawmi'
    ]
  },
  {
    id: 'cyan_expert',
    name: 'Playa Turquesa (Experto)',
    highRate: ['Growlithe (Forma de Hisui)', 'Arcanine (Forma de Hisui)'],
    slightlyHigher: [
      'Psyduck', 'Eevee', 'Igglybuff', 'Shuckle', 'Heracross',
      'Treecko', 'Rufflet', 'Hawlucha'
    ],
    note: 'Mayor probabilidad oficial de encontrar a Growlithe y Arcanine (Forma de Hisui).'
  }
];

export const SkillWeekEventModal: React.FC<SkillWeekEventModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig
}) => {
  const defaultArea = EVENT_AREA_SPAWNS.some(a => a.id === config.island)
    ? config.island
    : 'greengrass';
  const [selectedAreaId, setSelectedAreaId] = useState<string>(defaultArea);

  if (!isOpen) return null;

  const isEventEnabled = config.skillWeekEventActive !== false;
  const currentArea = EVENT_AREA_SPAWNS.find(a => a.id === selectedAreaId) || EVENT_AREA_SPAWNS[0];

  const handleToggleEvent = () => {
    onChangeConfig({
      ...config,
      skillWeekEventActive: !isEventEnabled
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div className="glass-dreamy rounded-[32px] border border-violet-400/35 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative my-auto overflow-hidden bg-gradient-to-br from-violet-950/90 via-indigo-950/95 to-slate-950/95 animate-dreamy-tab-enter">
        {/* Ambient Glow Orbs */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-violet-500/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between p-5 sm:p-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-md relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/35 to-amber-500/25 border border-violet-400/40 flex items-center justify-center text-2xl shadow-inner flex-shrink-0">
              <span>⚡</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Semana de las habilidades vol. 4
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/25 text-violet-200 border border-violet-400/35">
                  En curso
                </span>
              </div>
              <p className="text-xs text-violet-200/75 mt-0.5">
                Del lun. 7 de dic. (04:00) al lun. 14 de dic. (03:59) • Todas las zonas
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
                <span>⚡ Bonus en Optimizador, Simulador y Coach IA</span>
              </div>
              <p className="text-xs text-white/65 mt-0.5">
                Aplica <strong>×1,5</strong> a la probabilidad de activación y <strong>+3 niveles</strong> a la habilidad principal de los especialistas en <strong>Habilidades</strong> (y <em>Todo</em>).
              </p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleEvent}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isEventEnabled
                    ? 'bg-violet-400 text-slate-950 shadow-lg shadow-violet-500/30'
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
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-violet-300">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span>Bonus Oficiales del Evento (Todos los días)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-violet-950/45 border border-violet-500/30 space-y-1">
                <div className="font-bold text-violet-200 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>Activación de Habilidad ×1,5</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  La probabilidad de activación de la habilidad principal de los Pokémon con la especialidad <strong>Habilidades</strong> se multiplica por <strong>1,5</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-indigo-950/45 border border-indigo-400/30 space-y-1">
                <div className="font-bold text-indigo-200 flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-300" />
                  <span>Habilidad Principal +3 Niveles</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  La habilidad principal de los especialistas en <strong>Habilidades</strong> sube <strong>3 niveles</strong> al activarse (sin superar el nivel máximo).
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-950/35 border border-amber-500/25 space-y-1">
                <div className="font-bold text-amber-200 flex items-center gap-1.5">
                  <Candy className="w-4 h-4 text-amber-400" />
                  <span>Miniendulzador (50/día)</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  Duplica la EXP obtenida por caramelo (<strong>×2 EXP</strong>) usando <strong>×4</strong> fragmentos de sueño, hasta <strong>50 caramelos al día</strong>. Activado por defecto.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-sky-950/35 border border-sky-500/25 space-y-1">
                <div className="font-bold text-sky-200 flex items-center gap-1.5">
                  <Moon className="w-4 h-4 text-sky-400" />
                  <span>Tipos de sueño variados</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  Aparecen Pokémon con distintos tipos de sueño durante el estudio, sin importar cuál haya sido tu tipo de sueño ese día.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Debut of Hisuian Growlithe & Arcanine */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/40 via-stone-900/60 to-violet-950/40 border border-amber-400/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-300">
                <span>🌋</span>
                <span>Debut: Growlithe y Arcanine (Forma de Hisui)</span>
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                Tipo Roca • Baya Zidra • Sueño Medio
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                <img
                  src="/images/pokemon/growlithehisui.png"
                  alt="Growlithe (Forma de Hisui)"
                  className="w-14 h-14 object-contain drop-shadow flex-shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-bold text-white text-xs">Growlithe (Forma de Hisui)</div>
                  <div className="text-[11px] text-amber-200/80">Frec. 1h 13min 20s • Inv. 9 • 5 pts</div>
                  <div className="text-[10px] text-white/60 mt-0.5">Hierba · Seta · Jengibre</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                <img
                  src="/images/pokemon/arcaninehisui.png"
                  alt="Arcanine (Forma de Hisui)"
                  className="w-14 h-14 object-contain drop-shadow flex-shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-bold text-white text-xs">Arcanine (Forma de Hisui)</div>
                  <div className="text-[11px] text-amber-200/80">Frec. 43min 20s • Inv. 17 • 20 pts</div>
                  <div className="text-[10px] text-white/60 mt-0.5">Evolución: Piedra Fuego + 80 car.</div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-black/25 border border-white/10 text-xs text-white/80 leading-relaxed space-y-1">
              <div className="font-bold text-amber-200">⚡ Nueva habilidad principal: Ayuda hábil S (Skillful Help S)</div>
              <p>
                Otorga al instante <strong>3 a 7 ayudas</strong> (Nv. 1–7) de un Pokémon ayudante aleatorio y realiza <strong>1 a 6 tiradas</strong> para darle un bonus de activación extra de su habilidad principal.
              </p>
              <p className="text-[11px] text-white/60">
                Aparecen desde el <strong>7 dic. a las 15:00</strong> en Isla Verdegal, Cueva Pardagrís, Tundra Galanto, Verdegal Experto y <strong>Playa Turquesa Experto</strong> (mayor probabilidad allí). Ya están disponibles en la Pokédex y el Optimizador.
              </p>
            </div>
          </div>

          {/* Section 3: Featured Encounters by Area */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-emerald-300">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>Probabilidades de encuentro por zona</span>
            </h4>

            {/* Area filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {EVENT_AREA_SPAWNS.map(area => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setSelectedAreaId(area.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors border ${
                    selectedAreaId === area.id
                      ? 'bg-violet-500/30 text-white border-violet-400/50'
                      : 'bg-white/[0.04] text-white/65 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {area.name}
                  {area.highRate.length > 0 && (
                    <span className="ml-1 text-amber-300" title="Aparece Growlithe/Arcanine de Hisui">★</span>
                  )}
                </button>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
              {currentArea.highRate.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-amber-300 mb-1">
                    🔥 Probabilidad de encuentro alta
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentArea.highRate.map(name => (
                      <span
                        key={name}
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-100 border border-amber-400/35"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold text-violet-300 mb-1">
                  ✨ Probabilidad ligeramente mayor ({currentArea.slightlyHigher.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {currentArea.slightlyHigher.map(name => (
                    <span
                      key={name}
                      className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.07] text-white/85 border border-white/10"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              {currentArea.note && (
                <p className="text-[11px] text-emerald-200/85 pt-1 border-t border-white/10">
                  💡 {currentArea.note}
                </p>
              )}
            </div>
          </div>

          {/* Section 4: Tactical Advice & Official Notes */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <div className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-emerald-300">
              <Info className="w-4 h-4 text-emerald-400" />
              <span>Estrategia recomendada y notas oficiales</span>
            </div>
            <ul className="space-y-1.5 text-xs text-white/75 leading-relaxed list-disc pl-4">
              <li>
                <strong>Brillan los especialistas en Habilidades sin semillas:</strong> Con el <strong>+3 niveles</strong> y <strong>×1,5 activación</strong>, Pokémon con habilidad Nv. 1–4 (como <em>Dedenne</em>, <em>Magnezone</em>, <em>Mismagius</em>, <em>Ampharos</em>, <em>Espeon</em>, <em>Gardevoir</em> o <em>Mew</em>) rinden casi como si estuvieran al máximo.
              </li>
              <li>
                <strong>Recoge con más frecuencia:</strong> Al dispararse un 50% más seguido, revisa tu equipo cada 2–3 horas para no perder activaciones por el tope de 2 acumulaciones de habilidad.
              </li>
              <li>
                <strong>Notas oficiales:</strong> Cada día del evento reinicia a las <strong>04:00 AM</strong>. El +3 de nivel nunca supera el nivel máximo de la habilidad, y el valor mostrado en la ficha del Pokémon es el valor previo al bonus del evento.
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
