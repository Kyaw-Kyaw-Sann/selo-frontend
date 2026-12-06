import { api } from "../../lib/api";
import type { ApiSuccess, PaginatedApiSuccess } from "../../types/api";
import type {
  CreateReturnInput,
  ReturnDetail,
  ReturnListItem,
  ReturnResult,
  ReturnsListParams,
} from "./returns.types";

export async function createReturn(input: CreateReturnInput) {
  const response = await api.post<ApiSuccess<ReturnResult>>("/returns", input);
  return response.data;
}

export async function getReturns(
  params: ReturnsListParams,
  signal?: AbortSignal,
) {
  const response = await api.get<PaginatedApiSuccess<ReturnListItem>>(
    "/returns",
    { params, signal },
  );
  return response.data;
}

export async function getReturn(id: string, signal?: AbortSignal) {
  const response = await api.get<ApiSuccess<ReturnDetail>>("/returns/" + id, {
    signal,
  });
  return response.data.data;
}
