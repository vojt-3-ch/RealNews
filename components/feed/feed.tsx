"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArticleCard, type ArticleDTO } from "@/components/feed/article-card";
import { ArticleCardSkeleton } from "@/components/feed/article-card-skeleton";
import { Button } from "@/components/ui/button";
import { useSettingsStore } from "@/store/settings";
import { useAppStore } from "@/store/app";
import { RefreshCw, LayoutGrid, List, ChevronDown, X } from "lucide-react";
import { toast } from "sonner";
import { cacheArticles, loadCachedArticles } from "@/lib/offline/articles-db";
import { useSearchParams } from "next/navigation";

type FeedResponse = {
  ok: boolean;
  items: ArticleDTO[];
  nextCursor: string | null;
  error?: string;
};

// Category options for filtering
const CATEGORIES = [
  { value: "all", label: "Vše" },
  { value: "politika", label: "Politika" },
  { value: "sport", label: "Sport" },
  { value: "technologie", label: "Technologie" },
  { value: "kultura", label: "Kultura" },
  { value: "ekonomika", label: "Ekonomika" },
  { value: "zahranici", label: "Zahraničí" },
  { value: "veda", label: "Věda" },
  { value: "zdravi", label: "Zdraví" }
];

export function Feed() {
  const toneLevel = useSettingsStore((s) => s.toneLevel);
  const refreshSeconds = useSettingsStore((s) => s.refreshSeconds);
  const biasPreset = useSettingsStore((s) => s.biasPreset);
  const viewMode = useSettingsStore((s) => s.viewMode);
  const toggleViewMode = useSettingsStore((s) => s.toggleViewMode);

  const feedNonce = useAppStore((s) => s.feedNonce);

  const searchParams = useSearchParams();
  const [items, setItems] = useState<ArticleDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [categoryOpen, setCategoryOpen] = useState(false);
  
  // Get filter values from URL params
  const categoryParam = searchParams.get("category") || "all";
  const searchParam = searchParams.get("q") || "";

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);
  const DEBOUNCE_MS = 500;
  const lastLoadTimeRef = useRef<number>(0);

  const gridClass = useMemo(() => {
    if (viewMode === "list") return "space-y-4";
    return "grid gap-4 md:grid-cols-2 xl:grid-cols-3";
  }, [viewMode]);

  // Build API URL with filters
  function buildFeedUrl(baseUrl: string, cursor?: string) {
    const params = new URLSearchParams();
    params.set("limit", "24");
    
    if (cursor) {
      params.set("cursor", cursor);
    }
    
    if (categoryParam && categoryParam !== "all") {
      params.set("category", categoryParam);
    }
    
    if (searchParam) {
      params.set("q", searchParam);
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

  // Refresh when filters or feedNonce change
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedNonce, categoryParam, searchParam]);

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

  // Handle category change
  function handleCategoryChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set("category", value);
    } else {
      params.delete("category");
    }
    // Reset cursor when filter changes
    params.delete("cursor");
    window.history.pushState({}, "", `/?${params.toString()}`);
    setCategoryOpen(false);
  }

  // Clear search
  function clearSearch() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    params.delete("cursor");
    window.history.pushState({}, "", `/?${params.toString()}`);
  }

  // Get current category label
  const currentCategoryLabel = CATEGORIES.find(c => c.value === categoryParam)?.label || "Vše";

  // Check if any filters are active
  const hasActiveFilters = (categoryParam && categoryParam !== "all") || searchParam;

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

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
        {/* Category Dropdown */}
        <div className="relative">
          <button
            onClick={() => setCategoryOpen(!categoryOpen)}
            className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm hover:bg-accent"
          >
            <span className="text-muted-foreground">Kategorie:</span>
            <span className="font-medium">{currentCategoryLabel}</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${categoryOpen ? "rotate-180" : ""}`} />
          </button>
          
          {categoryOpen && (
            <div className="absolute top-full left-0 z-10 mt-1 min-w-[160px] rounded-md border bg-popover p-1 shadow-md">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => handleCategoryChange(cat.value)}
                  className={`w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent ${
                    categoryParam === cat.value ? "bg-accent font-medium" : ""
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Search Display */}
        {searchParam && (
          <div className="flex items-center gap-1 rounded-md border bg-muted px-2 py-1 text-sm">
            <span className="text-muted-foreground">Hledání:</span>
            <span className="font-medium">"{searchParam}"</span>
            <button
              onClick={clearSearch}
              className="ml-1 rounded hover:bg-background p-0.5"
              aria-label="Vymazat hledání"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Clear All Filters */}
        {hasActiveFilters && (
          <button
            onClick={() => {
              window.history.pushState({}, "", "/");
            }}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Vymazat filtry
          </button>
        )}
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
            {hasActiveFilters 
              ? "Zkus změnit filtry nebo hledaný výraz."
              : "Spusť CHAOS MODE vpravo nahoře, nebo nastav CRON refresh."}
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
