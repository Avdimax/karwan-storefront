// Preloaded into the e2e Next server (NODE_OPTIONS=--require). Any server-side
// fetch() to a non-local host is rejected immediately, so tests never depend on
// (or wait for) Amazon / AliExpress / TGJU / LLM endpoints, locally or in CI.
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
const orig = globalThis.fetch;
globalThis.fetch = function e2eFetch(input, init) {
  let host = "";
  try {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    host = new URL(raw, "http://localhost").hostname;
  } catch {
    /* fall through: treated as local */
  }
  if (host && !LOCAL.has(host)) {
    return Promise.reject(new TypeError(`e2e: external network blocked (${host})`));
  }
  return orig.call(this, input, init);
};
