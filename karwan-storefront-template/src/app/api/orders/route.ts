// Orders API — create at checkout, list by email (account), get by code (track).
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { evaluateOffer, isBlockedDecision } from "@/lib/catalog/guardrail";

interface IncomingItem {
  store: string;
  externalId: string;
  title: string;
  titleFa?: string | null;
  image?: string;
  qty: number;
  priceUsd: number | null;
  landedUsd?: number | null;
}

function orderCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `KRW-${s}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      phone?: string;
      receiver?: string;
      address?: string;
      city?: string;
      postalCode?: string;
      notes?: string;
      items?: IncomingItem[];
      landedUsd?: number;
      totalIrr?: number;
      fxAtOrder?: number;
    };

    const items = body.items ?? [];
    if (!body.email || !body.receiver || !body.address || !body.city || items.length === 0) {
      return NextResponse.json(
        { error: "email, receiver, address, city and at least one item are required" },
        { status: 400 }
      );
    }

    // Checkpoint 5 — Server-side checkout policy gate before order creation
    for (const it of items) {
      const checkTitle = it.titleFa ? `${it.title} ${it.titleFa}` : it.title;
      const decision = evaluateOffer({
        title: checkTitle,
        priceUsd: it.priceUsd,
      });
      if (isBlockedDecision(decision)) {
        return NextResponse.json(
          {
            error:
              decision.messageFa ??
              "این کالا به دلیل محدودیت‌های قانونی یا مقررات گمرکی و حمل هوایی، در کاروان قابل سفارش نیست.",
            code: decision.code,
            item: it.title,
          },
          { status: 422 }
        );
      }
    }

    const subtotalUsd = Math.round(
      items.reduce((s, it) => s + (it.priceUsd ?? 0) * it.qty, 0) * 100
    ) / 100;
    const landedUsd =
      body.landedUsd ??
      Math.round(
        items.reduce((s, it) => s + (it.landedUsd ?? it.priceUsd ?? 0) * it.qty, 0) * 100
      ) / 100;
    const fxAtOrder = body.fxAtOrder ?? 0;
    const totalIrr = body.totalIrr ?? Math.round(landedUsd * fxAtOrder);

    const order = await db.order.create({
      data: {
        code: orderCode(),
        email: body.email.toLowerCase().trim(),
        phone: body.phone ?? null,
        receiver: body.receiver,
        address: body.address,
        city: body.city,
        postalCode: body.postalCode ?? null,
        notes: body.notes ?? null,
        itemsJson: JSON.stringify(items),
        subtotalUsd,
        landedUsd,
        totalIrr,
        fxAtOrder,
        status: "PENDING_PAYMENT",
      },
    });

    return NextResponse.json({
      ok: true,
      code: order.code,
      subtotalUsd,
      landedUsd,
      totalIrr,
      fxAtOrder,
      status: order.status,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "order creation failed" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email");
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }
  const orders = await db.order.findMany({
    where: { email: email.toLowerCase().trim() },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({
    orders: orders.map((o) => ({
      code: o.code,
      status: o.status,
      items: JSON.parse(o.itemsJson) as IncomingItem[],
      subtotalUsd: o.subtotalUsd,
      landedUsd: o.landedUsd,
      totalIrr: o.totalIrr,
      fxAtOrder: o.fxAtOrder,
      createdAt: o.createdAt,
      receiver: o.receiver,
      city: o.city,
    })),
  });
}
