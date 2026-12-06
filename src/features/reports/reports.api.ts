import { api } from "../../lib/api";
import type { ApiSuccess, PaginatedApiSuccess } from "../../types/api";
import type {
  ProductReportItem,
  ProductReportParams,
  SalesReport,
  SalesReportParams,
} from "./reports.types";

export async function getSalesReport(
  params: SalesReportParams,
  signal?: AbortSignal,
) {
  const response = await api.get<ApiSuccess<SalesReport>>("/reports/sales", {
    params,
    signal,
  });

  return response.data.data;
}
export async function getProductReport(
  params: ProductReportParams,
  signal?: AbortSignal,
) {
  const response = await api.get<PaginatedApiSuccess<ProductReportItem>>(
    "/reports/products",
    { params, signal },
  );
  return response.data;
}

export async function getPaymentReport(
  params: SalesReportParams,
  signal?: AbortSignal,
) {
  const response = await api.get<
    ApiSuccess<import("./reports.types").PaymentReport>
  >("/reports/payments", { params, signal });
  return response.data.data;
}

export async function getInventoryReport(
  params: import("./reports.types").InventoryReportParams,
  signal?: AbortSignal,
) {
  const response = await api.get<
    ApiSuccess<import("./reports.types").InventoryReport>
  >("/reports/inventory", { params, signal });
  return response.data.data;
}

export async function getCashierReport(
  params: SalesReportParams,
  signal?: AbortSignal,
) {
  const response = await api.get<
    ApiSuccess<import("./reports.types").CashierReport>
  >("/reports/cashiers", { params, signal });
  return response.data.data;
}
