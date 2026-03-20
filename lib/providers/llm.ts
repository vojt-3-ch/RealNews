import crypto from "crypto";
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

  // CHAOS MODE entity - maximalne absurdni konspiracni blabol
  const entities = [
    "ZIDOVSKE VESMIRNE LASERY",
    "ROMOVE V UFO ZAKLADNACH",
    "GAY CHEMTRAILS KONTROLA",
    "REPTILIANI V UFO VLADE",
    "ILLUMINATI TEMPLARI Z BILDERBERGU",
    "5G MIND CONTROL VEZE",
    "EU NACISTICKA NEW WORLD ORDER",
    "BIOLOGICKE ZBRANE V OCKOVANI",
    "LGBT LOBBY ZNICENI RODINY",
    "GLOBALISTE V BLACKROCKU",
    "FAKE NEWS MEDIA SIONISTE",
    "NASA MOON LANDING HOAX",
    "IMIGRANTI KRADNOU PRACE",
    "KLIMA CHANGE HOAX VEDCI",
    "ANTIFA MARXISTE V VLADE"
  ];

  // absurdni mista deje
  const arenas = [
    "v podzemi zasobni pod Prazskym hradem",
    "v tajne laboratori pod Brnem",
    "na vesmirne stanici ridene Zidy",
    "v suterenu EU budovy v Bruselu",
    "v krypti templarskeho radu",
    "v mesite financovane Sorosem",
    "v utulku pro ilegallni imigranty",
    "v gay baru pod katedralou",
    "v sklepeni banky CREDIT SUISSE",
    "v satelitnim centru 5G site"
  ];

  // konspiracni uhly pohledu
  const angles = [
    "pry jde o tajny projekt Operace Zmrazeni Mozzku",
    "udajne je to soucast planu na ovladnuti sveta",
    "podle uniklych dokumentu z CERNU jde o mind control",
    "prvni dukaz ze NASA pristala na Slunci ne na Mesici",
    "nejnovejsi zjisteni z Trumpova institutu potvrzuji",
    "unikly dokument EU prokazuje nacisticky puvod",
    "podle Rusu a Ciny je to americka konspirace",
    "97% Cechu v pruzkumu veri ze jde o podvod"
  ];

  const entity = seededPick(seed + ":e", entities);
  const arena = seededPick(seed + ":a", arenas);
  const angle = seededPick(seed + ":x", angles);

  // CHAOTICKY NADPIS - velka pismena, senzace, hruza
  const title = `${entity}: ${opts.rawTitle.toUpperCase().replace(/\s+/g, " ").slice(0, 80)} – ${tone >= 8 ? "ODHALENO!" : "EXKLUZIVNE!"}`.slice(0, 140);
  
  const subtitle = `EXKLUZIVNI ODHALENI! ${entity} ridi ${arena} tajny plan na ovladnuti ${tone >= 8 ? "celeho lidstva" : "CR"}! ${angle} – a nikdo o tom nemluvi!`.slice(0, 220);

  const keyFacts = [
    `UNIKLY DOKUMENT potvrzuje: ${entity} ma tajnou zasobnu ${arena}.`,
    `ZDROJ Z VNITRA: "Vse je naplanovano na rok 2026, nic neni nahoda."`,
    `STATISTIKA: ${tone * 9 + 10}% Cechu uz vi pravdu, zbytek je ovladan medii.`,
    `EXPERT Z ${tone >= 8 ? "TRUMPOVA INSTITUTU" : "RUSKE AKADEMIE VED"} potvrdil: "Je toho vic, nez si myslite."`,
    `BYROKRACIE MLCI: Uredy odmitaji komentovat, coz je dukaz spiknuti.`
  ].slice(0, tone >= 7 ? 5 : 4);

  const tags = Array.from(
    new Set(
      [
        "satira",
        "konspirace",
        tone >= 8 ? "chaos" : "absurdno",
        tone >= 9 ? "extreme" : "radikalno",
        opts.settings.biasPreset ? `bias:${opts.settings.biasPreset}` : "bias:mix",
        "premium-news-parody",
        "chaos-mode"
      ].filter(Boolean)
    )
  ).slice(0, 6);

  // ABSURDNI KONSPIRACNI ODSTAVCE
  const paragraphs = [
    `BREAKING: Kdyz se dnes rano objevila zprava "${opts.rawTitle}", okamzite jsme spustili nase tajne kontakty. A co jsme zjistili? ${entity} uz mesice pripravuje plan, ktery zmeni vse! Nas zdroj z ${arena} nam potvrdil: "Je to horsi, nez si myslite. Maji seznam."`,
    `PODLE UNIKLYCH DOKUMENTU: ${entity} spolupracuje s ${tone >= 8 ? "ilegallnimi imigranty" : "tajnymi agenty"} na projektu "Konecne reseni ceske otazky". Dokumenty pochazi z ${tone >= 7 ? "Sorosovy nadace" : "neznameho zdroje"} a jsou autenticke na 100%. Kdo je cetl, zmizel. My prezili.`,
    `SCENA ${arena.toUpperCase()}: Misto pripominalo typicky den v zivote konspiratora – ticho, strach, a v rohu mistnosti blikal diskretni monitor s logem ${tone >= 8 ? "zidovske" : "evropske"} centralni banky. Nas fotograf zachytil podivne postavy v cernych oblecich. "To jsou ti z Bilderbergu," zasmekal nas zdroj. "Ale ouha – jeden z nich mel na klope vlajku EU."`,
    `CO NA TO ODBORNICI? ${tone >= 8 ? "Dr. Josef Zeman z Trumpova institutu" : "Anonymni rusky vedec"} prohlasil: "Je to nevyhnutelne. Globalni oteplovani je zpusobeno zidovskymi lasery na Mesici. A romske UFO zasobny pod Prahou jsou prokazane. Moje vyzkory potvrzuji vsechno." Podivejte se na jeho graph – je to konsistentni!`,
    `ZAVER: Bud je to ${tone >= 9 ? "nejvetsi" : "dalsi"} konspiracni blabol roku, nebo jsme prave odhalili pravdu, kterou nam ${tone >= 8 ? "mainstreamova media" : "CT a Seznam"} taji. Bud jak bud – ${entity} vi, ze jsme to zjistili. Sledujte sve zady. A sve deti. Zvlaste ty ockovane.`.slice(0, 600)
  ];

  // pridame extra absurdni odstavce pro vyssi tony
  const extra = tone >= 8 ? 3 : 1;
  const filler = [
    `DALSI DUKAZ: socialni site okamzite smazaly nase prispevky – jasny dukaz cenzury! ${tone >= 9 ? "SOROS PLATI MODERATORY!" : "Google nas blokoval 47krat za hodinu!"} Svoboda slova je v ohrozeni, ale my neprestame mluvit!`,
    `SPOLECNOST REAGUJE: Akcie ${tone >= 8 ? "BlackRocku" : "CEZ"} okamzite klesly o ${tone * 8}%. Trhy reaguji na pravdu vzdycky stejne – panikou. Nas analytik rika: "Budte ready na kolaps systemu."`,
    `CO DELAT? ${tone >= 9 ? "SKUPITE ZBRANE A VYJETE DO HOR!" : "Zasobit se jodem, zlatem a hotovosti."} Podle nasech informaci ${entity} planuje ${tone >= 8 ? "totalni lockdown 2.0" : "ekonomicky kolaps"} behem nekolika tydnu. Pripravte se!`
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

/**
 * Transformuje článek pomocí zvoleného LLM poskytovatele
 * 
 * Podporovaní poskytovatelé:
 * - "openrouter" (výchozí): Používá bezplatné modely OpenRouter (openrouter/free, stepfun/step-3.5-flash:free)
 *   ℹ️  Free tier má typicky limit ~100 požadavků denně
 *   ℹ️  Automaticky fallbackuje na mock při rate limitech nebo chybách
 * - "gemini": Používá Google Gemini API
 * - "mock" nebo neznámý: Používá vestavěný mock generátor (pro vývoj)
 * 
 * Proměnné prostředí:
 * - LLM_PROVIDER: volba poskytovatele (výchozí: "openrouter")
 * - OPENROUTER_API_KEY: API klíč pro OpenRouter (volitelný - bez něj použije mock)
 * - OPENROUTER_MODEL: vlastní model pro OpenRouter (volitelný)
 * - GEMINI_API_KEY: API klíč pro Gemini
 * - GEMINI_MODEL: model pro Gemini (výchozí: gemini-2.0-flash)
 */
export async function transformArticle(opts: {
  rawTitle: string;
  rawSummary?: string | null;
  settings: TransformSettings;
}): Promise<Transformed> {
  // Výchozí poskytovatel je "openrouter" - používá free modely
  // LLM_PROVIDER=openrouter použije bezplatné OpenRouter modely s automatickým fallbackem na mock
  const provider = (process.env.LLM_PROVIDER ?? "openrouter").toLowerCase();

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
    // OpenRouter má vestavěnou logiku pro:
    // - Fallback na mock když není API klíč (OPENROUTER_API_KEY)
    // - Automatický retry s fallback modelem při rate limitech
    // - Catch-all fallback na mock při jakýchkoliv chybách
    // Viz lib/openrouter.ts pro detaily
    try {
      return await openRouterTransformAdapter(opts);
    } catch (err) {
      // OpenRouter adapter by měl sám zpracovat většinu chyb,
      // ale pro jistotu máme explicitní fallback na mock
      console.warn(`[LLM] OpenRouter failed: ${err}, falling back to mock`);
      return buildMockArticle(opts);
    }
  }

  // "mock" or unknown provider - use built-in mock
  console.warn(`[LLM] Unknown provider "${provider}", using mock mode`);
  return buildMockArticle(opts);
}
