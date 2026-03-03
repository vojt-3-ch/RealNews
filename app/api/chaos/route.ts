import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { fetchAndParseRss, RSS_SOURCES } from "@/lib/rss";
import { slugify } from "@/lib/slug";
import { transformArticle } from "@/lib/providers/llm";

export const runtime = "nodejs";

const BodySchema = z.object({
  count: z.number().int().min(1).max(25).default(12),
  settings: z
    .object({
      toneLevel: z.number().int().min(1).max(10).default(8),
      biasPreset: z.string().optional()
    })
    .default({ toneLevel: 8 })
});

function safeTeaser(raw?: string | null) {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length > 180 ? `${text.slice(0, 177)}…` : text;
}

export async function POST(req: Request) {
  try {
    const body = BodySchema.parse(await req.json());

    // 1) Pull a batch of RSS items (best-effort).
    const settled = await Promise.allSettled(RSS_SOURCES.map((s) => fetchAndParseRss(s)));
    const pool = settled
      .flatMap((r, i) => {
        if (r.status !== "fulfilled") {
          console.error(`[chaos] RSS source ${RSS_SOURCES[i]?.name ?? i} failed:`, r.reason);
          return [];
        }
        const source = RSS_SOURCES[i]!;
        return r.value.items.map((it) => ({ ...it, sourceName: source.name }));
      })
      .sort(() => Math.random() - 0.5);

    const picked = pool.slice(0, body.count);
    if (picked.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Žádné RSS položky nejsou k dispozici. Zkuste to později." },
        { status: 503 }
      );
    }

    const created: string[] = [];

    for (const item of picked) {
      try {
        // 2) Upsert SourceItem.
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

        // 3) Ensure Article exists.
        const existing = await prisma.article.findFirst({
          where: { sourceUrl: item.link },
          select: { id: true }
        });

        const article =
          existing ??
          (await prisma.article.create({
            data: {
              slug: `${slugify(item.title)}-${item.guidOrLinkHash.slice(0, 8)}`,
              title: item.title,
              subtitle: safeTeaser(item.description),
              content:
                "Tento článek čeká na satirickou transformaci. Spusťte později refresh nebo CHAOS MODE.",
              tags: [],
              imageUrl: item.enclosureUrl ?? null,
              publishedAt: item.pubDate ?? null,
              sourceName: item.sourceName,
              sourceUrl: item.link,
              toneLevel: body.settings.toneLevel
            },
            select: { id: true }
          }));

        // 4) Transform -> update Article.
        const transformed = await transformArticle({
          rawTitle: item.title,
          rawSummary: item.description ?? null,
          settings: body.settings
        });

        await prisma.article.update({
          where: { id: article.id },
          data: {
            title: transformed.title,
            subtitle: transformed.subtitle,
            content: transformed.content,
            keyFacts: transformed.keyFacts,
            tags: transformed.tags,
            toneLevel: transformed.toneLevel
          }
        });

        created.push(article.id);
      } catch (itemError) {
        console.error(`[chaos] Error processing item "${item.title}":`, itemError);
        // Continue with next item instead of failing the whole request
      }
    }

    return NextResponse.json({ ok: true, createdCount: created.length, ids: created });
  } catch (error) {
    console.error('[chaos] Error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: "Neplatný požadavek" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { ok: false, error: "Nepodařilo se spustit CHAOS MODE" },
      { status: 500 }
    );
  }
}

