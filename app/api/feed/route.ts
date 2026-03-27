import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 24), 1), 60);
    const cursor = url.searchParams.get("cursor");
    const category = url.searchParams.get("category");
    const search = url.searchParams.get("q");
    const since = url.searchParams.get("since");

    // Build where clause for filtering
    const where: Record<string, unknown> = {};

    // Filter for articles created after a certain time (for showing only new articles)
    if (since) {
      const sinceDate = new Date(since);
      if (!Number.isNaN(sinceDate.getTime())) {
        where.createdAt = { gte: sinceDate };
      }
    }

    // Poznámka: Na SQLite nemáme nativní pole stringů pro `tags` (ukládáme jako JSON),
    // proto zatím neděláme server-side filtr podle kategorie.
    // Parametr `category` je zachován kvůli kompatibilitě.

    // Search filter - search in title and content
    if (search && search.trim()) {
      where.OR = [
        { title: { contains: search.trim(), mode: "insensitive" } },
        { content: { contains: search.trim(), mode: "insensitive" } },
        { subtitle: { contains: search.trim(), mode: "insensitive" } }
      ];
    }

    const articles = await prisma.article.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor
        ? {
            cursor: { id: cursor },
            skip: 1
          }
        : {})
    });

    const nextCursor = articles.length > limit ? articles[limit]!.id : null;
    const items = articles.slice(0, limit);

    return NextResponse.json({
      ok: true,
      items,
      nextCursor
    });
  } catch (error) {
    console.error('[feed] Error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: "Neplatný požadavek" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { ok: false, error: "Nepodařilo se načíst články" },
      { status: 500 }
    );
  }
}
