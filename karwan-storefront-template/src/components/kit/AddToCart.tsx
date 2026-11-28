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
    <div className="flex items-stretch gap-2">
      <div className="flex items-center overflow-hidden rounded-xl border border-border bg-card">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-3 py-2.5 text-muted-foreground hover:text-ink"
          aria-label="decrease quantity"
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <span className="w-8 text-center font-mono2 text-sm">{qty}</span>
        <button
          onClick={() => setQty((q) => Math.min(20, q + 1))}
          className="px-3 py-2.5 text-muted-foreground hover:text-ink"
          aria-label="increase quantity"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <button
        disabled={disabled || priceUsd === null}
        onClick={() => {
          if (priceUsd === null) return;
          add({ store, externalId, title, titleFa, image, url, priceUsd }, qty);
          toast({ title: "Added to cart", description: `${qty} × ${title.slice(0, 50)}` });
        }}
        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3 font-display text-sm font-bold tracking-widest uppercase text-paper transition-colors hover:bg-gold hover:text-ink disabled:opacity-40"
      >
        <ShoppingCart className="h-4 w-4" aria-hidden />
        {priceUsd === null ? "Unavailable" : "Add to cart"}
      </button>
    </div>
  );
}
