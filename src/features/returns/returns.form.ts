import { z } from "zod";
import { isAxiosError } from "axios";
import { isSaleReferenceId } from "../sales/sales.filters";
import type { ReturnableSaleItem, SaleDetail } from "../sales/sales.types";
import type { CreateReturnInput } from "./returns.types";
import type { ApiError } from "../../types/api";

const id = z.string().refine(isSaleReferenceId);
const pendingSchema = z.object({
  idempotencyKey: z.uuid(),
  saleId: id,
  reason: z.string().trim().min(1).max(255),
  expectedRefundAmount: z.string().regex(/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/),
  qrRefundConfirmed: z.boolean(),
  refundReferenceNo: z.string().min(1).max(100).nullable(),
  approveInsufficientPoints: z.boolean(),
  items: z
    .array(
      z.object({
        saleItemId: id,
        quantity: z.number().int().min(1).max(2147483647),
        restock: z.boolean(),
        reason: z.string().min(1).max(255).nullable(),
      }),
    )
    .min(1)
    .max(100),
});
export function readPendingReturn(key: string): CreateReturnInput | null {
  try {
    const value = sessionStorage.getItem(key);
    if (!value) return null;
    const parsed = pendingSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
export const returnFormSchema = z.object({
  reason: z.string().trim().min(1, "Return reason is required").max(255),
  reference: z.string().trim().max(100),
  approve: z.boolean(),
  items: z.array(
    z.object({
      quantity: z
        .string()
        .regex(/^(0|[1-9]\d{0,9})$/, "Enter a whole quantity")
        .refine(
          (value) => Number(value) <= 2147483647,
          "Quantity exceeds the supported limit",
        ),
      restock: z.boolean(),
    }),
  ),
});
export type ReturnFormValues = z.infer<typeof returnFormSchema>;
const minor = (value: string) => {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
};
export const returnMoney = (value: bigint) =>
  String(value / 100n) + "." + String(value % 100n).padStart(2, "0");

export function previewReturn(
  sale: SaleDetail,
  items: ReturnableSaleItem[],
  quantities: number[],
) {
  const subtotal = minor(sale.subtotal);
  const previousValue = items.reduce(
    (sum, item) => sum + minor(item.unitPrice) * BigInt(item.returnedQuantity),
    0n,
  );
  const value = items.reduce(
    (sum, item, index) =>
      sum + minor(item.unitPrice) * BigInt(quantities[index] ?? 0),
    0n,
  );
  if (subtotal <= 0n || value <= 0n)
    return {
      error: "Select at least one item to return",
      value: 0n,
      refund: 0n,
      restored: 0,
    };
  const redeemed = BigInt(sale.loyaltyRedeemedPoints);
  const beforePoints = (redeemed * previousValue) / subtotal;
  const afterPoints = (redeemed * (previousValue + value)) / subtotal;
  const previousRefund = previousValue - beforePoints * 1000n;
  const totalRefund = previousValue + value - afterPoints * 1000n;
  const refund = totalRefund - previousRefund;
  const error =
    refund < 0n || totalRefund > minor(sale.totalPayable)
      ? "Point rounding prevents this partial refund. Return more items together or make a full return."
      : "";
  return { error, value, refund, restored: Number(afterPoints - beforePoints) };
}

export function returnFailure(error: unknown) {
  const response = isAxiosError<ApiError>(error) ? error.response : undefined;
  const code = response?.data?.code;
  const rejected =
    response &&
    ([400, 401, 403, 404].includes(response.status) ||
      (response.status === 409 &&
        [
          "IDEMPOTENCY_CONFLICT",
          "RETURN_QUANTITY_EXCEEDED",
          "RETURN_VALUE_EXCEEDED",
          "REFUND_ALLOCATION_CONFLICT",
          "RETURN_PREVIEW_CHANGED",
          "REFUND_PAYMENT_UNAVAILABLE",
          "LOYALTY_ALLOCATION_CONFLICT",
          "CUSTOMER_INACTIVE",
          "POINTS_LIMIT_EXCEEDED",
          "OWNER_APPROVAL_REQUIRED",
          "STOCK_LIMIT_EXCEEDED",
        ].includes(code ?? "")));
  return {
    rejected: Boolean(rejected),
    signedOut: response?.status === 401,
    message:
      response?.data?.message ||
      "Unable to confirm whether the return completed. Retry the same request.",
  };
}
