// Picks the SMS provider from env. Misconfiguration throws SmsConfigError at resolution time.
import { getEnv, type Env } from "@/env";
import { createConsoleProvider } from "./console";
import { createKavenegarProvider } from "./kavenegar";
import { createSmsIrProvider } from "./smsir";
import { SmsConfigError, type SmsProvider } from "./types";

export type SmsEnv = Pick<
  Env,
  | "SMS_PROVIDER"
  | "SMS_BASE_URL"
  | "KAVENEGAR_API_KEY"
  | "KAVENEGAR_TEMPLATE"
  | "SMSIR_API_KEY"
  | "SMSIR_TEMPLATE_ID"
  | "SMSIR_CODE_PARAM"
>;

/** Pure resolver (tests pass their own env). Default provider: console outside production, none in production. */
export function resolveSmsProvider(e: SmsEnv, nodeEnv: string | undefined): SmsProvider {
  const name = e.SMS_PROVIDER ?? (nodeEnv === "production" ? undefined : "console");
  if (!name) throw new SmsConfigError("SMS_PROVIDER must be set to kavenegar or smsir in production.");
  switch (name) {
    case "console":
      return createConsoleProvider(nodeEnv);
    case "kavenegar":
      if (!e.KAVENEGAR_API_KEY || !e.KAVENEGAR_TEMPLATE) {
        throw new SmsConfigError("SMS_PROVIDER=kavenegar requires KAVENEGAR_API_KEY and KAVENEGAR_TEMPLATE.");
      }
      return createKavenegarProvider({ apiKey: e.KAVENEGAR_API_KEY, template: e.KAVENEGAR_TEMPLATE, baseUrl: e.SMS_BASE_URL });
    case "smsir": {
      const id = Number(e.SMSIR_TEMPLATE_ID);
      if (!e.SMSIR_API_KEY || !Number.isInteger(id) || id <= 0) {
        throw new SmsConfigError("SMS_PROVIDER=smsir requires SMSIR_API_KEY and a numeric SMSIR_TEMPLATE_ID.");
      }
      return createSmsIrProvider({ apiKey: e.SMSIR_API_KEY, templateId: id, codeParam: e.SMSIR_CODE_PARAM, baseUrl: e.SMS_BASE_URL });
    }
  }
}

export function getSmsProvider(): SmsProvider {
  return resolveSmsProvider(getEnv(), process.env.NODE_ENV);
}

export * from "./types";
