import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchAndParseRss, RSS_SOURCES } from "@/lib/rss";
import { slugify } from "@/lib/slug";
import { canSendPush, sendPushToMany } from "@/lib/push";

export const runtime = "nodejs";

function getSecret(req: Request) {
  const headerSecret = req.headers.get("x-cron-secret");
  if (headerSecret) return headerSecret;
  const url = new URL(req.url);
  return url.searchParams.get("secret");
}

function safeTeaser(raw?: string | null) {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length > 180 ? `${text.slice(0, 177)}…` : text;
}

export async function POST(req: Request) {
  const secret = getSecret(req);
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const settled = await Promise.allSettled(RSS_SOURCES.map((s) => fetchAndParseRss(s)));

  let seen = 0;
  let insertedSourceItems = 0;
  let insertedArticles = 0;
  const errors: Array<{ sourceId: string; error: string }> = [];
  let newestArticleSlug: string | null = null;
  let newestArticleTitle: string | null = null;

  for (let i = 0; i < RSS_SOURCES.length; i++) {
    const source = RSS_SOURCES[i]!;
    const res = settled[i]!;
    if (res.status === "rejected") {
      errors.push({
        sourceId: source.id,
        error: res.reason instanceof Error ? res.reason.message : String(res.reason)
      });
      continue;
    }

    for (const item of res.value.items) {
      seen++;
      const sourceItem = await prisma.sourceItem.upsert({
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
        },
        select: { id: true, createdAt: true }
      });

      // Heuristic: createdAt "now-ish" means it was newly inserted.
      // Prisma doesn't expose "wasCreated" in upsert; we'll accept slight overcount.
      // We'll do a cheap existence check for Article by sourceUrl.
      const existingArticle = await prisma.article.findFirst({
        where: { sourceUrl: item.link },
        select: { id: true }
      });

      if (!existingArticle) {
        const slug = `${slugify(item.title)}-${item.guidOrLinkHash.slice(0, 8)}`;
        const created = await prisma.article.create({
          data: {
            slug,
            title: item.title,
            subtitle: safeTeaser(item.description),
            content:
              "Tento článek čeká na satirickou transformaci. Spusťte později refresh nebo CHAOS MODE.",
            tags: [],
            imageUrl: item.enclosureUrl ?? null,
            publishedAt: item.pubDate ?? null,
            sourceName: item.sourceName,
            sourceUrl: item.link,
            toneLevel: 8
          },
          select: { id: true, slug: true, title: true }
        });
        insertedArticles++;
        newestArticleSlug = created.slug;
        newestArticleTitle = created.title;
      }

      // Best-effort count: if item was unique, upsert created.
      // We approximate by comparing age; if within last 2s, count as inserted.
      if (Date.now() - sourceItem.createdAt.getTime() < 2000) {
        insertedSourceItems++;
      }
    }
  }

  let push = null as null | { attempted: number; sent: number };
  if (insertedArticles > 0 && canSendPush() && newestArticleSlug && newestArticleTitle) {
    const subs = await prisma.pushSubscription.findMany({
      select: { endpoint: true, p256dh: true, auth: true }
    });
    push = await sendPushToMany(subs, {
      title: "TheOnlyRealNews",
      body: `Nová dávka pravdy: ${newestArticleTitle}`,
      url: `/clanek/${newestArticleSlug}`
    });
  }

  return NextResponse.json({
    ok: true,
    seen,
    insertedSourceItems,
    insertedArticles,
    errors,
    push
  });
}

export async function GET(req: Request) {
  // Allow quick manual trigger in browser
  return POST(req);
}

