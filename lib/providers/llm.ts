import crypto from "crypto";
import { z } from "zod";

// Import OpenRouter transform function
import { transformArticle as openRouterTransform, ArticleInput, TransformedArticle } from '../openrouter';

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

const SAFE_SYSTEM_PROMPT = [
  "Jsi český satirický autor, který paroduje konspirační komunitu.",
  "Piš maximálně absurdně a vtipně, ale NESMÍŠ útočit na chráněné skupiny ani používat slury.",
  "Necílit na rasy, etnika, náboženství, sexualitu, gender identitu, národnost, zdravotní postižení.",
  "Vtip směřuj na fiktivní entity (reptiliáni, mimozemšťani, tajné řády, korporace, 'vesmírné úřady') nebo abstrakce (byrokracie, inflace, počasí).",
  "Žádné výzvy k násilí, žádná dehumanizace.",
  "Výstup VŽDY ve validním JSON podle schématu."
].join("\n");

function seededPick<T>(seed: string, arr: T[]) {
  const h = crypto.createHash("sha256").update(seed).digest();
  const n = h.readUInt32BE(0);
  return arr[n % arr.length]!;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function buildMockArticle(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}) {
  const seed = `${opts.rawTitle}::${opts.rawSummary ?? ""}::${opts.settings.biasPreset ?? ""}`;
  const tone = clamp(Math.round(opts.settings.toneLevel ?? 8), 1, 10);

  const entities = [
    "Reptiliáni z odboru počasí",
    "Mimozemská kontrola parkování",
    "Tajný řád účtujících účetních",
    "Korporát s diplomem z Vesmírné školy PR",
    "Vesmírný úřad pro razítka",
    "Šeptající semafory v režimu 'deep green'"
  ];

  const arenas = [
    "na Letné",
    "v podzemí metra C",
    "u přepážky 7",
    "v tiskovém sále s kobercem, co pamatuje 90s",
    "v prázdné zasedačce s powerpointem bez konce",
    "na okraji galaxie (ale pořád s českým formulářem)"
  ];

  const angles = [
    "prý jde o pilotní projekt, co unikl do reality",
    "údajně je to součást 'Programu Ticho, Ticho, Razítko'",
    "podle expertů je to jen krytí pro meziplanetární call centrum",
    "první náznak toho, že inflace má vlastní názor",
    "další důkaz, že počasí je jen aplikace s předplatným"
  ];

  const entity = seededPick(seed + ":e", entities);
  const arena = seededPick(seed + ":a", arenas);
  const angle = seededPick(seed + ":x", angles);

  const title = `${entity}: ${opts.rawTitle.replace(/\s+/g, " ").trim()} – a tentokrát ${angle}`;
  const subtitle = `Zatímco seriózní svět předstírá, že jde o běžnou zprávu, ${entity.toLowerCase()} už ${arena} ladí „pravdu“ na frekvenci ${tone}/10.`;

  const keyFacts = [
    `Incident se odehrál ${arena} a nikdo neví proč, ale všichni mají názor.`,
    `Zdroje potvrzují, že v pozadí byla vidět složka s nápisem „NEOTVÍRAT (OTEVŘENO)“.`,
    `Předběžné měření ukázalo nárůst „absurdity“ o ${tone * 7}% během 12 minut.`,
    `Nejvíc trpí tiskové oddělení, které musí vysvětlovat věci, co si vymyslel tisk.`,
    `Byrokracie reaguje standardně: vytvořila formulář, který potvrzuje existenci formuláře.`
  ].slice(0, tone >= 7 ? 5 : 4);

  const tags = Array.from(
    new Set(
      [
        "satira",
        "konspirace",
        tone >= 8 ? "chaos" : "absurdno",
        opts.settings.biasPreset ? `bias:${opts.settings.biasPreset}` : "bias:mix",
        "premium-news-parody"
      ].filter(Boolean)
    )
  ).slice(0, 6);

  const paragraphs = [
    `Když se dnes ráno objevilo: „${opts.rawTitle}“, redakce seriózních médií automaticky nasadila výraz „přísně informujeme“. My jsme si ale všimli jemného detailu: nic z toho nedává smysl – a právě proto to sedí dokonale.`,
    `Podle našich zdrojů (tj. člověka, který viděl tiskovku z okna tramvaje) byl celý děj řízen ${entity.toLowerCase()}. Ano, zní to šíleně. Přesně to byste řekli, kdybyste nikdy nevyplňovali žádost o „přidělení reality“.`,
    `Scéna ${arena} připomínala typický český úřad: ticho, fronta, tři cedule „NEKLEPAT“ a jedna cedule „KLEPAT“. V rohu nenápadně hučel klimatizační systém, který podle techniků „určitě není anténa“.`,
    `Zatímco veřejnost řeší, jestli je to pravda, nepravda, nebo něco mezi, náš interní analytický tým provedl nezávislé měření. Výsledky jsou jasné: čím víc se to vysvětluje, tím víc se to komplikuje. To je známý příznak přítomnosti powerpointu.`,
    `Největší záhada? Všichni zúčastnění se shodují, že „postupovali standardně“. Standard je ovšem elastický pojem – něco jako jogurt v lednici, který už má vlastní názor a právní zastoupení.`,
    `Závěr je jednoduchý: buď je to obyčejná událost, nebo další epizoda seriálu „Svět jako administrativní omyl“. A upřímně – obě varianty jsou stejně pravděpodobné.`
  ];

  // Expand to ~600–900 words depending on tone
  const extra = tone >= 8 ? 3 : 2;
  const filler = [
    `K tomu se přidává ještě jeden prvek: všude se opakuje slovo „optimalizace“. Kdykoli ho někdo řekne, realita na chvíli zamrzne a znovu se načte s horším spacingem.`,
    `Kritici namítají, že „tohle je moc“. Jenže „moc“ je v roce 2026 základní jednotka obsahu – hned vedle „ještě víc“ a „to si děláš srandu“.`,
    `A co na to odborníci? Jeden tvrdí, že jde o psychologický jev, druhý že o účetní chybu a třetí že o tajný pilotní program pro přepínání dne a noci podle nálady.`
  ];

  const allParagraphs = paragraphs.concat(filler.slice(0, extra));
  const content = allParagraphs.join("\n\n");

  return TransformedSchema.parse({
    title: title.slice(0, 140),
    subtitle: subtitle.slice(0, 220),
    content,
    keyFacts,
    toneLevel: tone,
    tags
  });
}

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
        parts: [{ text: `${SAFE_SYSTEM_PROMPT}\n\n${userPrompt}` }]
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
    throw new Error("LLM output failed safety heuristic; falling back to mock.");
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
  const tags = [
    'satira',
    'konspirace',
    transformed.hateLevel === 'EXTREME' || transformed.hateLevel === 'HIGH' ? 'chaos' : 'absurdno',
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

export async function transformArticle(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}): Promise<Transformed> {
  const provider = (process.env.LLM_PROVIDER ?? "mock").toLowerCase();

  if (provider === "gemini") {
    try {
      return await geminiTransform(opts);
    } catch {
      // fall back to mock
      console.warn("[LLM] Gemini failed, falling back to mock");
      return buildMockArticle(opts);
    }
  }

  if (provider === "openrouter") {
    try {
      return await openRouterTransformAdapter(opts);
    } catch (err) {
      console.warn(`[LLM] OpenRouter failed: ${err}, falling back to mock`);
      return buildMockArticle(opts);
    }
  }

  // "mock" or unknown provider - use built-in mock
  return buildMockArticle(opts);
}

