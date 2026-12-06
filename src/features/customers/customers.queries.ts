import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { sessionQueryKey } from "../auth/auth.queries";
import {
  createCustomer,
  getCustomer,
  getCustomers,
  getCustomerLoyalty,
  getLoyaltyTransactions,
  updateCustomer,
  updateCustomerStatus,
} from "./customers.api";
import type {
  CreateCustomerInput,
  CustomerDetail,
  CustomersListParams,
  LoyaltyTransactionsParams,
  UpdateCustomerInput,
} from "./customers.types";

export function useCustomersQuery(params: CustomersListParams) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["customers", "list", params],
    queryFn: async ({ signal }) => {
      try {
        return await getCustomers(params, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({ queryKey: sessionQueryKey });
          queryClient.setQueryData(sessionQueryKey, null);
        }
        throw error;
      }
    },
  });
}

export function useCustomerQuery(id: string) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["customers", "detail", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      try {
        return await getCustomer(id, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({ queryKey: sessionQueryKey });
          queryClient.setQueryData(sessionQueryKey, null);
        }
        throw error;
      }
    },
  });
}

export function useSaveCustomerMutation(customer?: CustomerDetail) {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: (input: CreateCustomerInput) => {
      if (!customer) return createCustomer(input);
      const changes: UpdateCustomerInput = {};
      if (input.name !== customer.name) changes.name = input.name;
      if (input.phone !== customer.phone) changes.phone = input.phone;
      if (input.notes !== customer.notes) changes.notes = input.notes;
      if (Object.keys(changes).length === 0) return Promise.resolve(customer);
      return updateCustomer(customer.id, changes);
    },
    onSuccess: async (saved) => {
      const detailKey = ["customers", "detail", saved.id];
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
      queryClient.setQueryData(detailKey, saved);
      await queryClient.invalidateQueries({ queryKey: ["customers", "list"] });
    },
    onError: async (error) => {
      if (isAxiosError(error) && error.response?.status === 401) {
        await queryClient.cancelQueries({ queryKey: sessionQueryKey });
        queryClient.setQueryData(sessionQueryKey, null);
      }
    },
  });
}

export function useUpdateCustomerStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateCustomerStatus(id, isActive),
    onSuccess: async (saved) => {
      const detailKey = ["customers", "detail", saved.id];
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
      queryClient.setQueryData(detailKey, saved);
      await queryClient.invalidateQueries({ queryKey: ["customers", "list"] });
    },
    onError: async (error) => {
      if (isAxiosError(error) && error.response?.status === 401) {
        await queryClient.cancelQueries({ queryKey: sessionQueryKey });
        queryClient.setQueryData(sessionQueryKey, null);
      }
    },
  });
}

export function useCustomerLoyaltyQuery(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["customers", "loyalty", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      try {
        return await getCustomerLoyalty(id, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({ queryKey: sessionQueryKey });
          queryClient.setQueryData(sessionQueryKey, null);
        }
        throw error;
      }
    },
  });
}

export function useLoyaltyTransactionsQuery(
  id: string,
  params: LoyaltyTransactionsParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["customers", "loyalty", id, "transactions", params],
    enabled: Boolean(id) && enabled,
    queryFn: async ({ signal }) => {
      try {
        return await getLoyaltyTransactions(id, params, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({ queryKey: sessionQueryKey });
          queryClient.setQueryData(sessionQueryKey, null);
        }
        throw error;
      }
    },
  });
}
