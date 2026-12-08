// SMS.ir "verify" (template-based OTP).
// Docs: https://sms.ir/rest-api/  (Verify / ارسال تایید)
//   POST {base}/v1/send/verify   headers: x-api-key, Content-Type: application/json
//   body: { mobile, templateId: <int>, parameters: [{ name, value }] }   (name = the #placeholder# of the template)
//   response: { status: 1, message: "موفق", data: { messageId, cost } }  (body status 1 = success;
//   10/11/12 key problems, 102 no credit, 104 bad mobile, 113 template not found, 20/429 rate limited)
import { z } from "zod";
import { SMS_BAD_NUMBER_FA, SMS_FAILED_FA, SMS_TIMEOUT_MS, SmsError, type SmsProvider } from "./types";

export const SMSIR_BASE = "https://api.sms.ir";

const response = z.object({
  status: z.coerce.number(),
  message: z.string().optional().nullable(),
  data: z.unknown().optional(),
});

export interface SmsIrConfig {
  apiKey: string;
  templateId: number;
  /** template placeholder name (the part between the # signs); defaults to "Code" */
  codeParam?: string;
  baseUrl?: string;
}

export function createSmsIrProvider(cfg: SmsIrConfig): SmsProvider {
  const base = (cfg.baseUrl ?? SMSIR_BASE).replace(/\/+$/, "");
  return {
    name: "smsir",
    async sendOtp(phone, code) {
      let json: unknown;
      try {
        const res = await fetch(`${base}/v1/send/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json", "x-api-key": cfg.apiKey },
          body: JSON.stringify({
            mobile: phone,
            templateId: cfg.templateId,
            parameters: [{ name: cfg.codeParam ?? "Code", value: code }],
          }),
          signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
          cache: "no-store",
        });
        json = await res.json();
      } catch {
        throw new SmsError(SMS_FAILED_FA, "smsir: network error, timeout or non-JSON response");
      }
      const parsed = response.safeParse(json);
      if (!parsed.success) throw new SmsError(SMS_FAILED_FA, "smsir: unexpected response shape");
      if (parsed.data.status === 1) return;
      throw new SmsError(parsed.data.status === 104 ? SMS_BAD_NUMBER_FA : SMS_FAILED_FA, `smsir: rejected with status ${parsed.data.status}`);
    },
  };
}
