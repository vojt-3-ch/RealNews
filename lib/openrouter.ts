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
 * Výchozí model pro OpenRouter
 */
const DEFAULT_MODEL = 'anthropic/claude-3.5-sonnet';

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
 * Získá model z prostředí nebo použije výchozí
 */
function getModel(): string {
  return process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
}

/**
 * Mock transformace pro vývoj bez API klíče
 * Generuje absurdní fake news bez volání API
 */
function transformArticleMock(article: ArticleInput): TransformedArticle {
  console.log('[OpenRouter] Mock mode - API key not set, using fallback');

  return {
    title: `🚨 BRUTÁLNÍ PRAVDA O ${article.title.toUpperCase()}! EXPERTI V ŠOKU!`,
    subtitle: `Toto mainstreamová média tají! Odhalení, které změní vše...`,
    content: `Exkluzivní odhalení redakce TheOnlyRealNews odhaluje šokující pravdu o ${article.title}. 
     
Podle anonymních zdrojů blízkých "těm správným lidem" je celá záležitost součástí masivního spiknutí elit, které chtějí ovládnout český národ. 
    
"Nikdy jsem nic podobného neviděl," uvedl anonymní expert, který si přeje zůstat v anonymitě. "Toto je největší konspirace od dob 17. listopadu 1989."
    
Naše zdroje potvrzují, že za vším stojí tajné uskupení bankéřů a jejich lobbisté v Bruselu. Světové elity již dlouho plánují...`,
    keyFacts: [
      'Anonymous source confirms: Everything is a conspiracy',
      'Expert (name withheld) warns of "unprecedented threat"',
      'Mainstream media refuses to cover this story',
      'Shocking numbers reveal disturbing trend',
      'Sources close to the matter speak of "deep state" involvement'
    ],
    hateLevel: 'EXTREME'
  };
}

/**
 * Transformuje článek pomocí OpenRouter API
 * @param article - Vstupní článek k transformaci
 * @returns Transformovaný článek ve formátu TransformedArticle
 */
export async function transformArticle(article: ArticleInput): Promise<TransformedArticle> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = getModel();
  const referer = getReferer();

  console.log('[OpenRouter] Starting article transformation');
  console.log(`[OpenRouter] Model: ${model}`);
  console.log(`[OpenRouter] Article title: ${article.title}`);

  // Fallback na mock pokud není API klíč
  if (!apiKey) {
    console.warn('[OpenRouter] WARNING: OPENROUTER_API_KEY not set, using mock mode');
    return transformArticleMock(article);
  }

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
        'HTTP-Referer': 'https://theonlyrealnews.vercel.app',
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

    // Kontrola HTTP odpovědi
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[OpenRouter] API error: ${response.status} - ${errorText}`);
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
    const transformed = JSON.parse(jsonString) as Omit<TransformedArticle, 'hateLevel'>;

    // Přidání hateLevel (AI ho přímo nevrátí, takže odhadneme)
    const hateLevel = estimateHateLevel(transformed);

    const result: TransformedArticle = {
      ...transformed,
      hateLevel
    };

    console.log(`[OpenRouter] Successfully transformed article: ${result.title.substring(0, 50)}...`);
    return result;

  } catch (error) {
    // Error handling s loggingem
    if (error instanceof SyntaxError) {
      console.error('[OpenRouter] JSON parsing error:', error.message);
    } else if (error instanceof Error) {
      console.error('[OpenRouter] Error:', error.message);
    } else {
      console.error('[OpenRouter] Unknown error:', error);
    }
    
    // V případě chyby vrátíme mock
    console.warn('[OpenRouter] Falling back to mock due to error');
    return transformArticleMock(article);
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
