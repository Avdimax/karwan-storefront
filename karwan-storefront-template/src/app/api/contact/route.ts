// Contact inbox + newsletter endpoint.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/** POST /api/contact — save a contact message (or newsletter opt-in). */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
      newsletter?: boolean;
    };

    if (body.newsletter) {
      if (!body.email) {
        return NextResponse.json({ error: "email required" }, { status: 400 });
      }
      await db.newsletterSubscriber.upsert({
        where: { email: body.email.toLowerCase().trim() },
        create: { email: body.email.toLowerCase().trim() },
        update: {},
      });
      return NextResponse.json({ ok: true, kind: "newsletter" });
    }

    if (!body.name || !body.email || !body.message) {
      return NextResponse.json(
        { error: "name, email and message are required" },
        { status: 400 }
      );
    }
    const msg = await db.contactMessage.create({
      data: {
        name: body.name.trim(),
        email: body.email.toLowerCase().trim(),
        subject: (body.subject ?? "general").trim(),
        message: body.message.trim(),
      },
    });
    return NextResponse.json({ ok: true, id: msg.id, kind: "contact" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "failed" },
      { status: 500 }
    );
  }
}
