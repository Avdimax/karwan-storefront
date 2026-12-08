import { describe, expect, it } from "vitest";
import { safeNextPath } from "../redirect";

describe("safeNextPath", () => {
  it.each([
    ["/checkout", "/checkout"],
    ["/track?code=KRW-AAAAAA", "/track?code=KRW-AAAAAA"],
    ["/account#wishlist", "/account#wishlist"],
  ])("keeps %s", (i, o) => expect(safeNextPath(i)).toBe(o));

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
    "evil.example",
    "/login",
    "/api/auth/logout",
    "",
    undefined,
    null,
    42,
  ])("rejects %j", (i) => expect(safeNextPath(i)).toBe("/account"));

  it("honours a custom fallback", () => expect(safeNextPath("http://x.y", "/")).toBe("/"));
});
