import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { sessionQueryKey } from "../auth/auth.queries";
import {
  getCashierReport,
  getInventoryReport,
  getPaymentReport,
  getProductReport,
  getSalesReport,
} from "./reports.api";
import type {
  InventoryReportParams,
  ProductReportParams,
  SalesReportParams,
} from "./reports.types";

export function useSalesReportQuery(
  params: SalesReportParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();

  return useQuery({
    // Date range ပြောင်းရင် သက်ဆိုင်ရာ report ကို အသစ်ယူမည်။
    queryKey: ["reports", "sales", params],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getSalesReport(params, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({
            queryKey: sessionQueryKey,
          });
          queryClient.setQueryData(sessionQueryKey, null);
        }

        throw error;
      }
    },
  });
}
export function useProductReportQuery(
  params: ProductReportParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["reports", "products", params],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getProductReport(params, signal);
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

export function usePaymentReportQuery(
  params: SalesReportParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();

  return useQuery({
    // Date range ပြောင်းရင် သက်ဆိုင်ရာ report ကို အသစ်ယူမည်။
    queryKey: ["reports", "payments", params],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getPaymentReport(params, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({
            queryKey: sessionQueryKey,
          });
          queryClient.setQueryData(sessionQueryKey, null);
        }

        throw error;
      }
    },
  });
}

export function useInventoryReportQuery(
  params: InventoryReportParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["reports", "inventory", params],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getInventoryReport(params, signal);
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

export function useCashierReportQuery(
  params: SalesReportParams,
  enabled: boolean,
) {
  const queryClient = useQueryClient();

  return useQuery({
    // Date range ပြောင်းရင် သက်ဆိုင်ရာ report ကို အသစ်ယူမည်။
    queryKey: ["reports", "cashiers", params],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getCashierReport(params, signal);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({
            queryKey: sessionQueryKey,
          });
          queryClient.setQueryData(sessionQueryKey, null);
        }

        throw error;
      }
    },
  });
}
