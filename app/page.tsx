import { SiteShell } from "@/components/layout/site-shell";
import { Feed } from "@/components/feed/feed";
import { prisma } from "@/lib/db";
import { ensureFreshArticles } from "@/lib/ensureFreshArticles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Na prvním načtení homepage (nebo když jsou data ve frontě starší než prah)
  // spustíme server-side RSS ingest + transformaci přes OpenRouter.
  await ensureFreshArticles();

  const limit = 24;
  const rows = await prisma.article.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      imageUrl: true,
      publishedAt: true,
      sourceName: true
    }
  });

  const nextCursor = rows.length > limit ? rows[limit]!.id : null;

  const initialItems = rows.slice(0, limit).map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    subtitle: a.subtitle,
    imageUrl: a.imageUrl,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    sourceName: a.sourceName
  }));

  return (
    <SiteShell>
      <Feed initialItems={initialItems} initialNextCursor={nextCursor} />
    </SiteShell>
  );
}

