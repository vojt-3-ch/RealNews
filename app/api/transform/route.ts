import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { transformArticle } from "@/lib/providers/llm";

export const runtime = "nodejs";

const BodySchema = z.object({
  articleId: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  rawTitle: z.string().min(3).optional(),
  rawSummary: z.string().nullable().optional(),
  settings: z
    .object({
      toneLevel: z.number().int().min(1).max(10).default(10),
      biasPreset: z.string().optional()
    })
    .default({ toneLevel: 10 })
});

export async function POST(req: Request) {
  try {
    const body = BodySchema.parse(await req.json());

    let article = null as null | {
      id: string;
      title: string;
      subtitle: string | null;
      content: string;
      sourceName: string;
      sourceUrl: string;
      publishedAt: Date | null;
      imageUrl: string | null;
      slug: string;
      toneLevel: number;
    };

    if (body.articleId) {
      article = await prisma.article.findUnique({
        where: { id: body.articleId },
        select: {
          id: true,
          title: true,
          subtitle: true,
          content: true,
          sourceName: true,
          sourceUrl: true,
          publishedAt: true,
          imageUrl: true,
          slug: true,
          toneLevel: true
        }
      });
    } else if (body.sourceUrl) {
      article = await prisma.article.findFirst({
        where: { sourceUrl: body.sourceUrl },
        select: {
          id: true,
          title: true,
          subtitle: true,
          content: true,
          sourceName: true,
          sourceUrl: true,
          publishedAt: true,
          imageUrl: true,
          slug: true,
          toneLevel: true
        }
      });
    }

    const rawTitle = body.rawTitle ?? article?.title;
    if (!rawTitle) {
      return NextResponse.json(
        { ok: false, error: "Chybí rawTitle nebo článek nebyl nalezen." },
        { status: 400 }
      );
    }

    const transformed = await transformArticle({
      rawTitle,
      rawSummary: body.rawSummary ?? article?.subtitle ?? null,
      settings: body.settings
    });

    if (!article) {
      return NextResponse.json({ ok: true, transformed, updated: false });
    }

    const updated = await prisma.article.update({
      where: { id: article.id },
      data: {
        title: transformed.title,
        subtitle: transformed.subtitle,
        content: transformed.content,
        keyFacts: transformed.keyFacts,
        tags: transformed.tags,
        toneLevel: transformed.toneLevel
      }
    });

    return NextResponse.json({ ok: true, transformed, updated: true, article: updated });
  } catch (error) {
    console.error('[transform] Error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: "Neplatný požadavek" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { ok: false, error: "Nepodařilo se transformovat článek" },
      { status: 500 }
    );
  }
}

