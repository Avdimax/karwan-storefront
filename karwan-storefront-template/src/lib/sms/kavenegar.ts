// Kavenegar "verify lookup" (template-based OTP).
// Docs: https://kavenegar.com/rest.html  (section Verify/Lookup)
//   POST {base}/v1/{API-KEY}/verify/lookup.json   (docs show GET with query params; both are accepted by the
//        API, we POST a form body so the code never lands in URLs/access logs)
//   params: receptor, token (the code), template (name of the approved template; it must contain %token)
//   response: { return: { status: 200, message }, entries: [{ messageid, ... }] }  (status 200 = accepted)
//   errors: return.status 4xx (e.g. 403 bad key, 411 bad receptor, 418 no credit, 424 template not found)
// The API key is part of the URL path: this module never logs URLs.
import { z } from "zod";
import { SMS_BAD_NUMBER_FA, SMS_FAILED_FA, SMS_TIMEOUT_MS, SmsError, type SmsProvider } from "./types";

export const KAVENEGAR_BASE = "https://api.kavenegar.com";

const response = z.object({
  return: z.object({ status: z.coerce.number(), message: z.string().optional() }).passthrough(),
  entries: z.unknown().optional(),
});

export interface KavenegarConfig {
  apiKey: string;
  template: string;
  baseUrl?: string;
}

export function createKavenegarProvider(cfg: KavenegarConfig): SmsProvider {
  const base = (cfg.baseUrl ?? KAVENEGAR_BASE).replace(/\/+$/, "");
  return {
    name: "kavenegar",
    async sendOtp(phone, code) {
      let json: unknown;
      try {
        const res = await fetch(`${base}/v1/${encodeURIComponent(cfg.apiKey)}/verify/lookup.json`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
          body: new URLSearchParams({ receptor: phone, token: code, template: cfg.template }).toString(),
          signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
          cache: "no-store",
        });
        // Kavenegar reports business errors in the JSON body (often with a 4xx status): parse regardless.
        json = await res.json();
      } catch {
        throw new SmsError(SMS_FAILED_FA, "kavenegar: network error, timeout or non-JSON response");
      }
      const parsed = response.safeParse(json);
      if (!parsed.success) throw new SmsError(SMS_FAILED_FA, "kavenegar: unexpected response shape");
      const status = parsed.data.return.status;
      if (status === 200) return;
      throw new SmsError(status === 411 ? SMS_BAD_NUMBER_FA : SMS_FAILED_FA, `kavenegar: rejected with status ${status}`);
    },
  };
}
