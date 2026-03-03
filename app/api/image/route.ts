import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { generateImage } from "@/lib/providers/image";

export const runtime = "nodejs";

const BodySchema = z.object({
  articleId: z.string(),
  prompt: z.string().min(10),
  aspectRatio: z.enum(["16:9", "4:3", "1:1"]).optional()
});

export async function POST(req: Request) {
  const body = BodySchema.parse(await req.json());

  const url = await generateImage({
    prompt: body.prompt,
    aspectRatio: body.aspectRatio
  });

  if (!url) {
    return NextResponse.json({ ok: true, imageUrl: null, updated: false });
  }

  const updated = await prisma.article.update({
    where: { id: body.articleId },
    data: { imageUrl: url }
  });

  return NextResponse.json({ ok: true, imageUrl: url, updated: true, article: updated });
}

