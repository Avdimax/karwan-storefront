// Persian translation service for product titles.
// Strategy: permanent SQLite cache -> z-ai LLM (batched) -> dictionary fallback.
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { dictionaryTranslate } from "./lexicon";

export interface TranslationOutcome {
  map: Map<string, string>; // english title -> persian title
  hits: number; // served from cache
  misses: number; // required live translation
  engine: string; // zai-llm | fallback-dict | mixed
  ms: number;
}

const BATCH_LIMIT = 24;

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
    if (row) {
      map.set(t, row.target);
      hits++;
    } else {
      pending.push(t);
    }
  }

  // 2) live batch translation via z-ai LLM
  const batch = pending.slice(0, BATCH_LIMIT);
  if (batch.length > 0) {
    const results = await llmTranslateBatch(batch);
    for (const [en, fa] of results) {
      if (fa && fa.trim().length > 0) {
        map.set(en, fa.trim());
        usedLlm = true;
        // persist permanently
        try {
          await db.translationCache.create({
            data: {
              hash: hashOf(en),
              source: en,
              target: fa.trim(),
              engine: "zai-llm",
            },
          });
        } catch {
          // concurrent write race — non-fatal
        }
      } else {
        map.set(en, dictionaryTranslate(en));
      }
    }
    misses += batch.length;
  }

  // 3) dictionary fallback for anything still missing (overflow beyond batch limit)
  for (const en of pending.slice(BATCH_LIMIT)) {
    map.set(en, dictionaryTranslate(en));
    misses++;
  }

  const engine = usedLlm
    ? misses > 0 && hits > 0
      ? "zai-llm+cache"
      : "zai-llm"
    : hits > 0
      ? "cache"
      : "fallback-dict";

  return { map, hits, misses, engine, ms: Date.now() - t0 };
}

/**
 * One LLM call for the whole batch. Returns [english, persian] pairs.
 * On failure returns [] and callers fall back to the dictionary.
 */
async function llmTranslateBatch(titles: string[]): Promise<Array<[string, string]>> {
  try {
    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    const numbered = titles.map((t, i) => `${i + 1}. ${t}`).join("\n");
    const prompt = `Translate each e-commerce product title below into natural Persian (Farsi), as used in Iranian online shops.
Rules:
- Keep brand names and model numbers in Latin letters (e.g. Apple AirPods Pro 2, Samsung Galaxy S24).
- Keep it concise; do not add explanations.
- Output ONLY a JSON object mapping each number to the Persian translation. Example: {"1": "ترجمه", "2": "ترجمه"}

Titles:
${numbered}`;

    const completion = await zai.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      thinking: { type: "disabled" },
    });
    const content = completion.choices[0]?.message?.content ?? "";
    const jsonStart = content.indexOf("{");
    const jsonEnd = content.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd <= jsonStart) return [];

    const parsed = JSON.parse(content.slice(jsonStart, jsonEnd + 1)) as Record<
      string,
      string
    >;
    const out: Array<[string, string]> = [];
    titles.forEach((t, i) => {
      const fa = parsed[String(i + 1)];
      if (typeof fa === "string" && fa.length > 0) out.push([t, fa]);
    });
    return out;
  } catch (err) {
    console.error("translate: llm batch failed:", err instanceof Error ? err.message : err);
    return [];
  }
}
