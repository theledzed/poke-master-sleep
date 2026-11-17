// Vercel Serverless Function: POST /api/coach-team
// Hybrid Tactical Team Coach powered by Gemini 3.5 Flash-Lite / Flash
// Analyzes precomputed mathematical digest from optimizer.ts

let cachedWinningCoachModel: string | null = null;

const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
  'gemini-flash-latest'
];

const COACH_SYSTEM_PROMPT = `Eres el Coach Táctico de Élite de Pokémon Sleep (reglas oficiales RaenonX / Serebii).
Tu misión es interpretar el resumen matemático precalculado del equipo del jugador y entregar un diagnóstico estratégico claro, motivador y accionable en español.

REGLAS DE ORO:
1. NUNCA calcules ni inventes números de vigor o ingredientes. Las cifras en el JSON de entrada son 100% exactas y verificadas determinísticamente por el motor del juego.
2. tierGrade: Asigna una nota táctica ('S+', 'S', 'A', 'B', 'C') según la sinergia, consistencia de las 3 comidas diarias y velocidad de llenado.
3. headline: Frase titular impactante de 1 línea en español (ej. "Enfoque brutal en bayas pero con riesgo de déficit de Leche Mu-mu en la cena").
4. executiveSummary: Párrafo conciso (2-3 oraciones) resumiendo el estado general del equipo y potencial semanal.
5. bottlenecks: Analiza ingredientes con margen < 15% o déficit, y riesgos de pérdida de habilidades por falta de inventario.
6. dayNightPlan:
   - dayStrategy: Cómo jugar de día (frecuencia óptima de recolección según el Pokémon que llena más rápido su bolsa).
   - nightSwapSuggestion: Recomendación para la noche (rotación a especialistas de bayas antes de dormir si los de ingredientes tienen bolsas pequeñas que se saturan en <3 horas).
7. recommendedSwaps: Selecciona de 1 a 3 cambios ÚNICAMENTE de la lista 'precomputedSwaps' provista en el digest. Usa exactamente 'removePokemonId' y 'addPokemonId' y explica el beneficio táctico. Si el equipo actual ya es óptimo o no hay mejores suplentes, deja la lista vacía.
8. quickWins: 2 a 4 tips rápidos de inversión (subida de nivel Nv. 30 / Nv. 50, piedras evolutivas o semillas).`;

const COACH_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    tierGrade: { type: 'STRING' },
    headline: { type: 'STRING' },
    executiveSummary: { type: 'STRING' },
    bottlenecks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          detail: { type: 'STRING' },
          severity: { type: 'STRING' }
        },
        required: ['title', 'detail', 'severity']
      }
    },
    dayNightPlan: {
      type: 'OBJECT',
      properties: {
        dayStrategy: { type: 'STRING' },
        nightSwapSuggestion: { type: 'STRING' }
      },
      required: ['dayStrategy', 'nightSwapSuggestion']
    },
    recommendedSwaps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          removePokemonId: { type: 'STRING' },
          addPokemonId: { type: 'STRING' },
          reason: { type: 'STRING' }
        },
        required: ['removePokemonId', 'addPokemonId', 'reason']
      }
    },
    quickWins: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    }
  },
  required: ['tierGrade', 'headline', 'executiveSummary', 'bottlenecks', 'dayNightPlan', 'recommendedSwaps', 'quickWins']
};

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildGenerationConfig(model: string, minimalFallback = false) {
  if (minimalFallback) {
    return { responseMimeType: 'application/json' };
  }
  const lower = model.toLowerCase();
  const isLite = lower.includes('lite');
  const config: Record<string, any> = {
    responseMimeType: 'application/json',
    maxOutputTokens: isLite ? 1200 : 1800,
    responseSchema: COACH_RESPONSE_SCHEMA
  };
  if (!isLite) {
    if (/gemini-3/.test(lower)) {
      config.thinkingConfig = { thinkingLevel: 'minimal' };
    } else if (/gemini-2\.5/.test(lower)) {
      config.thinkingConfig = { thinkingBudget: 0 };
    }
  }
  return config;
}

function extractJsonFromCandidate(candidateData: any): any {
  const candidate = candidateData?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p: any) => p.text || '').join('') || '';
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Usa POST para consultar al Coach IA.' });
  }

  try {
    const { digest, apiKey: clientApiKey } = req.body || {};
    if (!digest) {
      return res.status(400).json({ error: 'MISSING_DIGEST', message: 'Se requiere el digest táctico del equipo.' });
    }

    const apiKey =
      clientApiKey ||
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      return res.status(401).json({
        error: 'NO_API_KEY',
        message: 'No hay GEMINI_API_KEY configurada en el servidor ni en la petición.'
      });
    }

    const queue: string[] = cachedWinningCoachModel
      ? [cachedWinningCoachModel, ...DEFAULT_MODELS.filter(m => m !== cachedWinningCoachModel)]
      : [...DEFAULT_MODELS];

    let resultJson: any = null;
    let lastError: any = null;
    const tried = new Set<string>();

    while (queue.length > 0 && !resultJson) {
      const model = queue.shift()!;
      if (tried.has(model)) continue;
      tried.add(model);

      for (const minimalFallback of [false, true]) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`;

          const userPromptText = `Analiza este digest táctico de Pokémon Sleep y genera el diagnóstico estratégico JSON:\n\n${JSON.stringify(
            digest,
            null,
            2
          )}`;

          const requestBody = {
            systemInstruction: {
              parts: [{ text: COACH_SYSTEM_PROMPT }]
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: userPromptText }]
              }
            ],
            generationConfig: buildGenerationConfig(model, minimalFallback)
          };

          const response = await fetchWithTimeout(
            url,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestBody)
            },
            12000
          );

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            const errMsg: string = errData?.error?.message || `HTTP ${response.status}`;
            const lowerMsg = errMsg.toLowerCase();

            if (
              response.status === 401 ||
              response.status === 403 ||
              lowerMsg.includes('api_key_invalid') ||
              lowerMsg.includes('api key not valid')
            ) {
              return res.status(401).json({
                error: 'INVALID_API_KEY',
                message: 'API Key de Google AI Studio inválida o sin permisos.'
              });
            }

            if (response.status === 429 || lowerMsg.includes('quota') || lowerMsg.includes('resource_exhausted')) {
              return res.status(429).json({
                error: 'QUOTA_EXCEEDED',
                message: 'Límite por minuto alcanzado en Google AI Studio. Intenta de nuevo en unos segundos.'
              });
            }

            if (!minimalFallback && response.status === 400 && (lowerMsg.includes('responseschema') || lowerMsg.includes('thinking'))) {
              continue;
            }

            throw new Error(errMsg);
          }

          const data = await response.json();
          resultJson = extractJsonFromCandidate(data);
          if (resultJson) {
            cachedWinningCoachModel = model;
            break;
          }
        } catch (err: any) {
          lastError = err;
          break;
        }
      }
    }

    if (!resultJson) {
      return res.status(502).json({
        error: 'COACH_FAILED',
        message: lastError?.message || 'No se pudo obtener el análisis del Coach IA con los modelos disponibles.'
      });
    }

    return res.status(200).json({
      success: true,
      data: resultJson
    });
  } catch (error: any) {
    console.error('Error in coach-team API:', error);
    return res.status(500).json({
      error: 'COACH_FAILED',
      message: error.message || 'Error interno al consultar al Coach IA.'
    });
  }
}
