// Tiny fake ZarinPal v4 gateway for the e2e suite (started by serve.mjs; no real network involved).
//   POST /pg/v4/payment/request.json   -> { data: { code: 100, authority }, errors: [] }
//   GET  /pg/StartPay/:authority       -> HTML page with a "pay" and a "cancel" link
//   GET  /pg/test/pay/:authority?result=ok|nok -> 302 back to callback_url?Authority=..&Status=OK|NOK
//   POST /pg/v4/payment/verify.json    -> 100 first time, 101 afterwards; -51 if the buyer never paid
//   GET  /__test/state/:authority      -> { amount, paid, verifyCalls, refId } (assertions only)
import { createServer } from "node:http";
import { randomInt } from "node:crypto";

export function startFakeZarinpal(port) {
  /** authority -> { amount, callback, merchant, paid, verifyCalls, refId } */
  const sessions = new Map();
  let nextRef = 700_000;

  const send = (res, status, body, type = "application/json") => {
    res.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" });
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  };
  const err = (res, code, message) => send(res, 200, { data: [], errors: { code, message, validations: [] } });
  const readJson = (req) =>
    new Promise((resolve) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        try {
          resolve(JSON.parse(raw));
        } catch {
          resolve(null);
        }
      });
    });

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    const path = url.pathname;

    if (req.method === "POST" && path === "/pg/v4/payment/request.json") {
      const b = await readJson(req);
      if (!b || typeof b.merchant_id !== "string" || b.merchant_id.length !== 36) return err(res, -10, "Terminal is not valid");
      if (!Number.isInteger(b.amount) || b.amount < 10_000 || b.currency !== "IRR") return err(res, -9, "Validation error");
      if (typeof b.callback_url !== "string" || !/^https?:\/\//.test(b.callback_url)) return err(res, -9, "Validation error");
      if (typeof b.description !== "string" || !b.description) return err(res, -9, "Validation error");
      let authority;
      do authority = "A" + String(randomInt(1e9)).padStart(9, "0") + String(randomInt(1e9)).padStart(9, "0") + String(randomInt(1e9)).padStart(9, "0") + String(randomInt(1e7)).padStart(8, "0");
      while (sessions.has(authority));
      sessions.set(authority, { amount: b.amount, callback: b.callback_url, merchant: b.merchant_id, paid: false, verifyCalls: 0, refId: null });
      return send(res, 200, { data: { code: 100, message: "Success", authority, fee_type: "Merchant", fee: 100 }, errors: [] });
    }

    if (req.method === "POST" && path === "/pg/v4/payment/verify.json") {
      const b = await readJson(req);
      const s = b && sessions.get(b.authority);
      if (!s) return err(res, -54, "Invalid authority.");
      if (b.merchant_id !== s.merchant) return err(res, -53, "Session is not this merchant_id session");
      s.verifyCalls += 1;
      if (!s.paid) return err(res, -51, "Session is not valid, session is not active paid try.");
      if (b.amount !== s.amount) return err(res, -50, "Session is not valid, amounts values is not the same.");
      const first = s.refId === null;
      if (first) s.refId = nextRef++;
      return send(res, 200, {
        data: { code: first ? 100 : 101, message: "Verified", card_hash: "e2e-hash", card_pan: "603799******7777", ref_id: s.refId, fee_type: "Merchant", fee: 100 },
        errors: [],
      });
    }

    let m;
    if (req.method === "GET" && (m = path.match(/^\/pg\/StartPay\/([A-Za-z0-9]+)$/))) {
      const s = sessions.get(m[1]);
      if (!s) return send(res, 404, "unknown authority", "text/plain");
      return send(
        res,
        200,
        `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>درگاه آزمایشی</title>
<body><h1>درگاه آزمایشی زرین‌پال</h1><p data-testid="fake-amount">${s.amount}</p>
<a id="pay-ok" href="/pg/test/pay/${m[1]}?result=ok">پرداخت موفق</a>
<a id="pay-nok" href="/pg/test/pay/${m[1]}?result=nok">انصراف از پرداخت</a></body></html>`,
        "text/html"
      );
    }

    if (req.method === "GET" && (m = path.match(/^\/pg\/test\/pay\/([A-Za-z0-9]+)$/))) {
      const s = sessions.get(m[1]);
      if (!s) return send(res, 404, "unknown authority", "text/plain");
      const ok = url.searchParams.get("result") === "ok";
      if (ok) s.paid = true;
      const back = new URL(s.callback);
      back.searchParams.set("Authority", m[1]);
      back.searchParams.set("Status", ok ? "OK" : "NOK");
      res.writeHead(302, { Location: back.toString() });
      return res.end();
    }

    if (req.method === "GET" && (m = path.match(/^\/__test\/state\/([A-Za-z0-9]+)$/))) {
      const s = sessions.get(m[1]);
      if (!s) return send(res, 404, { error: "unknown" });
      return send(res, 200, { amount: s.amount, paid: s.paid, verifyCalls: s.verifyCalls, refId: s.refId });
    }

    send(res, 404, "not found", "text/plain");
  });
  server.listen(port);
  return server;
}
