"use client";

import { ArticleCardSkeleton } from "@/components/feed/article-card-skeleton";

export function FeedPlaceholder() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Beta verze
          </p>
          <h1 className="font-serif text-2xl font-bold tracking-tight md:text-3xl">
            Nejnovější dávka „pravdy“
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Zatím jen skelet – připojení na skutečné zdroje a AI přijde v
            dalším kroku.
          </p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <ArticleCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

