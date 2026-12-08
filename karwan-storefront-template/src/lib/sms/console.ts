// Development provider: prints the code to the server console. Refuses to exist in production.
import { SmsConfigError, type SmsProvider } from "./types";

export function createConsoleProvider(nodeEnv: string | undefined = process.env.NODE_ENV): SmsProvider {
  if (nodeEnv === "production") {
    throw new SmsConfigError(
      'SMS_PROVIDER=console is not allowed when NODE_ENV=production (it would print sign-in codes to the logs). Set SMS_PROVIDER to "kavenegar" or "smsir".'
    );
  }
  return {
    name: "console",
    async sendOtp(phone, code) {
      console.log(`[sms:console] sign-in code for ${phone}: ${code}`);
    },
  };
}
