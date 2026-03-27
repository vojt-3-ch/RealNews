import { prisma } from "@/lib/db";
import { RSS_SOURCES, fetchAndParseRss, type NormalizedRssItem } from "@/lib/rss";
import { slugify } from "@/lib/slug";
import { transformArticle } from "@/lib/providers/llm";

const DEFAULT_MAX_AGE_MS = 30 * 60 * 1000; // 30 minut
const DEFAULT_PICK_COUNT = 8; // raději méně položek, aby první load nebyl extrémně pomalý

function shuffle<T>(arr: T[]) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type EnsureFreshOptions = {
  maxAgeMs?: number;
  pickCount?: number;
};

/**
 * Zajistí, že v DB existují čerstvě transformované články.
 * - pokud jsou články starší než `maxAgeMs`, spustí RSS ingest + transformaci přes LLM
 * - obsah je v maximálním chaos stylu (toneLevel=10)
 */
export async function ensureFreshArticles({ maxAgeMs = DEFAULT_MAX_AGE_MS, pickCount = DEFAULT_PICK_COUNT }: EnsureFreshOptions = {}) {
  const now = Date.now();
  const cutoff = new Date(now - maxAgeMs);

  const newest = await prisma.article.findFirst({
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true, content: true, keyFacts: true }
  });

  const newestHasPlaceholder =
    typeof newest?.content === "string" && newest.content.includes("čeká na satirickou transformaci");

  // Pokud jsou data čerstvá a nevypadá to, že bychom měli „placeholder“ články, neděláme nic.
  if (
    newest?.updatedAt &&
    newest.updatedAt.getTime() >= cutoff.getTime() &&
    !newestHasPlaceholder &&
    newest.keyFacts != null
  ) {
    return;
  }

  // Coalesce lock v rámci jednoho procesu (pro dev je to typicky dost).
  const g = globalThis as unknown as { __ensureFreshPromise?: Promise<void> };
  if (!g.__ensureFreshPromise) {
    g.__ensureFreshPromise = (async () => {
      // Re-check uvnitř locku (může mezitím někdo spustit refresh)
      const newestInside = await prisma.article.findFirst({
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true, content: true, keyFacts: true }
      });

      const newestInsideHasPlaceholder =
        typeof newestInside?.content === "string" && newestInside.content.includes("čeká na satirickou transformaci");

      if (
        newestInside?.updatedAt &&
        newestInside.updatedAt.getTime() >= cutoff.getTime() &&
        !newestInsideHasPlaceholder &&
        newestInside.keyFacts != null
      ) {
        return;
      }

      const settled = await Promise.allSettled(RSS_SOURCES.map((s) => fetchAndParseRss(s)));

      const pool: NormalizedRssItem[] = settled.flatMap((r, i) => {
        if (r.status !== "fulfilled") {
          console.error(`[ensureFreshArticles] RSS ${RSS_SOURCES[i]?.id ?? i} failed:`, r.reason);
          return [];
        }
        return r.value.items;
      });

      if (pool.length === 0) {
        console.warn("[ensureFreshArticles] Žádné RSS položky nebyly k dispozici.");
        return;
      }

      const picked = shuffle(pool).slice(0, pickCount);

      for (const item of picked) {
        try {
          // 1) SourceItem
          await prisma.sourceItem.upsert({
            where: { guidOrLinkHash: item.guidOrLinkHash },
            update: {
              rawTitle: item.title,
              rawDescription: item.description ?? null,
              rawLink: item.link,
              pubDate: item.pubDate ?? null,
              enclosureUrl: item.enclosureUrl ?? null
            },
            create: {
              source: item.sourceId,
              guidOrLinkHash: item.guidOrLinkHash,
              rawTitle: item.title,
              rawDescription: item.description ?? null,
              rawLink: item.link,
              pubDate: item.pubDate ?? null,
              enclosureUrl: item.enclosureUrl ?? null
            }
          });

          // 2) Ensure Article exists
          const existingArticle = await prisma.article.findFirst({
            where: { sourceUrl: item.link },
            select: { id: true }
          });

          // 3) Transform (max chaos)
          const transformed = await transformArticle({
            rawTitle: item.title,
            rawSummary: item.description ?? null,
            settings: { toneLevel: 10 }
          });

          const slug = `${slugify(item.title)}-${item.guidOrLinkHash.slice(0, 8)}`;

          if (!existingArticle) {
            await prisma.article.create({
              data: {
                slug,
                title: transformed.title,
                subtitle: transformed.subtitle,
                content: transformed.content,
                keyFacts: transformed.keyFacts,
                tags: transformed.tags,
                imageUrl: item.enclosureUrl ?? null,
                publishedAt: item.pubDate ?? null,
                sourceName: item.sourceName,
                sourceUrl: item.link,
                toneLevel: transformed.toneLevel
              }
            });
          } else {
            await prisma.article.update({
              where: { id: existingArticle.id },
              data: {
                title: transformed.title,
                subtitle: transformed.subtitle,
                content: transformed.content,
                keyFacts: transformed.keyFacts,
                tags: transformed.tags,
                toneLevel: transformed.toneLevel
              }
            });
          }
        } catch (itemError) {
          console.error("[ensureFreshArticles] Transform item failed:", itemError);
        }
      }
    })().finally(() => {
      g.__ensureFreshPromise = undefined;
    });
  }

  await g.__ensureFreshPromise;
}

