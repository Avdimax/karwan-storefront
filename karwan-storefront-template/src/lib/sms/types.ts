export interface SmsProvider {
  readonly name: "console" | "kavenegar" | "smsir";
  /** Deliver a one-time code to `phone` (normalized 09xxxxxxxxx). Throws SmsError on failure. */
  sendOtp(phone: string, code: string): Promise<void>;
}

export const SMS_TIMEOUT_MS = 10_000;

/** Delivery failure. `messageFa` is safe to show to the customer; `detail` is for server logs (never contains keys). */
export class SmsError extends Error {
  constructor(
    readonly messageFa: string,
    readonly detail: string
  ) {
    super(detail);
    this.name = "SmsError";
  }
}

/** Misconfiguration, thrown when the provider is resolved (not while sending). */
export class SmsConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SmsConfigError";
  }
}

export const SMS_FAILED_FA = "ارسال پیامک ممکن نشد؛ لطفاً چند لحظه بعد دوباره تلاش کنید.";
export const SMS_BAD_NUMBER_FA = "شماره موبایل معتبر نیست.";
