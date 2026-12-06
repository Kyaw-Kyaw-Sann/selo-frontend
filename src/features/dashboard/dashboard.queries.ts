import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { sessionQueryKey } from '../auth/auth.queries'
import type { AuthUser } from '../auth/auth.types'
import { getDashboardOverview } from './dashboard.api'

export function useDashboardQuery(user: AuthUser | null | undefined) {
  const queryClient = useQueryClient()
  return useQuery({
    // Keep each account's overview in a separate cache entry.
    queryKey: ['dashboard', 'overview', user?.id, user?.role],
    enabled: Boolean(user),
    staleTime: 0,
    queryFn: async ({ signal }) => {
      try {
        return await getDashboardOverview(signal)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await queryClient.cancelQueries({ queryKey: sessionQueryKey })
          queryClient.setQueryData(sessionQueryKey, null)
        }
        throw error
      }
    },
  })
}
