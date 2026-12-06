import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { sessionQueryKey } from "../auth/auth.queries";
import { getReturn, getReturns } from "./returns.api";
import type { ReturnsListParams } from "./returns.types";

export function useReturnsQuery(params: ReturnsListParams, enabled: boolean) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["returns", "list", params],
    enabled,
    queryFn: async ({ signal }) => {
      try {
        return await getReturns(params, signal);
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

export function useReturnQuery(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["returns", "detail", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      try {
        return await getReturn(id, signal);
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
