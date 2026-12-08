import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  plansApi,
  type CreatePlanDto,
  type UpdatePlanDto,
  type PlanStatus,
  type Plan,
  type PublicPricingResponse,
} from "@/api/plans.api"
import { ensureArray } from "@/utils/arrays"

// ── Query Keys ───────────────────────────────────────────────────────────────

export const planKeys = {
  all: ["plans"] as const,
  publicPricing: () => [...planKeys.all, "public-pricing"] as const,
  publicPlan: (slugOrId: string) =>
    [...planKeys.all, "public-plan", slugOrId] as const,
  lists: () => [...planKeys.all, "list"] as const,
  list: (includeDeleted?: boolean) =>
    [...planKeys.lists(), { includeDeleted }] as const,
  detail: (id: string) => [...planKeys.all, "detail", id] as const,
}

// ── Public Pricing Hooks ─────────────────────────────────────────────────────

export function usePublicPricing() {
  return useQuery<PublicPricingResponse>({
    queryKey: planKeys.publicPricing(),
    queryFn: async () => {
      const res = await plansApi.getPublicPricing()
      const plans = Array.isArray(res?.plans)
        ? [...res.plans].sort(
            (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
          )
        : ensureArray<Plan>(res).sort(
            (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
          )
      return {
        meta: res?.meta,
        plans,
      }
    },
    staleTime: 1000 * 60 * 5,
  })
}

export function usePublicPlan(slugOrId: string, enabled = true) {
  return useQuery<Plan>({
    queryKey: planKeys.publicPlan(slugOrId),
    queryFn: () => plansApi.getPublicPlan(slugOrId),
    enabled: enabled && Boolean(slugOrId),
    staleTime: 1000 * 60 * 5,
  })
}

// ── Admin Plans Hooks ────────────────────────────────────────────────────────

export function usePlans(includeDeleted = false, enabled = true) {
  return useQuery<Plan[]>({
    queryKey: planKeys.list(includeDeleted),
    queryFn: async () => {
      const res = await plansApi.list({ includeDeleted, page: 1, limit: 100 })
      const arr = ensureArray<Plan>(res)
      return [...arr].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      )
    },
    enabled,
  })
}

export function useSeedDefaultPlans() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => plansApi.seedDefaults(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
    },
  })
}

export function useCreatePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePlanDto) => plansApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
    },
  })
}

export function useUpdatePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePlanDto }) =>
      plansApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
      queryClient.invalidateQueries({ queryKey: planKeys.detail(variables.id) })
    },
  })
}

export function useUpdatePlanStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PlanStatus }) =>
      plansApi.updateStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
      queryClient.invalidateQueries({ queryKey: planKeys.detail(variables.id) })
    },
  })
}

export function useDeletePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => plansApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
    },
  })
}

export function useRestorePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => plansApi.restore(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all })
    },
  })
}
