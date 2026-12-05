import { z } from "zod";
import { ORDER_STATUSES } from "./lifecycle";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const detailsSchema = z.object({
  sourceOrderRef: optText(100),
  trackingNumber: optText(100),
  carrier: optText(60),
});

export const statusChangeSchema = detailsSchema.extend({
  status: z.enum(ORDER_STATUSES),
  note: optText(1000),
  noteFa: optText(500),
});
