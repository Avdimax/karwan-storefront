// Provider-agnostic Persian translator. Claude-backed, with a no-op fallback.
import Anthropic from "@anthropic-ai/sdk";
import { getEnv } from "@/env";

export interface Translator {
  name: string;
  translateTitles(titles: string[]): Promise<Map<string, string>>;
  describeProduct(input: { title: string; facts: string[] }): Promise<string | null>;
}

export class NoopTranslator implements Translator {
  name = "none";
  async translateTitles(): Promise<Map<string, string>> {
    return new Map();
  }
  async describeProduct(): Promise<string | null> {
    return null;
  }
}

// --- in-memory daily call budget -------------------------------------------
let budgetDay = "";
let budgetUsed = 0;
function takeBudget(): boolean {
  const day = new Date().toISOString().slice(0, 10);
  if (day !== budgetDay) {
    budgetDay = day;
    budgetUsed = 0;
  }
  if (budgetUsed >= getEnv().TRANSLATE_DAILY_BUDGET_CALLS) return false;
  budgetUsed++;
  return true;
}

let budgetWarned = false;
const TITLE_CHUNK = 25;
const CALL_OPTS = { timeout: 20_000 } as const;

const TITLE_SYSTEM = `You translate e-commerce product titles from English into natural Persian (Farsi), in the concise style of Iranian online shops.
Keep brand names and model numbers in Latin letters. Do not add explanations.
You receive a JSON array of English titles. Reply with ONLY a JSON array of Persian translations, same length and same order.`;

const DESCRIBE_SYSTEM = `You write concise product descriptions in Persian (Farsi) for an Iranian cross-border shop.
Write 2 short sentences (max 40 words) describing what the product is and why it is worth importing. No marketing fluff; keep brand/model names in Latin letters. Output only the Persian text.`;

function logError(err: unknown): void {
  if (err instanceof Anthropic.RateLimitError) {
    console.error("llm: claude rate limited (429)");
  } else if (err instanceof Anthropic.APIError) {
    console.error(`llm: claude API error status=${err.status ?? "?"}`);
  } else {
    console.error(`llm: claude call failed: ${err instanceof Error ? err.name : "unknown"}`);
  }
}

export class ClaudeTranslator implements Translator {
  name = "claude";
  private client: Anthropic | null = null;

  private getClient(): Anthropic {
    return (this.client ??= new Anthropic({ maxRetries: 1 })); // reads ANTHROPIC_API_KEY
  }

  /** One model call; returns concatenated text, or null on refusal/budget/error. */
  private async complete(system: string, content: string): Promise<string | null> {
    if (!takeBudget()) {
      if (!budgetWarned) {
        budgetWarned = true;
        console.error("llm: daily translation budget exhausted; translation disabled until tomorrow");
      }
      return null;
    }
    try {
      const response = await this.getClient().beta.messages.create(
        {
          model: getEnv().TRANSLATE_MODEL,
          max_tokens: 4000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low" },
          system,
          messages: [{ role: "user", content }],
        },
        CALL_OPTS,
      );
      if (response.stop_reason === "refusal") return null;
      let text = "";
      for (const block of response.content) if (block.type === "text") text += block.text;
      return text;
    } catch (err) {
      logError(err);
      return null;
    }
  }

  async translateTitles(titles: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    for (let i = 0; i < titles.length; i += TITLE_CHUNK) {
      const chunk = titles.slice(i, i + TITLE_CHUNK);
      const text = await this.complete(TITLE_SYSTEM, JSON.stringify(chunk));
      if (!text) continue;
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      if (start < 0 || end <= start) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(text.slice(start, end + 1));
      } catch {
        continue;
      }
      if (!Array.isArray(parsed) || parsed.length !== chunk.length) continue;
      chunk.forEach((en, idx) => {
        const fa = parsed[idx];
        if (typeof fa === "string" && fa.trim().length > 0) out.set(en, fa.trim());
      });
    }
    return out;
  }

  async describeProduct(input: { title: string; facts: string[] }): Promise<string | null> {
    const body = `Product: "${input.title}"\n${input.facts.join("; ")}`;
    const text = await this.complete(DESCRIBE_SYSTEM, body);
    const fa = text?.trim();
    return fa ? fa : null;
  }
}

let instance: Translator | undefined;
export function getTranslator(): Translator {
  if (!instance) {
    const env = getEnv();
    instance =
      env.TRANSLATE_PROVIDER === "claude" && env.ANTHROPIC_API_KEY
        ? new ClaudeTranslator()
        : new NoopTranslator();
  }
  return instance;
}
