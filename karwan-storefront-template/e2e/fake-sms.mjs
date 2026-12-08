// Fake Kavenegar "verify lookup" endpoint for the e2e suite (started by serve.mjs; no real network involved).
// The app talks to it through SMS_PROVIDER=kavenegar + SMS_BASE_URL, exactly like production would talk to Kavenegar.
//   POST /v1/:apiKey/verify/lookup.json   form: receptor, token, template -> Kavenegar-shaped JSON; records the message
//   GET  /__test/messages?receptor=09..   -> [{ receptor, token, template, apiKey, at }]  (assertions only)
//   receptor 09000000000 is answered with a 418 (no credit) error so tests can exercise delivery failure.
import { createServer } from "node:http";

export function startFakeSms(port) {
  /** @type {Array<{receptor:string, token:string, template:string, apiKey:string, at:number}>} */
  const messages = [];

  const send = (res, status, body) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(body));
  };
  const readBody = (req) =>
    new Promise((resolve) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => resolve(raw));
    });

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    let m;
    if (req.method === "POST" && (m = url.pathname.match(/^\/v1\/([^/]+)\/verify\/lookup\.json$/))) {
      const form = new URLSearchParams(await readBody(req));
      const receptor = form.get("receptor") ?? "";
      const token = form.get("token") ?? "";
      const template = form.get("template") ?? "";
      if (!/^09\d{9}$/.test(receptor)) return send(res, 200, { return: { status: 411, message: "invalid receptor" } });
      if (!token || !template) return send(res, 200, { return: { status: 400, message: "missing parameters" } });
      if (receptor === "09000000000") return send(res, 200, { return: { status: 418, message: "insufficient credit" } });
      messages.push({ receptor, token, template, apiKey: decodeURIComponent(m[1]), at: Date.now() });
      return send(res, 200, {
        return: { status: 200, message: "تایید شد" },
        entries: [{ messageid: 1000 + messages.length, message: `code ${token}`, status: 5, receptor, cost: 120 }],
      });
    }
    if (req.method === "GET" && url.pathname === "/__test/messages") {
      const r = url.searchParams.get("receptor");
      return send(res, 200, r ? messages.filter((x) => x.receptor === r) : messages);
    }
    send(res, 404, { error: "not found" });
  });
  server.listen(port);
  return server;
}
