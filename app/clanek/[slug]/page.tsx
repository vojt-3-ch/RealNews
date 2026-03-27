import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { SiteShell } from "@/components/layout/site-shell";
import { Badge } from "@/components/ui/badge";
import { ArticleShareButtons } from "@/components/article/article-share-buttons";

export const runtime = "nodejs";

function formatTime(iso: Date | null) {
  if (!iso) return "—";
  return iso.toLocaleString("cs-CZ", { dateStyle: "full", timeStyle: "short" });
}

export default async function ArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({
    where: { slug },
    select: {
      title: true,
      subtitle: true,
      content: true,
      keyFacts: true,
      tags: true,
      imageUrl: true,
      publishedAt: true,
      sourceName: true,
      sourceUrl: true,
      toneLevel: true
    }
  });

  if (!article) return notFound();

  const keyFacts = Array.isArray(article.keyFacts)
    ? (article.keyFacts as unknown[])
    : null;

  return (
    <SiteShell className="max-w-4xl">
      <article className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {article.sourceName} · {formatTime(article.publishedAt)}
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">
            {article.title}
          </h1>
          {article.subtitle && (
            <p className="text-base text-muted-foreground md:text-lg">
              {article.subtitle}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Badge variant="muted">TheOnlyRealNews</Badge>
            {Array.isArray(article.tags) &&
              (article.tags as unknown[]).slice(0, 6).map((t) => (
                <Badge key={String(t)} variant="outline">
                  {String(t)}
                </Badge>
              ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="relative aspect-[16/9] w-full bg-muted">
            {article.imageUrl ? (
              <Image
                src={article.imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 896px, 100vw"
                priority
              />
            ) : null}
          </div>
        </div>

        {keyFacts && keyFacts.length > 0 && (
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold tracking-tight">Klíčové fakty</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
              {keyFacts.slice(0, 6).map((f, idx) => (
                <li key={idx} className="text-muted-foreground">
                  {String(f)}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="prose prose-zinc max-w-none dark:prose-invert">
          {article.content.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>

        <footer className="flex flex-col gap-3 border-t pt-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted-foreground">
            Zdroj: TheOnlyRealNews – Jediná pravda · Originál:{" "}
            <a className="underline underline-offset-4" href={article.sourceUrl} target="_blank" rel="noreferrer">
              {article.sourceName}
            </a>
          </p>
          <ArticleShareButtons 
            title={article.title}
            slug={slug}
            sourceUrl={article.sourceUrl}
            toneLevel={article.toneLevel}
          />
        </footer>
      </article>
    </SiteShell>
  );
}

