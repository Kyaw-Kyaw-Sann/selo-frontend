import { api } from "../../lib/api";
import type { ApiSuccess, PaginatedApiSuccess } from "../../types/api";
import type {
  CreateCustomerInput,
  Customer,
  CustomerDetail,
  CustomerLoyalty,
  CustomersListParams,
  LoyaltyTransaction,
  LoyaltyTransactionsParams,
  UpdateCustomerInput,
} from "./customers.types";

export async function getCustomers(
  params: CustomersListParams,
  signal?: AbortSignal,
) {
  const response = await api.get<PaginatedApiSuccess<Customer>>("/customers", {
    params,
    signal,
  });
  return response.data;
}

export async function getCustomer(id: string, signal?: AbortSignal) {
  const response = await api.get<ApiSuccess<CustomerDetail>>(
    `/customers/${id}`,
    { signal },
  );
  return response.data.data;
}

export async function createCustomer(input: CreateCustomerInput) {
  const response = await api.post<ApiSuccess<CustomerDetail>>(
    "/customers",
    input,
  );
  return response.data.data;
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  const response = await api.patch<ApiSuccess<CustomerDetail>>(
    "/customers/" + id,
    input,
  );
  return response.data.data;
}

export async function updateCustomerStatus(id: string, isActive: boolean) {
  const response = await api.patch<ApiSuccess<CustomerDetail>>(
    "/customers/" + id + "/status",
    { isActive },
  );
  return response.data.data;
}

export async function getCustomerLoyalty(id: string, signal?: AbortSignal) {
  const response = await api.get<ApiSuccess<CustomerLoyalty>>(
    "/customers/" + id + "/loyalty",
    { signal },
  );
  return response.data.data;
}

export async function getLoyaltyTransactions(
  id: string,
  params: LoyaltyTransactionsParams,
  signal?: AbortSignal,
) {
  const response = await api.get<PaginatedApiSuccess<LoyaltyTransaction>>(
    "/customers/" + id + "/loyalty/transactions",
    { params, signal },
  );
  return response.data;
}
