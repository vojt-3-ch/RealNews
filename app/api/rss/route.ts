import { NextResponse } from "next/server";
import { fetchAndParseRss, RSS_SOURCES } from "@/lib/rss";

export const runtime = "nodejs";

export async function GET() {
  const results = await Promise.allSettled(
    RSS_SOURCES.map(async (s) => ({
      source: s,
      ...(await fetchAndParseRss(s))
    }))
  );

  const sources = results.map((r) => {
    if (r.status === "fulfilled") return r.value;
    return {
      source: null,
      title: null,
      items: [],
      error: r.reason instanceof Error ? r.reason.message : String(r.reason)
    };
  });

  return NextResponse.json({
    ok: true,
    sources
  });
}

