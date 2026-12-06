import { isAxiosError } from "axios";
import { z } from "zod";
import type { ApiError } from "../../types/api";
import { toPosMinorUnits } from "./pos-cart";
import { isSaleReferenceId } from "./sales.filters";
import type { CreateSaleInput } from "./sales.types";

const cashAmount = z.string().regex(/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/);
const payment = z.discriminatedUnion("method", [
  z.object({ method: z.literal("CASH"), tenderedAmount: cashAmount }),
  z.object({
    method: z.literal("QR"),
    manuallyConfirmed: z.literal(true),
    referenceNo: z.string().min(1).max(100).nullable(),
  }),
]);
const pendingSale = z.object({
  idempotencyKey: z.uuid(),
  customerId: z.string().refine(isSaleReferenceId).nullable().default(null),
  loyaltyRedeemedPoints: z.number().int().min(0).max(2147483647).default(0),
  items: z
    .array(
      z.object({
        productUnitId: z.string().refine(isSaleReferenceId),
        quantity: z.number().int().min(1).max(2147483647),
      }),
    )
    .min(1)
    .max(100),
  payment: payment.nullable().default(null),
});

export function readPendingSale(key: string): CreateSaleInput | null {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === null) return null;
    const parsed = pendingSale.safeParse(JSON.parse(saved));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getCashError(value: string, total: bigint) {
  if (!cashAmount.safeParse(value).success)
    return "Enter a valid cash amount with up to two decimal places.";
  return toPosMinorUnits(value) < total
    ? "Cash tendered must cover the estimated total."
    : "";
}

export function getSaleFailure(error: unknown) {
  const response = isAxiosError<ApiError>(error) ? error.response : undefined;
  const status = response?.status;
  const code = response?.data?.code;
  return {
    conflict: status === 409 && code === "IDEMPOTENCY_CONFLICT",
    rejected:
      status === 400 ||
      status === 401 ||
      status === 403 ||
      status === 404 ||
      (status === 409 &&
        [
          "INSUFFICIENT_STOCK",
          "PRODUCT_INACTIVE",
          "SALE_UNIT_UNAVAILABLE",
          "CUSTOMER_INACTIVE",
          "INSUFFICIENT_POINTS",
        ].includes(code ?? "")),
    signedOut: status === 401,
    message:
      response?.data?.message ||
      "Unable to confirm whether the sale was completed.",
  };
}

export function getLoyaltyPreview(
  subtotal: bigint,
  customer: { pointsBalance: number; isActive: boolean } | null,
  input: string,
) {
  let error = "";
  let redeemedPoints = 0;
  const value = input.trim() || "0";
  if (!/^(0|[1-9]\d{0,9})$/.test(value) || Number(value) > 2147483647) {
    error = "Enter a valid whole number of points";
  } else {
    redeemedPoints = Number(value);
  }
  if (!error && redeemedPoints > 0 && !customer)
    error = "Select a member to redeem points";
  if (!error && customer && !customer.isActive)
    error = "This member is inactive";
  if (!error && redeemedPoints > 0 && redeemedPoints < 100)
    error = "Redeem at least 100 points";
  if (!error && customer && redeemedPoints > customer.pointsBalance)
    error = "Insufficient loyalty points";
  if (!error && BigInt(redeemedPoints) * 1000n > subtotal)
    error = "Redeemed points exceed the sale value";
  const redeemedValue = error ? 0n : BigInt(redeemedPoints) * 1000n;
  const totalPayable = subtotal - redeemedValue;
  const earnedPoints = customer ? totalPayable / 100000n : 0n;
  if (
    !error &&
    customer &&
    BigInt(customer.pointsBalance - redeemedPoints) + earnedPoints > 2147483647n
  ) {
    error = "Points balance exceeds the supported limit";
  }
  return { redeemedPoints, redeemedValue, totalPayable, earnedPoints, error };
}
