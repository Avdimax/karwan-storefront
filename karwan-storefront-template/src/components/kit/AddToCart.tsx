"use client";

// PDP add-to-cart with quantity stepper.
import { useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useCart } from "@/lib/cart-store";
import type { StoreId } from "@/components/storefront/shared";

export function AddToCart({
  store,
  externalId,
  title,
  titleFa,
  image,
  url,
  priceUsd,
  disabled = false,
}: {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  url: string;
  priceUsd: number | null;
  disabled?: boolean;
}) {
  const [qty, setQty] = useState(1);
  const add = useCart((s) => s.add);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between overflow-hidden rounded-full border border-border bg-white">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-3 py-2.5 text-muted-foreground hover:text-ink"
          aria-label="کاهش تعداد"
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <span className="text-sm font-bold tabular-nums" aria-live="polite">تعداد: {qty.toLocaleString("fa-IR")}</span>
        <button
          onClick={() => setQty((q) => Math.min(20, q + 1))}
          className="px-3 py-2.5 text-muted-foreground hover:text-ink"
          aria-label="افزایش تعداد"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <button
        disabled={disabled || priceUsd === null}
        onClick={() => {
          if (priceUsd === null) return;
          add({ store, externalId, title, titleFa, image, url, priceUsd }, qty);
          toast({ title: "به سبد خرید اضافه شد", description: `${qty.toLocaleString("fa-IR")} × ${(titleFa ?? title).slice(0, 50)}` });
        }}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-saffron px-6 text-sm font-bold text-ink transition-colors hover:bg-gold-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lapis disabled:opacity-40"
      >
        <ShoppingCart className="h-4 w-4" aria-hidden />
        {priceUsd === null ? "ناموجود" : "افزودن به سبد خرید"}
      </button>
    </div>
  );
}
