// Contact inbox + newsletter endpoint.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/contact — save a contact message (or newsletter opt-in). */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "contact", limit: 5, windowMs: 10 * 60_000 });
  if (limited) return limited;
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
        return NextResponse.json({ error: "ایمیل را وارد کنید." }, { status: 400 });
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
        { error: "نام، ایمیل و پیام را کامل وارد کنید." },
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
    console.error("contact route error:", err);
    return NextResponse.json(
      { error: "ارسال پیام با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}
