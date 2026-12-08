import { describe, expect, it, vi } from "vitest";
import { checkHealth, createCachedHealth } from "../health";

const quiet = () => {};

describe("checkHealth", () => {
  it("200 ok when the probe succeeds", async () => {
    const r = await checkHealth({ probe: async () => 1, log: quiet });
    expect(r).toEqual({ status: 200, body: { ok: true, db: "up" } });
  });

  it("503 when the probe rejects, without leaking the error", async () => {
    const log = vi.fn();
    const r = await checkHealth({ probe: async () => { throw new Error("connect ECONNREFUSED postgresql://u:secret@h:1/db"); }, log });
    expect(r).toEqual({ status: 503, body: { ok: false, db: "down" } });
    expect(JSON.stringify(r)).not.toContain("secret");
    expect(log).toHaveBeenCalledOnce();
  });

  it("503 when the probe hangs past the timeout", async () => {
    const r = await checkHealth({ probe: () => new Promise(() => {}), timeoutMs: 20, log: quiet });
    expect(r.status).toBe(503);
    expect(r.body.db).toBe("down");
  });

  it("adds a 7-char sha only when GIT_SHA is set and sane", async () => {
    const a = await checkHealth({ probe: async () => 1, gitSha: "0123456789abcdef", log: quiet });
    expect(a.body).toEqual({ ok: true, db: "up", sha: "0123456" });
    const b = await checkHealth({ probe: async () => 1, gitSha: "   ", log: quiet });
    expect(b.body).not.toHaveProperty("sha");
    const c = await checkHealth({ probe: async () => 1, gitSha: "<script>", log: quiet });
    expect(c.body).not.toHaveProperty("sha");
  });
});

describe("createCachedHealth", () => {
  it("coalesces concurrent calls and caches for the TTL", async () => {
    let t = 1000;
    const probe = vi.fn(async () => 1);
    const h = createCachedHealth({ probe, now: () => t, log: quiet }, 2000);
    await Promise.all([h(), h(), h()]);
    expect(probe).toHaveBeenCalledTimes(1);
    t += 1999;
    await h();
    expect(probe).toHaveBeenCalledTimes(1);
    t += 2;
    await h();
    expect(probe).toHaveBeenCalledTimes(2);
  });

  it("recovers after a failure once the TTL passes", async () => {
    let t = 0;
    let up = false;
    const h = createCachedHealth({ probe: async () => { if (!up) throw new Error("down"); }, now: () => t, log: quiet }, 1000);
    expect((await h()).status).toBe(503);
    up = true;
    t += 1001;
    expect((await h()).status).toBe(200);
  });
});
