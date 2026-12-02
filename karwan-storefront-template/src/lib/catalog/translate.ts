// Persian translation service for product titles.
// Strategy: permanent SQLite cache -> LLM translator (batched) (absent when unavailable; no dictionary substitution).
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { getTranslator } from "@/lib/llm";

export interface TranslationOutcome {
  map: Map<string, string>; // english title -> persian title
  hits: number; // served from cache
  misses: number; // required live translation
  engine: string; // claude | cache | none
  ms: number;
}

const BATCH_LIMIT = 24;
let warnedDisabled = false;

function hashOf(source: string): string {
  return createHash("sha1").update(source).digest("hex");
}

/** Translate a batch of product titles to Persian, with permanent caching. */
export async function translateTitles(titles: string[]): Promise<TranslationOutcome> {
  const t0 = Date.now();
  const map = new Map<string, string>();
  const unique = Array.from(new Set(titles.filter((t) => t && t.trim().length > 0)));
  let hits = 0;
  let misses = 0;
  let usedLlm = false;

  // 1) cache lookup
  const cachePairs = await Promise.all(
    unique.map(async (t) => {
      const row = await db.translationCache.findUnique({
        where: { hash: hashOf(t) },
      });
      return { t, row };
    })
  );
  const pending: string[] = [];
  for (const { t, row } of cachePairs) {
    if (row && row.engine !== "fallback-dict" && row.target.trim().length > 0) {
      map.set(t, row.target);
      hits++;
    } else {
      pending.push(t);
    }
  }

  // 2) live batch translation via LLM translator
  const batch = pending.slice(0, BATCH_LIMIT);
  let engineName = "";
  if (batch.length > 0) {
    const translator = getTranslator();
    if (translator.name === "none") {
      if (!warnedDisabled) {
        warnedDisabled = true;
        console.warn("translate: translation disabled: no ANTHROPIC_API_KEY");
      }
    }
    const results = translator.name === "none" ? new Map<string, string>() : await translator.translateTitles(batch);
    for (const en of batch) {
      const fa = results.get(en);
      if (fa && fa.trim().length > 0) {
        map.set(en, fa.trim());
        usedLlm = true;
        engineName = translator.name;
        try {
          await db.translationCache.create({
            data: { hash: hashOf(en), source: en, target: fa.trim(), engine: translator.name },
          });
        } catch {
          // concurrent write race — non-fatal
        }
      }
      // else: leave absent so callers show the English title
    }
    misses += batch.length;
  }

  // 3) overflow beyond batch limit stays untranslated (no dictionary word-substitution)
  misses += pending.slice(BATCH_LIMIT).length;

  const engine = usedLlm
    ? misses > 0 && hits > 0
      ? `${engineName}+cache`
      : engineName
    : hits > 0
      ? "cache"
      : "none";

  return { map, hits, misses, engine, ms: Date.now() - t0 };
}
