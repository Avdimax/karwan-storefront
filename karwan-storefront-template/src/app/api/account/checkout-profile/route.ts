// GET -> values to prefill checkout for the signed-in customer: profile + the most recent order's receiver data.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NO_STORE } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const me = await getCurrentCustomer();
    if (!me) return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
    const last = await db.order.findFirst({
      where: { customerId: me.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { email: true, receiver: true, city: true, address: true, postalCode: true },
    });
    return NextResponse.json(
      {
        signedIn: true,
        prefill: {
          email: me.email ?? last?.email ?? "",
          phone: me.phone, // verified by SMS: more trustworthy than the free-text phone of an old order
          receiver: last?.receiver ?? me.name ?? "",
          city: last?.city ?? "",
          address: last?.address ?? "",
          postalCode: last?.postalCode ?? "",
        },
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    console.error("account checkout-profile error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ signedIn: false }, { headers: NO_STORE });
  }
}
