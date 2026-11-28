# Design System — KARWAN storefront (Vortek-derived)

Source: analysis of `Vortek - Futuristic Tech & VR Website.fig` (thumbnail +
16 embedded assets) fused with the client's gold-on-black brand marks.

## 1. Palette

| Token | Value | Use |
|---|---|---|
| `--ink` | `#0A0A0B` | dark sections, primary buttons, text |
| `--ink-soft` | `#161618` | raised dark surfaces |
| `--paper` | `#F5F5F3` | page background |
| `--paper-soft` | `#EBEBE7` | soft light surfaces, chips |
| `--gold` | `#C9A24B` | accent: CTAs, live chips, totals, stars |
| `--gold-bright` | `#E6C87E` | gold hover / dark-section emphasis |
| `--line-dark` | `#26262A` | 1px borders on dark |
| `--live` | `#3ECF8E` | LIVE-fetch signal |
| `--border` | `#E2E2DD` | 1px borders on light |
| gradient text | `#A87F2E → #E6C87E → #C9A24B` | hero words ("SHIP TO IRAN.") |

Section rhythm = alternating `paper` ↔ `ink` blocks (Vortek). Cards sit on `card`
white with hairline borders; dark cards use `ink-soft` + `line-dark`.

## 2. Typography

| Class | Stack | Use |
|---|---|---|
| `.font-display` / `--font-display` | **Space Grotesk** | headings, prices, wordmarks |
| `.font-display-caps` | Space Grotesk | uppercase display, leading 0.94, tracking −0.02em |
| body | **Inter** | paragraphs, UI text |
| `.font-mono2` / `--font-mono` | **JetBrains Mono** | labels, telemetry, chips (10–11px, tracking 0.14em, uppercase) |
| `.font-fa` | **Vazirmatn** | Persian strings |

Signature devices: hero display at `text-5xl→8xl`; giant outline wordmark
(`.wordmark-outline`, `-webkit-text-stroke`, footer "KARWAN" / 404); numbered
section chips (`num-chip`: `✳ 02 / SECTION`).

## 3. Motifs & motion

- ✳ star glyph — spinning gold asterisk on section heads, hover rows.
- `.marquee` ticker — infinite scroll, pauses on hover.
- `.bg-grid-light` / `.bg-grid-dark` — 44px blueprint grid backdrops.
- `.bg-glow-dark` — radial gold glow on dark hero edges.
- `.reveal` — fade-up 18px, 0.7s cubic-bezier(0.22,1,0.36,1), IntersectionObserver
  **with 2.6s auto-reveal fallback** (content can never remain hidden).
- `.img-zoom` — 1.05 scale on card hover.
- Buttons: pill/rounded-xl; primary = ink→gold on hover; gold solid for payment.
- Cards: `rounded-2xl`, hairline border, hover lift −0.5px + soft shadow.

## 4. Component kit (`src/components/kit/`)

| Component | Notes |
|---|---|
| `SiteHeader` | sticky, blur, compact search, FX chip, cart badge, mobile drawer |
| `SiteFooter` | giant outline wordmark + 4 columns + bilingual legal line |
| `Ticker` | ink strip, mono gold entries, Zap icon for live items |
| `SearchPanel` | hero search: FA/URL detection chips, advanced panel, examples |
| `ProductCard` | rank chip, match %, merged ×N, SIM badge, dual price, landed hint, wishlist, add-to-cart, source link |
| `StoreRail` | per-store header (mode · ms · query · cache), arrows, refresh, skeletons |
| `PriceTag` | USD primary + Toman/IRR secondary (3 sizes, dark variant) |
| `LandedTable` | 4-line breakdown + gold total, light/dark |
| `Stars` | single gold star + numeric + review count |
| `SectionHead` | numbered editorial heading w/ Persian accent |
| `AddToCart` | qty stepper + ink/gold CTA |
| `NewsletterForm` | pill input, gold submit, success state |
| `Reveal` | scroll reveal w/ fallback |

## 5. Store identities

`STORE_META` (shared.ts): monochrome badges with a single identity dot —
Amazon `gold`, eBay `red-500`, AliExpress `rose-400`; LIVE state adds a
`--live` green dot; SIM renders a muted dot + badge.

## 6. Accessibility & i18n notes

- All interactive elements have `aria-label`s; rating/wishlist/cart announced.
- Persian strings are `dir="rtl"` scoped; numerals in telemetry stay Latin for tabular clarity.
- Focus ring = gold (`--ring #C9A24B`).
- Color contrast: ink on paper ≈ 18:1; gold used large/bold on dark (≥3:1 display sizes).
