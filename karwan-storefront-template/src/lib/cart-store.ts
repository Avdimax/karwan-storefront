"use client";

// Cart store — zustand + localStorage persistence.
// Items are snapshots of UnifiedItem / CarouselItem / PDP payloads.

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StoreId } from "@/components/storefront/shared";
import { landedTotal } from "@/lib/landed";

export interface CartItem {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  url: string;
  priceUsd: number | null;
  qty: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  remove: (store: string, externalId: string) => void;
  setQty: (store: string, externalId: string, qty: number) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((state) => {
          const i = state.items.findIndex(
            (it) => it.store === item.store && it.externalId === item.externalId
          );
          if (i >= 0) {
            const items = [...state.items];
            items[i] = { ...items[i], qty: Math.min(items[i].qty + qty, 20) };
            return { items };
          }
          return { items: [...state.items, { ...item, qty }] };
        }),
      remove: (store, externalId) =>
        set((state) => ({
          items: state.items.filter(
            (it) => !(it.store === store && it.externalId === externalId)
          ),
        })),
      setQty: (store, externalId, qty) =>
        set((state) => ({
          items: state.items.map((it) =>
            it.store === store && it.externalId === externalId
              ? { ...it, qty: Math.max(1, Math.min(qty, 20)) }
              : it
          ),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "karwan-cart" }
  )
);

export function cartCount(items: CartItem[]): number {
  return items.reduce((n, it) => n + it.qty, 0);
}

export function cartSubtotalUsd(items: CartItem[]): number {
  return Math.round(
    items.reduce((s, it) => s + (it.priceUsd ?? 0) * it.qty, 0) * 100
  ) / 100;
}

export function cartLandedUsd(items: CartItem[]): number {
  return Math.round(
    items.reduce((s, it) => s + (landedTotal(it.priceUsd) ?? 0) * it.qty, 0) * 100
  ) / 100;
}
