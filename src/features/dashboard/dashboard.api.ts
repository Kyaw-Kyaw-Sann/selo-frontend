import { api } from "../../lib/api";
import type { ApiSuccess } from "../../types/api";
import type { DashboardOverview } from "./dashboard.types";

export async function getDashboardOverview(signal?: AbortSignal) {
  const response = await api.get<ApiSuccess<DashboardOverview>>(
    "/dashboard/overview",
    { signal },
  );
  return response.data.data;
}
