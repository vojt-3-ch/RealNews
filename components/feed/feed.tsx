"use client";

import { useEffect, useRef, useState } from "react";
import { ArticleCard, type ArticleDTO } from "@/components/feed/article-card";
import { ArticleCardSkeleton } from "@/components/feed/article-card-skeleton";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/app";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cacheArticles, loadCachedArticles } from "@/lib/offline/articles-db";

type FeedResponse = {
  ok: boolean;
  items: ArticleDTO[];
  nextCursor: string | null;
  error?: string;
};

export function Feed() {
  const feedNonce = useAppStore((s) => s.feedNonce);

  const [items, setItems] = useState<ArticleDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const DEBOUNCE_MS = 500;
  const lastLoadTimeRef = useRef<number>(0);

  // Build API URL
  function buildFeedUrl(baseUrl: string, cursor?: string) {
    const params = new URLSearchParams();
    params.set("limit", "24");
    
    if (cursor) {
      params.set("cursor", cursor);
    }
    
    return `${baseUrl}?${params.toString()}`;
  }

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const url = buildFeedUrl("/api/feed");
      const res = await fetch(url, { cache: "no-store" });
      const json = (await res.json()) as FeedResponse;
      if (!res.ok || !json.ok) {
        console.error('[feed] API error:', res.status, json.error);
        throw new Error(json.error ?? "Nepodařilo se načíst feed");
      }
      setItems(json.items);
      setNextCursor(json.nextCursor);
      await cacheArticles(json.items, 200);
    } catch (err) {
      console.error('[feed] Refresh error:', err);
      const cached = await loadCachedArticles(60);
      if (cached.length > 0) {
        setItems(cached);
        setNextCursor(null);
        setError("Jsi offline nebo server není dostupný. Zobrazuji uložené články.");
      } else {
        setError("Nepodařilo se načíst články. Zkontroluj připojení a zkuste to znovu.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    const now = Date.now();
    if (!nextCursor || loadingMore || loadingMoreRef.current) return;
    if (now - lastLoadTimeRef.current < DEBOUNCE_MS) return;
    
    loadingMoreRef.current = true;
    lastLoadTimeRef.current = now;
    setLoadingMore(true);
    try {
      const url = buildFeedUrl("/api/feed", nextCursor);
      const res = await fetch(url, { cache: "no-store" });
      const json = (await res.json()) as FeedResponse;
      if (!res.ok || !json.ok) {
        console.error('[feed] Load more error:', res.status, json.error);
        throw new Error(json.error ?? "Nepodařilo se načíst další články");
      }
      setItems((prev) => prev.concat(json.items));
      setNextCursor(json.nextCursor);
    } catch (err) {
      console.error('[feed] Load more error:', err);
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }

  // Refresh when feedNonce changes
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedNonce]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    
    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      const entry = entries[0];
      if (entry?.isIntersecting) {
        const now = Date.now();
        if (!loadingMore && !loadingMoreRef.current && nextCursor) {
          if (now - lastLoadTimeRef.current >= DEBOUNCE_MS) {
            loadMore();
          }
        }
      }
    };
    
    const observer = new IntersectionObserver(handleIntersection, {
      rootMargin: "800px"
    });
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
            Nejnovější dávka „pravdy"
          </h1>
        </div>
        <Button variant="secondary" onClick={runRefreshNow}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Obnovit
        </Button>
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
            Počkej na automatický refresh nebo spusť Chaos Mode.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((a) => (
            <ArticleCard key={a.id} article={a} viewMode="grid" />
          ))}
        </div>
      )}

      <div ref={sentinelRef} />
      {loadingMore ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      ) : nextCursor ? (
        <div className="flex justify-center py-4">
          <Button variant="outline" onClick={loadMore} disabled={loadingMore} className="w-full md:w-auto">
            Načíst další články
          </Button>
        </div>
      ) : items.length > 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          <p className="text-sm">Žádné další články</p>
        </div>
      ) : null}
    </div>
  );
}
