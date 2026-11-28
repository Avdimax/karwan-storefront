"use client";

// Wishlist — localStorage-backed (account page reads the same keys).
export interface WishItem {
  store: string;
  externalId: string;
  title: string;
  titleFa?: string | null;
  image?: string;
  priceUsd?: number | null;
}

const KEY = "karwan-wishlist";

export function readWishlist(): WishItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as WishItem[];
  } catch {
    return [];
  }
}

export function toggleWishlist(item: WishItem): boolean {
  const list = readWishlist();
  const i = list.findIndex(
    (w) => w.store === item.store && w.externalId === item.externalId
  );
  if (i >= 0) list.splice(i, 1);
  else list.push(item);
  window.localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("karwan-wishlist-change"));
  return i < 0; // true = now wishlisted
}

export function isWishlisted(store: string, externalId: string): boolean {
  return readWishlist().some(
    (w) => w.store === store && w.externalId === externalId
  );
}
