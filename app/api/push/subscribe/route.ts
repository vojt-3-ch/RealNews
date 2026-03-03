import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const SubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6)
  })
});

const BodySchema = z.object({
  clientId: z.string().min(6),
  subscription: SubscriptionSchema
});

export async function POST(req: Request) {
  const body = BodySchema.parse(await req.json());

  await prisma.pushSubscription.upsert({
    where: { endpoint: body.subscription.endpoint },
    update: {
      clientId: body.clientId,
      p256dh: body.subscription.keys.p256dh,
      auth: body.subscription.keys.auth
    },
    create: {
      clientId: body.clientId,
      endpoint: body.subscription.endpoint,
      p256dh: body.subscription.keys.p256dh,
      auth: body.subscription.keys.auth
    }
  });

  return NextResponse.json({ ok: true });
}

