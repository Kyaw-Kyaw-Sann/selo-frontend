export type CreateReturnInput = {
  idempotencyKey: string;
  saleId: string;
  reason: string;
  expectedRefundAmount: string;
  qrRefundConfirmed: boolean;
  refundReferenceNo: string | null;
  approveInsufficientPoints: boolean;
  items: {
    saleItemId: string;
    quantity: number;
    restock: boolean;
    reason: string | null;
  }[];
};

export type ReturnResult = {
  id: string;
  returnNo: string;
  saleId: string;
  reason: string;
  processedBy: string;
  approvedBy: string | null;
  totalReturnValue: string;
  refundMethod: "CASH" | "QR" | "NONE";
  refundAmount: string;
  refundReferenceNo: string | null;
  loyaltyRestorePoints: number;
  loyaltyRestoreValue: string;
  earnedPointsReversed: number;
  unrecoveredPoints: number;
  completedAt: string;
  items: {
    id: string;
    saleItemId: string;
    quantity: number;
    baseQuantity: number;
    unitPrice: string;
    returnValue: string;
    restock: boolean;
    reason: string | null;
  }[];
};

export type ReturnListItem = Pick<
  ReturnResult,
  | "id"
  | "returnNo"
  | "saleId"
  | "processedBy"
  | "reason"
  | "totalReturnValue"
  | "refundMethod"
  | "refundAmount"
  | "loyaltyRestorePoints"
  | "earnedPointsReversed"
  | "unrecoveredPoints"
  | "completedAt"
> & { saleNo: string; processedByName: string };

export type ReturnsListParams = {
  search: string;
  refundMethod: "ALL" | ReturnResult["refundMethod"];
  processedBy?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
};

export type ReturnDetail = Omit<ReturnResult, "items"> & {
  saleNo: string;
  processedByName: string;
  approvedByName: string | null;
  createdAt: string;
  items: (ReturnResult["items"][number] & {
    productId: string;
    productUnitId: string;
    productName: string;
    unitName: string;
    conversionFactor: number;
  })[];
};
