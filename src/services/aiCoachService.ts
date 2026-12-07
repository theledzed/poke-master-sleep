import { Pokemon, SnorlaxConfig, MealPlan } from '../types/pokemon';
import { evaluateTeam, isFeastEventActive, isHalloweenEventActive, isDreamShardEventActive, isSkillWeekEventActive, FEAST_NUT } from './optimizer';
import { isSpecialPokemon } from './pokeApiService';

export interface TacticalDigestMember {
  id: string;
  name: string;
  level: number;
  specialty: string;
  berry: string;
  timeToFillHours: number;
  totalInventory: number;
  dailyBerryVigor: number;
  dailySkillVigor: number;
  isHealer: boolean;
}

export interface TacticalDigestBottleneck {
  ingredient: string;
  producedDaily: number;
  requiredDaily: number;
  marginPercent: number;
  isDeficit: boolean;
}

export interface TacticalDigestSwap {
  removePokemonId: string;
  removePokemonName: string;
  addPokemonId: string;
  addPokemonName: string;
  addSpecialty: string;
  addLevel: number;
  vigorDelta: number;
  reasonHint: string;
}

export interface TacticalDigestQuickWin {
  pokemonId: string;
  pokemonName: string;
  currentLevel: number;
  targetLevel: number;
  benefit: string;
}

export interface TacticalDigest {
  team: TacticalDigestMember[];
  metrics: {
    totalDailyVigor: number;
    berryVigorDaily: number;
    cookingVigorDaily: number;
    skillVigorDaily: number;
    areaBonus: number;
    goodCampTicket: boolean;
    isSunday: boolean;
  };
  meals: {
    mealName: string;
    recipeName: string;
    recipeVigor: number;
    fillerVigor: number;
    totalMealVigor: number;
    isFeastNutRecipe: boolean;
  }[];
  recipeBottlenecks: TacticalDigestBottleneck[];
  precomputedSwaps: TacticalDigestSwap[];
  levelQuickWins: TacticalDigestQuickWin[];
  context: {
    island: string;
    dishType: string;
    playstyle: string;
    feastEventActive: boolean;
    halloweenEventActive: boolean;
    dreamShardEventActive: boolean;
    skillWeekEventActive: boolean;
  };
}

export interface HydratedSwap {
  removePokemon: Pokemon;
  addPokemon: Pokemon;
  vigorDelta: number;
  reason: string;
}

export interface AiCoachBottleneck {
  title: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
}

export interface AiCoachResponse {
  tierGrade: 'S+' | 'S' | 'A' | 'B' | 'C';
  headline: string;
  executiveSummary: string;
  bottlenecks: AiCoachBottleneck[];
  dayNightPlan: {
    dayStrategy: string;
    nightSwapSuggestion: string;
  };
  recommendedSwaps: HydratedSwap[];
  quickWins: string[];
  isFallback?: boolean;
}

/**
 * Builds the compact tactical digest with 100% deterministic numbers from evaluateTeam()
 */
export function buildTeamTacticalDigest(
  currentTeam: Pokemon[],
  allPokemons: Pokemon[],
  config: SnorlaxConfig
): TacticalDigest {
  const evaluation = evaluateTeam(currentTeam, config);
  const productions = evaluation.productions || [];

  const teamMembers: TacticalDigestMember[] = currentTeam.map((p, idx) => {
    const prod = productions[idx];
    return {
      id: p.id,
      name: p.name,
      level: p.level,
      specialty: p.specialty,
      berry: p.berry,
      timeToFillHours: prod?.timeToFillHours ?? 3.5,
      totalInventory: prod?.totalInventory ?? 25,
      dailyBerryVigor: prod?.dailyBerryVigor ?? 0,
      dailySkillVigor: prod?.dailySkillVigor ?? 0,
      isHealer: prod?.isHealer ?? false
    };
  });

  // Calculate ingredient consumption across the 3 planned meals
  const requiredDaily: Record<string, number> = {};
  for (const meal of evaluation.meals) {
    if (meal.recipe.baseVigor > 0) {
      for (const [ing, count] of Object.entries(meal.recipe.ingredients)) {
        requiredDaily[ing] = (requiredDaily[ing] || 0) + count;
      }
    }
  }

  const recipeBottlenecks: TacticalDigestBottleneck[] = Object.entries(requiredDaily).map(([ing, req]) => {
    const prod = evaluation.dailyIngredientProduction[ing] || 0;
    const margin = Math.round(((prod - req) / Math.max(1, req)) * 100);
    return {
      ingredient: ing,
      producedDaily: prod,
      requiredDaily: req,
      marginPercent: margin,
      isDeficit: prod < req
    };
  }).sort((a, b) => a.marginPercent - b.marginPercent);

  // Precompute Top 5 Swaps against player's box
  const candidatePool = allPokemons
    .filter(p => !currentTeam.some(m => m.id === p.id))
    .slice(0, 16);

  const swapCandidates: TacticalDigestSwap[] = [];
  const currentBaseVigor = evaluation.totalDailyVigor;

  for (const removeMon of currentTeam) {
    for (const addMon of candidatePool) {
      // Validate Special Pokemon rule (max 1 legendary unless Eon pair)
      if (isSpecialPokemon(addMon)) {
        const remainingSpecials = currentTeam.filter(m => m.id !== removeMon.id && isSpecialPokemon(m));
        if (remainingSpecials.length > 0) {
          const isEonPair = remainingSpecials.length === 1 &&
            ((addMon.name.toLowerCase().includes('latias') && remainingSpecials[0].name.toLowerCase().includes('latios')) ||
             (addMon.name.toLowerCase().includes('latios') && remainingSpecials[0].name.toLowerCase().includes('latias')));
          if (!isEonPair) continue;
        }
      }

      const testTeam = currentTeam.map(m => m.id === removeMon.id ? addMon : m);
      const testEval = evaluateTeam(testTeam, config);
      const delta = testEval.totalDailyVigor - currentBaseVigor;

      if (delta > 1500) {
        swapCandidates.push({
          removePokemonId: removeMon.id,
          removePokemonName: removeMon.name,
          addPokemonId: addMon.id,
          addPokemonName: addMon.name,
          addSpecialty: addMon.specialty,
          addLevel: addMon.level,
          vigorDelta: delta,
          reasonHint: delta > 10000
            ? `Aumento masivo de vigor (+${delta.toLocaleString()} pts/día)`
            : `Mayor rendimiento en ${addMon.specialty.toLowerCase()} (+${delta.toLocaleString()} pts/día)`
        });
      }
    }
  }

  // Sort and take top 5 precomputed swaps
  swapCandidates.sort((a, b) => b.vigorDelta - a.vigorDelta);
  const precomputedSwaps = swapCandidates.slice(0, 5);

  // Quick wins: Look for Pokémon near level thresholds (27-29 -> 30, 47-49 -> 50)
  const quickWinMons = [...currentTeam, ...candidatePool.slice(0, 6)];
  const levelQuickWins: TacticalDigestQuickWin[] = [];
  const seenQuickWinIds = new Set<string>();

  for (const p of quickWinMons) {
    if (seenQuickWinIds.has(p.id)) continue;
    if (p.level >= 27 && p.level <= 29) {
      seenQuickWinIds.add(p.id);
      levelQuickWins.push({
        pokemonId: p.id,
        pokemonName: p.name,
        currentLevel: p.level,
        targetLevel: 30,
        benefit: `Sube a Nv. 30 para desbloquear su 2° ingrediente y duplicar su aporte culinario`
      });
    } else if (p.level >= 47 && p.level <= 49) {
      seenQuickWinIds.add(p.id);
      levelQuickWins.push({
        pokemonId: p.id,
        pokemonName: p.name,
        currentLevel: p.level,
        targetLevel: 50,
        benefit: `Sube a Nv. 50 para desbloquear su 3ª subhabilidad de alto impacto`
      });
    }
  }

  return {
    team: teamMembers,
    metrics: {
      totalDailyVigor: evaluation.totalDailyVigor,
      berryVigorDaily: evaluation.berryVigorDaily,
      cookingVigorDaily: evaluation.cookingVigorDaily,
      skillVigorDaily: evaluation.skillVigorDaily,
      areaBonus: config.areaBonus || 0,
      goodCampTicket: Boolean(config.goodCampTicket),
      isSunday: Boolean(config.isSunday)
    },
    meals: evaluation.meals.map(m => ({
      mealName: m.mealName,
      recipeName: m.recipe.name,
      recipeVigor: m.recipeVigor,
      fillerVigor: m.fillerVigor,
      totalMealVigor: m.totalMealVigor,
      isFeastNutRecipe: Boolean(m.recipe.ingredients[FEAST_NUT])
    })),
    recipeBottlenecks,
    precomputedSwaps,
    levelQuickWins: levelQuickWins.slice(0, 4),
    context: {
      island: config.island || 'greengrass',
      dishType: config.dishType,
      playstyle: config.dayPlaystyle || 'standard',
      feastEventActive: isFeastEventActive(config),
      halloweenEventActive: isHalloweenEventActive(config),
      dreamShardEventActive: isDreamShardEventActive(config),
      skillWeekEventActive: isSkillWeekEventActive(config)
    }
  };
}

/**
 * Builds a deterministic fallback analysis when offline or without Gemini API key
 */
export function buildDeterministicFallbackReport(
  digest: TacticalDigest,
  allPokemons: Pokemon[],
  currentTeam: Pokemon[]
): AiCoachResponse {
  const completedRecipes = digest.meals.filter(m => m.recipeName && !m.recipeName.includes('Mixto')).length;
  const deficits = digest.recipeBottlenecks.filter(b => b.isDeficit);
  const tightMargins = digest.recipeBottlenecks.filter(b => !b.isDeficit && b.marginPercent < 15);

  let tierGrade: AiCoachResponse['tierGrade'] = 'B';
  if (completedRecipes === 3 && deficits.length === 0 && tightMargins.length === 0) {
    tierGrade = 'S+';
  } else if (completedRecipes === 3 && deficits.length === 0) {
    tierGrade = 'S';
  } else if (completedRecipes >= 2 && deficits.length <= 1) {
    tierGrade = 'A';
  } else if (completedRecipes >= 1) {
    tierGrade = 'B';
  } else {
    tierGrade = 'C';
  }

  const fastestMon = [...digest.team].sort((a, b) => a.timeToFillHours - b.timeToFillHours)[0];
  const fastestFillHours = fastestMon ? fastestMon.timeToFillHours.toFixed(1) : '3.0';

  const bottlenecks: AiCoachBottleneck[] = [];
  for (const def of deficits) {
    bottlenecks.push({
      title: `Déficit de ${def.ingredient}`,
      detail: `Faltan ${def.requiredDaily - def.producedDaily} uds/día para cocinar las 3 comidas planificadas.`,
      severity: 'high'
    });
  }
  for (const tight of tightMargins) {
    bottlenecks.push({
      title: `Margen ajustado en ${tight.ingredient}`,
      detail: `Solo +${tight.marginPercent}% de holgura. Si el RNG de ayudas falla, podrías no completar una comida.`,
      severity: 'medium'
    });
  }

  const hydratedSwaps: HydratedSwap[] = [];
  for (const s of digest.precomputedSwaps.slice(0, 3)) {
    const removeMon = currentTeam.find(p => p.id === s.removePokemonId);
    const addMon = allPokemons.find(p => p.id === s.addPokemonId);
    if (removeMon && addMon) {
      hydratedSwaps.push({
        removePokemon: removeMon,
        addPokemon: addMon,
        vigorDelta: s.vigorDelta,
        reason: s.reasonHint
      });
    }
  }

  const quickWins = digest.levelQuickWins.map(
    q => `Subir a ${q.pokemonName} de Nv. ${q.currentLevel} a Nv. ${q.targetLevel}: ${q.benefit}.`
  );

  return {
    tierGrade,
    headline: completedRecipes === 3
      ? `Equipo consistente con 3/3 comidas de receta aseguradas y ${digest.metrics.totalDailyVigor.toLocaleString()} vigor/día`
      : `Equipo con alta producción de bayas pero dependiente de ${deficits.map(d => d.ingredient).join(', ') || 'ingredientes'}`,
    executiveSummary: `El equipo genera ~${digest.metrics.totalDailyVigor.toLocaleString()} vigor diario (${digest.metrics.berryVigorDaily.toLocaleString()} en bayas, ${digest.metrics.cookingVigorDaily.toLocaleString()} en cocina). La recolección más crítica es ${fastestMon?.name || 'tu Pokémon líder'}, que satura inventario en ~${fastestFillHours}h.`,
    bottlenecks,
    dayNightPlan: {
      dayStrategy: `Recolecta cada ~${fastestFillHours} horas durante el día para evitar que ${fastestMon?.name || 'los recolectores'} pasen a Sneaky Snacking y detengan la recolección de ingredientes y procs de habilidad.`,
      nightSwapSuggestion: `Antes de dormir, rota a los miembros con inventario pequeño (<${fastestFillHours}h) por especialistas en bayas de tu caja. Durante las 8.5h de sueño, el Sneaky Snacking de bayas sumará vigor directo sin desperdiciar ingredientes.`
    },
    recommendedSwaps: hydratedSwaps,
    quickWins: quickWins.length > 0 ? quickWins : ['Conserva los caramelos para subir a tus especialistas de bayas favoritas.'],
    isFallback: true
  };
}

/**
 * Main AI Coach analysis function:
 * Queries /api/coach-team with the deterministic digest and hydrates the response.
 * Gracefully falls back to deterministic analysis if offline or unconfigured.
 */
export async function analyzeTeamWithAiCoach(
  currentTeam: Pokemon[],
  allPokemons: Pokemon[],
  config: SnorlaxConfig,
  apiKey?: string
): Promise<AiCoachResponse> {
  const digest = buildTeamTacticalDigest(currentTeam, allPokemons, config);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);

    const res = await fetch('/api/coach-team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ digest, apiKey }),
      signal: controller.signal
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      console.warn('Coach IA endpoint warning, falling back to deterministic coach:', errJson);
      return buildDeterministicFallbackReport(digest, allPokemons, currentTeam);
    }

    const payload = await res.json();
    const rawData = payload.data;

    if (!rawData || !rawData.tierGrade) {
      return buildDeterministicFallbackReport(digest, allPokemons, currentTeam);
    }

    // Hydrate recommended swaps with real Pokemon objects & precomputed vigorDelta
    const hydratedSwaps: HydratedSwap[] = [];
    if (Array.isArray(rawData.recommendedSwaps)) {
      for (const swap of rawData.recommendedSwaps) {
        const removeMon = currentTeam.find(p => p.id === swap.removePokemonId);
        const addMon = allPokemons.find(p => p.id === swap.addPokemonId);
        if (removeMon && addMon) {
          const precomputed = digest.precomputedSwaps.find(
            s => s.removePokemonId === removeMon.id && s.addPokemonId === addMon.id
          );
          hydratedSwaps.push({
            removePokemon: removeMon,
            addPokemon: addMon,
            vigorDelta: precomputed?.vigorDelta || 0,
            reason: swap.reason || precomputed?.reasonHint || 'Optimización táctica recomendada'
          });
        }
      }
    }

    return {
      tierGrade: rawData.tierGrade,
      headline: rawData.headline || 'Diagnóstico de Equipo',
      executiveSummary: rawData.executiveSummary || '',
      bottlenecks: Array.isArray(rawData.bottlenecks) ? rawData.bottlenecks : [],
      dayNightPlan: rawData.dayNightPlan || {
        dayStrategy: 'Recolecta periódicamente según la bolsa más rápida.',
        nightSwapSuggestion: 'Considera rotar especialistas a la noche.'
      },
      recommendedSwaps: hydratedSwaps.length > 0
        ? hydratedSwaps
        : buildDeterministicFallbackReport(digest, allPokemons, currentTeam).recommendedSwaps,
      quickWins: Array.isArray(rawData.quickWins) && rawData.quickWins.length > 0
        ? rawData.quickWins
        : buildDeterministicFallbackReport(digest, allPokemons, currentTeam).quickWins,
      isFallback: false
    };
  } catch (err) {
    console.warn('Network error reaching Coach IA endpoint, using deterministic fallback:', err);
    return buildDeterministicFallbackReport(digest, allPokemons, currentTeam);
  }
}
