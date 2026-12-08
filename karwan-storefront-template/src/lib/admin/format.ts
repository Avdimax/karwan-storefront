const dtf = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" });
const df = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "Asia/Tehran" });

export const fmtDateTimeFa = (d: Date | string) => dtf.format(new Date(d));
export const fmtDateFa = (d: Date | string) => df.format(new Date(d));
