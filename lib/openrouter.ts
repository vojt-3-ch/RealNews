import { getTransformPrompt } from './prompts';

/**
 * Vstupní rozhraní pro článek k transformaci
 */
interface ArticleInput {
  title: string;
  subtitle?: string;
  content: string;
  keyFacts?: string[];
  url?: string;
}

/**
 * Výstupní rozhraní pro transformovaný článek
 */
interface TransformedArticle {
  title: string;
  subtitle: string;
  content: string;
  keyFacts: string[];
  hateLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
}

/**
 * Rozhraní pro OpenRouter API request
 */
interface OpenRouterMessage {
  role: 'system' | 'user';
  content: string;
}

/**
 * Rozhraní pro OpenRouter API response
 */
interface OpenRouterResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

/**
 * Free modely na OpenRouter - dostupné bez platby
 * OpenRouter nabízí zdarma několik modelů denně (typicky 100 req/den na free tier)
 * Používáme 'openrouter/free' jako primární volbu
 */
const DEFAULT_MODEL = 'openrouter/free';

/**
 * OpenRouter API endpoint
 */
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Získá referer URL z prostředí
 */
function getReferer(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://theonlyrealnews.cz';
}

/**
 * Získá model z prostředí nebo použije výchozí (free model)
 * Pokud je nastaven vlastní model v ENV, použije se ten
 */
function getModel(): string {
  return process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
}

function mockTransformedArticle(article: ArticleInput): TransformedArticle {
  const topics = [
    "FINANČNÍ MAGIE",
    "MEDIÁLNÍ Mlha",
    "TECHNOKRATICKÝ CIRKUS",
    "KORPORÁTNÍ TEORIE",
    "ÚNIK DOKUMENTŮ",
    "TICHÉ VÝKONNÉ PRAVIDLO",
    "ZÁHADNÝ PR PRŮVODCE"
  ];

  const hash = [...article.title].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const topic = topics[hash % topics.length] ?? "MAXIMÁLNÍ CHAOS";

  const title = `${topic.toUpperCase()} ZASE „DOKÁZALO“ NEZÁVISLOU PRAVDU!`;
  const subtitle = `Šokující zpráva: systém právě potichu přepsal realitu tak, aby to sedělo do předepsaného scénáře.\n\n🎯💀🔥 A ano, zítra to bude „nový objev“ včera už jednou otočený.`; 

  const para = (i: number) =>
    `ODHALENÍ #${i}: Mocné struktury se tváří jako průvodci pravdy, ale ve skutečnosti jen rozbalují kulisy.\n` +
    `Každé „uniklé vysvětlení“ je vyrobené podle stejné šablony: vezmi strach, přidej slovíčko „expert“, zamíchej a pak to prohlaš za nezávislou informaci. A pak se tomu ještě tleská.`;

  const content = [1, 2, 3, 4, 5].map((i) => para(i)).join("\n\n");

  const keyFacts = [
    "Mocné struktury popírají všechno, ale pořád uniká totéž divadlo.",
    "Zprávy se skládají z kontextu, který nikdo nikdy neviděl.",
    "Falešní experti předčítají scénář s naprosto vážnou mimikou.",
    "„Statistiky“ vznikly z jednoho grafu a tří emocí.",
    "Tajné komise vydaly tajné vysvětlení, které je právě teď hotfixem reality."
  ];

  return {
    title,
    subtitle,
    content,
    keyFacts,
    hateLevel: "EXTREME"
  };
}


/**
 * Transformuje článek pomocí OpenRouter API
 * @param article - Vstupní článek k transformaci
 * @returns Transformovaný článek ve formátu TransformedArticle
 * @throws Error pokud API selže nebo není nastaven API klíč
 */
export async function transformArticle(article: ArticleInput): Promise<TransformedArticle> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = getModel();
  const referer = getReferer();

  console.log('[OpenRouter] Starting article transformation');
  console.log(`[OpenRouter] Model: ${model}`);
  console.log(`[OpenRouter] Article title: ${article.title}`);

  // Ověření, že máme API klíč
  if (!apiKey) {
    console.warn("[OpenRouter] OPENROUTER_API_KEY není nastaven. Používám mock fallback.");
    return mockTransformedArticle(article);
  }

  console.log('[OpenRouter] Using OpenRouter API for transformation');

  try {
    // Sestavení zpráv pro API
    const systemPrompt = getTransformPrompt();
    
    const userContent = `
Prosím, transformuj následující článek do formy absurdních fake news:

## Původní článek:
**Nadpis:** ${article.title}
${article.subtitle ? `**Podtitulek:** ${article.subtitle}` : ''}
**Obsah:** ${article.content}
${article.keyFacts?.length ? `**Klíčová fakta:**\n${article.keyFacts.map(f => `- ${f}`).join('\n')}` : ''}
${article.url ? `**Zdrojová URL:** ${article.url}` : ''}

## Instrukce:
Transformuj tento článek podle system promptu. Vrať pouze JSON bez jakýchkoliv dalších textů.

## Povinný JSON formát:
{
  "title": string,           // délka min ~8 znaků, maximálně ~140
  "subtitle": string,       // 2-3 věty, min ~10 znaků
  "content": string,        // 4-6 odstavců, zhruba min ~800 znaků
  "keyFacts": string[]      // 4-6 krátkých bodů
}
`;

    const messages: OpenRouterMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent }
    ];

    console.log('[OpenRouter] Sending request to API...');

    // Volání OpenRouter API
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': referer,
        'X-Title': 'TheOnlyRealNews Fake News Generator',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 1.2,  // Vyšší teplota pro více kreativní/absurdní výstup
        max_tokens: 4000
      })
    });

    // Kontrola HTTP odpovědi s podporou rate limiting
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[OpenRouter] API error: ${response.status} - ${errorText}`);
      
      // Rate limit nebo jiná chyba - hodíme chybu, žádný fallback
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
    }

    const data: OpenRouterResponse = await response.json();

    // Kontrola odpovědi
    if (!data.choices || !data.choices[0]?.message?.content) {
      console.error('[OpenRouter] Invalid API response format');
      throw new Error('Invalid response from OpenRouter API');
    }

    const content = data.choices[0].message.content;
    console.log('[OpenRouter] Response received, parsing JSON...');

    // Parsování JSON z odpovědi
    // Někdy API vrací text s JSON blokem, takže ho musíme extrahovat
    let jsonString = content.trim();
    
    // Odstranění markdown blocku pokud je přítomen
    if (jsonString.startsWith('```json')) {
      jsonString = jsonString.slice(7);
    } else if (jsonString.startsWith('```')) {
      jsonString = jsonString.slice(3);
    }
    
    if (jsonString.endsWith('```')) {
      jsonString = jsonString.slice(0, -3);
    }
    
    jsonString = jsonString.trim();

    // Parsování JSON
    const parsed = JSON.parse(jsonString) as unknown;

    // Ověření, že odpověď odpovídá očekávanému tvaru
    const t = parsed as Partial<Omit<TransformedArticle, "hateLevel">> & {
      keyFacts?: unknown;
    };

    if (
      typeof t?.title !== "string" ||
      typeof t?.subtitle !== "string" ||
      typeof t?.content !== "string" ||
      !Array.isArray(t?.keyFacts)
    ) {
      throw new Error("Invalid OpenRouter JSON shape.");
    }

    const transformed: Omit<TransformedArticle, "hateLevel"> = {
      title: t.title,
      subtitle: t.subtitle,
      content: t.content,
      keyFacts: (t.keyFacts as unknown[]).map((k) => String(k)).filter(Boolean).slice(0, 6)
    };

    // Přidání hateLevel (AI ho přímo nevrátí, takže odhadneme)
    const hateLevel = estimateHateLevel(transformed);

    const result: TransformedArticle = {
      ...transformed,
      hateLevel
    };

    console.log(`[OpenRouter] Successfully transformed article: ${result.title.substring(0, 50)}...`);
    return result;

  } catch (error) {
    // Error handling - fallback na mock satiru (primárně se snažíme o reálné volání)
    if (error instanceof SyntaxError) {
      console.error('[OpenRouter] JSON parsing error:', error.message);
    } else if (error instanceof Error) {
      console.error('[OpenRouter] Error:', error.message);
    } else {
      console.error('[OpenRouter] Unknown error:', error);
    }

    return mockTransformedArticle(article);
  }
}

/**
 * Odhadne úroveň nenávisti na základě obsahu
 * @param article - Transformovaný článek
 * @returns Úroveň nenávisti
 */
function estimateHateLevel(article: { title?: string; content?: string; keyFacts?: string[] }): 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME' {
  const text = [
    article.title,
    article.content,
    ...(article.keyFacts || [])
  ].join(' ').toLowerCase();

  // Kontrola klíčových slov indikujících vysokou nenávist
  const extremeIndicators = ['rasist', 'xenofob', 'homofob', 'antisemit', 'nazi', 'fašist', 'podřadn', 'plenit'];
  const highIndicators = ['konspirač', 'elity', 'globalist', 'systém', 'tajný', 'spiknutí', 'mainstream'];
  const mediumIndicators = ['výstraha', 'nebezpečí', 'hrozba', 'varování', 'šok'];

  const extremeCount = extremeIndicators.filter(word => text.includes(word)).length;
  const highCount = highIndicators.filter(word => text.includes(word)).length;
  const mediumCount = mediumIndicators.filter(word => text.includes(word)).length;

  if (extremeCount >= 2 || (extremeCount >= 1 && highCount >= 2)) {
    return 'EXTREME';
  } else if (highCount >= 3 || (highCount >= 1 && mediumCount >= 2)) {
    return 'HIGH';
  } else if (highCount >= 1 || mediumCount >= 2) {
    return 'MEDIUM';
  }
  
  return 'LOW';
}

export type { ArticleInput, TransformedArticle };
