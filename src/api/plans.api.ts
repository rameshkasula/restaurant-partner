import axiosInstance from "@/utils/axiosInstance"

// ── Enums ────────────────────────────────────────────────────────────────────

export const PlanBillingCycle = {
  MONTHLY: "monthly",
  YEARLY: "yearly",
} as const
export type PlanBillingCycle =
  (typeof PlanBillingCycle)[keyof typeof PlanBillingCycle]

export const PlanStatus = {
  ACTIVE: "active",
  INACTIVE: "inactive",
} as const
export type PlanStatus = (typeof PlanStatus)[keyof typeof PlanStatus]

export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  [PlanStatus.ACTIVE]: "Active",
  [PlanStatus.INACTIVE]: "Inactive",
}

// ── Interfaces ───────────────────────────────────────────────────────────────

export interface Plan {
  _id: string
  id?: string
  slug: string
  name: string
  description: string
  badge?: string | null
  price: number
  currency: string
  currencySymbol: string
  billingCycle: PlanBillingCycle | string
  isRecommended: boolean
  maxOutlets: number | null // null = unlimited
  displayOrder: number
  isPublic: boolean
  isActive?: boolean
  status: PlanStatus
  features: string[]
  isDeleted: boolean
  createdAt?: string
  updatedAt?: string
}

export interface PricingMeta {
  pricingUnit?: string
  currency?: string
  currencySymbol?: string
  billingCycle?: string
  gstExcluded?: boolean
  [key: string]: unknown
}

export interface PublicPricingResponse {
  meta?: PricingMeta
  plans: Plan[]
}

export interface PaginatedPlansResponse {
  data: Plan[]
  pagination?: {
    total: number
    page: number
    limit: number
    totalPages?: number
  }
}

export interface CreatePlanDto {
  slug: string
  name: string
  description: string
  badge?: string | null
  price: number
  currency?: string
  currencySymbol?: string
  billingCycle?: PlanBillingCycle | string
  isRecommended?: boolean
  maxOutlets?: number | null
  displayOrder?: number
  isPublic?: boolean
  isActive?: boolean
  status?: PlanStatus
  features: string[]
}

export interface UpdatePlanDto {
  slug?: string
  name?: string
  description?: string
  badge?: string | null
  price?: number
  currency?: string
  currencySymbol?: string
  billingCycle?: PlanBillingCycle | string
  isRecommended?: boolean
  maxOutlets?: number | null
  displayOrder?: number
  isPublic?: boolean
  isActive?: boolean
  status?: PlanStatus
  features?: string[]
}

export interface ListPlansParams {
  page?: number
  limit?: number
  includeDeleted?: boolean
}

// ── API ──────────────────────────────────────────────────────────────────────

export const plansApi = {
  // Public Pricing APIs (no auth required)
  getPublicPricing: () =>
    axiosInstance
      .get<PublicPricingResponse>("/pricing")
      .then((r) => r.data),

  getPublicPlan: (slugOrId: string) =>
    axiosInstance
      .get<Plan>(`/pricing/${encodeURIComponent(slugOrId)}`)
      .then((r) => r.data),

  // Plans Management APIs (CRUD + Seed)
  seedDefaults: () =>
    axiosInstance.post("/plans/seed-defaults").then((r) => r.data),

  list: (params?: ListPlansParams | boolean) => {
    const query = new URLSearchParams()
    if (typeof params === "boolean") {
      query.set("includeDeleted", String(params))
      query.set("limit", "100")
    } else {
      if (params?.page !== undefined) query.set("page", String(params.page))
      query.set("limit", String(params?.limit ?? 100))
      query.set("includeDeleted", String(params?.includeDeleted ?? false))
    }
    return axiosInstance
      .get<PaginatedPlansResponse | Plan[]>(`/plans?${query.toString()}`)
      .then((r) => r.data)
  },

  getById: (id: string, includeDeleted = false) =>
    axiosInstance
      .get<Plan>(`/plans/${id}?includeDeleted=${includeDeleted}`)
      .then((r) => r.data),

  create: (data: CreatePlanDto) =>
    axiosInstance.post<Plan>("/plans", data).then((r) => r.data),

  update: (id: string, data: UpdatePlanDto) =>
    axiosInstance.patch<Plan>(`/plans/${id}`, data).then((r) => r.data),

  updateStatus: (id: string, status: PlanStatus) =>
    axiosInstance
      .patch<Plan>(`/plans/${id}/status`, { status })
      .then((r) => r.data),

  delete: (id: string) =>
    axiosInstance.delete(`/plans/${id}`).then((r) => r.data),

  restore: (id: string) =>
    axiosInstance.post<Plan>(`/plans/${id}/restore`).then((r) => r.data),
}
