"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArticleCard, type ArticleDTO } from "@/components/feed/article-card";
import { ArticleCardSkeleton } from "@/components/feed/article-card-skeleton";
import { Button } from "@/components/ui/button";
import { useSettingsStore } from "@/store/settings";
import { useAppStore } from "@/store/app";
import { RefreshCw, LayoutGrid, List } from "lucide-react";
import { toast } from "sonner";
import { cacheArticles, loadCachedArticles } from "@/lib/offline/articles-db";

type FeedResponse = {
  ok: boolean;
  items: ArticleDTO[];
  nextCursor: string | null;
};

export function Feed() {
  const toneLevel = useSettingsStore((s) => s.toneLevel);
  const refreshSeconds = useSettingsStore((s) => s.refreshSeconds);
  const biasPreset = useSettingsStore((s) => s.biasPreset);
  const viewMode = useSettingsStore((s) => s.viewMode);
  const toggleViewMode = useSettingsStore((s) => s.toggleViewMode);

  const feedNonce = useAppStore((s) => s.feedNonce);

  const [items, setItems] = useState<ArticleDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const gridClass = useMemo(() => {
    if (viewMode === "list") return "space-y-4";
    return "grid gap-4 md:grid-cols-2 xl:grid-cols-3";
  }, [viewMode]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/feed?limit=24`, { cache: "no-store" });
      const json = (await res.json()) as FeedResponse;
      if (!res.ok || !json.ok) throw new Error("Feed failed");
      setItems(json.items);
      setNextCursor(json.nextCursor);
      await cacheArticles(json.items, 200);
    } catch {
      const cached = await loadCachedArticles(60);
      if (cached.length > 0) {
        setItems(cached);
        setNextCursor(null);
        setError("Jsi offline nebo DB není dostupná. Zobrazuji cache.");
      } else {
        setError("Nepodařilo se načíst feed. Zkontroluj DB a /api/cron/refresh.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/feed?limit=24&cursor=${encodeURIComponent(nextCursor)}`, {
        cache: "no-store"
      });
      const json = (await res.json()) as FeedResponse;
      if (!res.ok || !json.ok) throw new Error("Feed failed");
      setItems((prev) => prev.concat(json.items));
      setNextCursor(json.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedNonce]);

  useEffect(() => {
    const ms = refreshSeconds * 1000;
    const id = window.setInterval(() => {
      refresh();
    }, ms);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSeconds]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "800px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextCursor, loadingMore]);

  async function runRefreshNow() {
    try {
      // Local refresh: client-triggered. For background refresh use GitHub Actions later.
      const res = await fetch(`/api/cron/refresh?secret=${encodeURIComponent("local")}`);
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error();
    } catch {
      // ignore, since secret likely not set; we still allow feed refresh
    } finally {
      await refresh();
      toast.success("Feed obnoven.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            TheOnlyRealNews
          </p>
          <h1 className="font-serif text-2xl font-bold tracking-tight md:text-3xl">
            Nejnovější dávka „pravdy“
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tone {toneLevel}/10 · Bias {biasPreset} · Auto-refresh{" "}
            {Math.round(refreshSeconds / 60)} min
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={toggleViewMode} aria-label="Přepnout zobrazení">
            {viewMode === "grid" ? <List className="mr-2 h-4 w-4" /> : <LayoutGrid className="mr-2 h-4 w-4" />}
            {viewMode === "grid" ? "List" : "Grid"}
          </Button>
          <Button variant="secondary" onClick={runRefreshNow}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Obnovit
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border bg-card p-4 text-sm">
          <p className="font-semibold">Chyba</p>
          <p className="text-muted-foreground">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border bg-card p-6 text-center">
          <p className="font-semibold">Zatím žádné články.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Spusť CHAOS MODE vpravo nahoře, nebo nastav CRON refresh.
          </p>
        </div>
      ) : (
        <div className={gridClass}>
          {items.map((a) => (
            <ArticleCard key={a.id} article={a} viewMode={viewMode} />
          ))}
        </div>
      )}

      <div ref={sentinelRef} />
      {loadingMore && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

