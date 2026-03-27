import { z } from "zod";

// Import OpenRouter transform function
import { transformArticle as openRouterTransform, ArticleInput, TransformedArticle } from '../openrouter';
import { ARTICLE_TRANSFORM_PROMPT } from '../prompts';

export const TransformedSchema = z.object({
  title: z.string().min(8).max(140),
  subtitle: z.string().min(10).max(220),
  content: z.string().min(800).max(12000),
  keyFacts: z.array(z.string().min(5).max(140)).min(4).max(6),
  toneLevel: z.number().int().min(1).max(10),
  tags: z.array(z.string().min(2).max(32)).min(2).max(8)
});

export type Transformed = z.infer<typeof TransformedSchema>;

export type TransformSettings = {
  toneLevel: number;
  biasPreset?: string;
};

function violatesHeuristic(text: string) {
  const t = text.toLowerCase();
  const banned = [
    // explicit slurs (keep short; heuristic only)
    "kike",
    "nigger",
    "faggot",
    "cikán",
    "židá",
    "teplouš"
  ];
  return banned.some((w) => t.includes(w));
}

async function geminiTransform(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY");

  const model = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const userPrompt = [
    "Vezmi tento originální titulek a shrnutí a přepiš do maximálně absurdní satirické verze v češtině.",
    "Zachovej seriózní 'news' tón, ale obsah je přehnaně konspirační a absurdní.",
    `Tone level: ${opts.settings.toneLevel} / 10`,
    `Bias preset: ${opts.settings.biasPreset ?? "mix"}`,
    "",
    `ORIGINÁLNÍ TITULEK: ${opts.rawTitle}`,
    `ORIGINÁLNÍ SHRNUTÍ: ${opts.rawSummary ?? ""}`,
    "",
    "Výstupní formát (přesně takto strukturovaný JSON):",
    `{
  "title": "...",
  "subtitle": "...",
  "content": "...",
  "keyFacts": ["...", "...", "...", "..."],
  "toneLevel": ${opts.settings.toneLevel},
  "tags": ["...", "..."]
}`
  ].join("\n");

  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: `${ARTICLE_TRANSFORM_PROMPT}\n\n${userPrompt}` }]
      }
    ],
    generationConfig: {
      temperature: 1.0,
      topP: 0.95,
      maxOutputTokens: 2048
    }
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store"
  });

  if (!res.ok) {
    throw new Error(`Gemini error: ${res.status}`);
  }

  type GeminiResponse = {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const json = (await res.json()) as GeminiResponse;
  const text =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ??
    "";

  const raw = text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(raw);
  const transformed = TransformedSchema.parse(parsed);

  if (violatesHeuristic(JSON.stringify(transformed))) {
    throw new Error("LLM output failed safety heuristic.");
  }

  return transformed;
}

/**
 * Transformuje článek pomocí OpenRouter API
 * Adaptér který převádí mezi formáty
 */
async function openRouterTransformAdapter(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}): Promise<Transformed> {
  // Konverze z formátu lib/providers/llm.ts do formátu openrouter
  const articleInput: ArticleInput = {
    title: opts.rawTitle,
    subtitle: opts.rawSummary ?? undefined,
    content: opts.rawSummary ?? '',
  };

  // Volání OpenRouter transformace
  const transformed = await openRouterTransform(articleInput);

  // Konverze z openrouter formátu do formátu Transformed
  // OpenRouter vrací: title, subtitle, content, keyFacts, hateLevel
  // My potřebujeme: title, subtitle, content, keyFacts, toneLevel, tags
  
  // Odhadneme toneLevel z hateLevel
  const toneLevelMap: Record<TransformedArticle['hateLevel'], number> = {
    'LOW': 3,
    'MEDIUM': 5,
    'HIGH': 7,
    'EXTREME': 9
  };
  
  const toneLevel = opts.settings.toneLevel ?? toneLevelMap[transformed.hateLevel] ?? 5;

  // Generujeme tagy na základě obsahu
  const isMaxChaos = (opts.settings.toneLevel ?? 0) >= 9;
  const tags = [
    'satira',
    'konspirace',
    isMaxChaos ? 'chaos' : transformed.hateLevel === 'EXTREME' || transformed.hateLevel === 'HIGH' ? 'chaos' : 'absurdno',
    opts.settings.biasPreset ? `bias:${opts.settings.biasPreset}` : 'bias:mix',
    'premium-news-parody',
    'openrouter'
  ].slice(0, 6);

  return {
    title: transformed.title,
    subtitle: transformed.subtitle,
    content: transformed.content,
    keyFacts: transformed.keyFacts,
    toneLevel,
    tags
  };
}

/**
 * Transformuje článek pomocí zvoleného LLM poskytovatele
 * 
 * Podporovaní poskytovatelé:
 * - "openrouter" (výchozí): Používá bezplatné modely OpenRouter (openrouter/free, stepfun/step-3.5-flash:free)
 * - "gemini": Používá Google Gemini API
 * 
 * Proměnné prostředí:
 * - LLM_PROVIDER: volba poskytovatele (výchozí: "openrouter")
 * - OPENROUTER_API_KEY: API klíč pro OpenRouter
 * - OPENROUTER_MODEL: vlastní model pro OpenRouter (volitelný)
 * - GEMINI_API_KEY: API klíč pro Gemini
 * - GEMINI_MODEL: model pro Gemini (výchozí: gemini-2.0-flash)
 * 
 * POZNÁMKA: Pokud OpenRouter selže, `lib/openrouter.ts` použije fallback satiru (ale primárně se volá reálné API).
 */
export async function transformArticle(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}): Promise<Transformed> {
  const provider = (process.env.LLM_PROVIDER ?? "openrouter").toLowerCase();

  if (provider === "gemini") {
    // Gemini - throws error if fails, no fallback to mock
    return await geminiTransform(opts);
  }

  if (provider === "openrouter") {
    // OpenRouter - throws error if fails, no fallback to mock
    return await openRouterTransformAdapter(opts);
  }

  // Unknown provider - throw error
  throw new Error(`Unknown LLM provider: ${provider}`);
}
