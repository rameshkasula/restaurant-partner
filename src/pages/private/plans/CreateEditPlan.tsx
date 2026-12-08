import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  IconAlertCircle,
  IconLoader2,
  IconPlus,
  IconPencil,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { useCreatePlan, useUpdatePlan } from "@/hooks/usePlans"
import {
  type Plan,
  PlanBillingCycle,
  PlanStatus,
  PLAN_STATUS_LABELS,
} from "@/api/plans.api"

// ── Schema ───────────────────────────────────────────────────────────────────

const planSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
  name: z.string().min(1, "Plan name is required").max(80),
  description: z.string().min(1, "Description is required").max(250),
  badge: z.string().max(40).optional(),
  price: z.number().min(0, "Must be ≥ 0"),
  currency: z.string().min(1).max(10),
  currencySymbol: z.string().min(1).max(5),
  billingCycle: z.nativeEnum(PlanBillingCycle),
  maxOutlets: z.number().int().min(1).nullable(),
  displayOrder: z.number().int().min(0),
  isRecommended: z.boolean(),
  isPublic: z.boolean(),
  status: z.nativeEnum(PlanStatus),
  features: z
    .array(z.string().min(1))
    .min(1, "At least one feature is required"),
})

type PlanFormData = z.infer<typeof planSchema>

// ── Inline error ─────────────────────────────────────────────────────────────

function InlineError({ error }: { error?: string }) {
  if (!error) return null
  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] text-destructive">
      <IconAlertCircle className="size-3 shrink-0" />
      {error}
    </p>
  )
}

// ── Feature list editor ──────────────────────────────────────────────────────

function FeaturesEditor({
  value,
  onChange,
  error,
}: {
  value: string[]
  onChange: (v: string[]) => void
  error?: string
}) {
  const [draft, setDraft] = useState("")

  const add = () => {
    const trimmed = draft.trim()
    if (!trimmed || value.includes(trimmed)) return
    onChange([...value, trimmed])
    setDraft("")
  }

  const remove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx))
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>Features *</Label>
      <div className="flex gap-2">
        <Input
          placeholder="e.g. QR digital menu"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <IconPlus className="size-3.5" />
        </Button>
      </div>
      {value.length > 0 && (
        <ul className="flex flex-col gap-1.5 rounded-lg border border-border/50 bg-muted/20 p-2">
          {value.map((f, i) => (
            <li
              key={i}
              className="flex items-center justify-between gap-2 rounded-md bg-background px-2.5 py-1.5 text-xs shadow-sm"
            >
              <span className="text-foreground">{f}</span>
              <button
                type="button"
                onClick={() => remove(i)}
                className="text-muted-foreground transition-colors hover:text-destructive"
              >
                <IconX className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <InlineError error={error} />
    </div>
  )
}

// ── Dialog ───────────────────────────────────────────────────────────────────

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  plan?: Plan | null
}

export default function CreateEditPlan({ open, onOpenChange, plan }: Props) {
  const isEdit = !!plan
  const [apiError, setApiError] = useState("")

  const createMutation = useCreatePlan()
  const updateMutation = useUpdatePlan()
  const isPending = createMutation.isPending || updateMutation.isPending

  const getDefaultValues = (p?: Plan | null): PlanFormData => ({
    slug: p?.slug ?? "",
    name: p?.name ?? "",
    description: p?.description ?? "",
    badge: p?.badge ?? "",
    price: p?.price ?? 0,
    currency: p?.currency ?? "INR",
    currencySymbol: p?.currencySymbol ?? "₹",
    billingCycle:
      p?.billingCycle === PlanBillingCycle.YEARLY
        ? PlanBillingCycle.YEARLY
        : PlanBillingCycle.MONTHLY,
    maxOutlets: p?.maxOutlets ?? 1,
    displayOrder: p?.displayOrder ?? 1,
    isRecommended: p?.isRecommended ?? false,
    isPublic: p?.isPublic ?? true,
    status: p?.status ?? PlanStatus.ACTIVE,
    features: p?.features ?? [],
  })

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: getDefaultValues(plan),
  })

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(plan))
      setApiError("")
    }
  }, [open, plan, reset])

  const features = watch("features")
  const isRecommended = watch("isRecommended")
  const isPublic = watch("isPublic")
  const maxOutlets = watch("maxOutlets")

  const onSubmit = async (data: PlanFormData) => {
    setApiError("")
    const payload = {
      ...data,
      badge: data.badge?.trim() || null,
    }
    try {
      if (isEdit && plan) {
        await updateMutation.mutateAsync({
          id: plan._id || plan.id || "",
          data: payload,
        })
        toast.success("Plan updated successfully!")
      } else {
        await createMutation.mutateAsync(payload)
        toast.success("Plan created successfully!")
      }
      onOpenChange(false)
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string | string[] } }
        message?: string
      }
      const rawMsg = e?.response?.data?.message
      const msg = Array.isArray(rawMsg)
        ? rawMsg.join(", ")
        : rawMsg ??
          e?.message ??
          `Failed to ${isEdit ? "update" : "create"} plan.`
      setApiError(msg)
      toast.error(msg)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[580px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? (
              <IconPencil className="size-4 text-primary" />
            ) : (
              <IconPlus className="size-4 text-primary" />
            )}
            {isEdit ? "Edit Plan" : "Create New Plan"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the details of this pricing plan."
              : "Define a new subscription plan visible to customers."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4 py-2"
        >
          {apiError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {apiError}
            </p>
          )}

          {/* Name & Slug */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-name">Plan Name *</Label>
              <Input
                id="plan-name"
                placeholder="e.g. Starter"
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              <InlineError error={errors.name?.message} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-slug">Slug *</Label>
              <Input
                id="plan-slug"
                placeholder="e.g. starter"
                {...register("slug")}
                aria-invalid={!!errors.slug}
              />
              <InlineError error={errors.slug?.message} />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-description">Description *</Label>
            <Input
              id="plan-description"
              placeholder="e.g. Everything a single-outlet restaurant needs to get started."
              {...register("description")}
              aria-invalid={!!errors.description}
            />
            <InlineError error={errors.description?.message} />
          </div>

          {/* Badge & Display Order */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-badge">Badge</Label>
              <Input
                id="plan-badge"
                placeholder="e.g. Launch offer"
                {...register("badge")}
                aria-invalid={!!errors.badge}
              />
              <InlineError error={errors.badge?.message} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-order">Display Order *</Label>
              <Input
                id="plan-order"
                type="number"
                min="0"
                step="1"
                placeholder="1"
                {...register("displayOrder", { valueAsNumber: true })}
                aria-invalid={!!errors.displayOrder}
              />
              <InlineError error={errors.displayOrder?.message} />
            </div>
          </div>

          {/* Price & Billing Cycle */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-price">Price (₹) *</Label>
              <Input
                id="plan-price"
                type="number"
                step="1"
                min="0"
                placeholder="599"
                {...register("price", { valueAsNumber: true })}
                aria-invalid={!!errors.price}
              />
              <InlineError error={errors.price?.message} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-billing-cycle">Billing Cycle *</Label>
              <NativeSelect
                id="plan-billing-cycle"
                {...register("billingCycle")}
                className="h-9 w-full text-sm"
              >
                <NativeSelectOption value={PlanBillingCycle.MONTHLY}>
                  Monthly
                </NativeSelectOption>
                <NativeSelectOption value={PlanBillingCycle.YEARLY}>
                  Yearly
                </NativeSelectOption>
              </NativeSelect>
              <InlineError error={errors.billingCycle?.message} />
            </div>
          </div>

          {/* Max Outlets & Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-outlets">Max Outlets</Label>
              <Input
                id="plan-outlets"
                type="number"
                min="1"
                placeholder="e.g. 1"
                value={maxOutlets ?? ""}
                onChange={(e) =>
                  setValue(
                    "maxOutlets",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                disabled={maxOutlets === null}
              />
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={maxOutlets === null}
                  onChange={(e) =>
                    setValue("maxOutlets", e.target.checked ? null : 1)
                  }
                />
                Unlimited
              </label>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-status">Status *</Label>
              <NativeSelect
                id="plan-status"
                {...register("status")}
                className="h-9 w-full text-sm"
              >
                {Object.values(PlanStatus).map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {PLAN_STATUS_LABELS[s]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <InlineError error={errors.status?.message} />
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5 pr-2">
                <Label
                  htmlFor="plan-recommended"
                  className="cursor-pointer text-xs font-medium"
                >
                  Recommended
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Highlights this card on the pricing page.
                </p>
              </div>
              <Switch
                id="plan-recommended"
                checked={isRecommended}
                onCheckedChange={(v) => setValue("isRecommended", v)}
                size="sm"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5 pr-2">
                <Label
                  htmlFor="plan-public"
                  className="cursor-pointer text-xs font-medium"
                >
                  Publicly Visible
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Show on public /pricing endpoint.
                </p>
              </div>
              <Switch
                id="plan-public"
                checked={isPublic}
                onCheckedChange={(v) => setValue("isPublic", v)}
                size="sm"
              />
            </div>
          </div>

          {/* Features */}
          <FeaturesEditor
            value={features}
            onChange={(v) => setValue("features", v)}
            error={
              errors.features?.message ??
              (errors.features as { [key: number]: { message?: string } })?.[0]
                ?.message
            }
          />

          <DialogFooter className="mt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="gap-1.5">
              {isPending && <IconLoader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
