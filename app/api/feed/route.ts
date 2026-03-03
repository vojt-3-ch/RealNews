import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 24), 1), 60);
  const cursor = url.searchParams.get("cursor");

  const articles = await prisma.article.findMany({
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
}

