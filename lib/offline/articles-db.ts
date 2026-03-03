"use client";

import Dexie, { type Table } from "dexie";
import type { ArticleDTO } from "@/components/feed/article-card";

type CachedArticle = ArticleDTO & {
  cachedAt: number;
};

class TheOnlyRealNewsDB extends Dexie {
  articles!: Table<CachedArticle, string>;

  constructor() {
    super("theonlyrealnews");
    this.version(1).stores({
      articles: "id, cachedAt"
    });
  }
}

export const offlineDb = new TheOnlyRealNewsDB();

export async function cacheArticles(items: ArticleDTO[], max = 200) {
  const now = Date.now();
  await offlineDb.articles.bulkPut(items.map((a) => ({ ...a, cachedAt: now })));

  const count = await offlineDb.articles.count();
  if (count <= max) return;

  const extra = count - max;
  const oldest = await offlineDb.articles.orderBy("cachedAt").limit(extra).toArray();
  await offlineDb.articles.bulkDelete(oldest.map((o) => o.id));
}

export async function loadCachedArticles(limit = 60) {
  const arr = await offlineDb.articles.orderBy("cachedAt").reverse().limit(limit).toArray();
  return arr.map((a) => {
    const { cachedAt, ...rest } = a;
    void cachedAt;
    return rest;
  });
}

