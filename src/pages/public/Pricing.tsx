import { useState, useEffect, useMemo } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  IconCheck,
  IconX,
  IconMenu2,
  IconSun,
  IconMoon,
  IconRocket,
  IconArrowRight,
  IconShield,
  IconHeadset,
  IconBrandSpeedtest,
  IconDeviceMobile,
  IconMail,
  IconBuildingStore,
  IconChevronDown,
  IconSparkles,
  IconRefresh,
  IconAlertCircle,
} from "@tabler/icons-react"
import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import { APP_PATHS } from "@/router/paths"
import { APP_NAME } from "@/utils/constants"
import { BrandLogo } from "@/components/BrandLogo"
import { usePublicPricing } from "@/hooks/usePlans"
import { type Plan, type PricingMeta } from "@/api/plans.api"

// ═══════════════════════════════════════════════════════════════════════════
// NAVBAR (shared)
// ═══════════════════════════════════════════════════════════════════════════

const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Early Access", href: "/#early-access" },
  { label: "Pricing", href: APP_PATHS.PRICING },
]

function Navbar() {
  const { theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", onScroll)
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark")

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border/40 bg-background/80 shadow-sm backdrop-blur-xl"
          : "bg-transparent"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to={APP_PATHS.HOME}>
          <BrandLogo />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              to={link.href}
              className={cn(
                "text-sm font-medium transition-colors hover:text-foreground",
                link.label === "Pricing"
                  ? "text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {theme === "dark" ? (
              <IconSun className="size-4" />
            ) : (
              <IconMoon className="size-4" />
            )}
          </button>
          <Link to={APP_PATHS.LOGIN}>
            <Button variant="ghost" size="sm" className="cursor-pointer">
              Sign In
            </Button>
          </Link>
          <Link to={APP_PATHS.REQUEST}>
            <Button size="sm" className="cursor-pointer gap-1.5">
              <IconRocket className="size-3.5" />
              Get Early Access
            </Button>
          </Link>
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground"
          >
            {theme === "dark" ? (
              <IconSun className="size-4" />
            ) : (
              <IconMoon className="size-4" />
            )}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-foreground"
          >
            {mobileOpen ? (
              <IconX className="size-5" />
            ) : (
              <IconMenu2 className="size-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border/40 bg-background/95 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1 px-4 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Separator className="my-3 border-border/40" />
            <Link to={APP_PATHS.LOGIN} onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full cursor-pointer">
                Sign In
              </Button>
            </Link>
            <Link
              to={APP_PATHS.REQUEST}
              onClick={() => setMobileOpen(false)}
              className="mt-2 block"
            >
              <Button className="w-full cursor-pointer gap-1.5">
                <IconRocket className="size-3.5" />
                Get Early Access
              </Button>
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

function formatBillingCycleSuffix(billingCycle?: string) {
  switch (billingCycle?.toLowerCase()) {
    case "yearly":
    case "annual":
      return "/yr"
    case "quarterly":
      return "/qtr"
    case "monthly":
    default:
      return "/mo"
  }
}

function formatOutletsLabel(maxOutlets: number | null | undefined) {
  if (maxOutlets === null || maxOutlets === undefined) return "Unlimited outlets"
  if (maxOutlets === 1) return "1 outlet"
  return `Up to ${maxOutlets} outlets`
}

function formatPlanPrice(plan: Plan) {
  const symbol = plan.currencySymbol || "₹"
  return `${symbol}${plan.price.toLocaleString("en-IN")}`
}

// ═══════════════════════════════════════════════════════════════════════════
// HERO
// ═══════════════════════════════════════════════════════════════════════════

function PricingHero({
  meta,
  availableCycles,
  selectedCycle,
  setSelectedCycle,
}: {
  meta?: PricingMeta
  availableCycles: string[]
  selectedCycle: string
  setSelectedCycle: (cycle: string) => void
}) {
  const pricingUnit =
    meta?.pricingUnit || "Per restaurant outlet, excluding GST"

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-muted/20 to-background px-4 pt-32 pb-16 sm:px-6 lg:px-8">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full opacity-20 dark:opacity-10"
        style={{
          background:
            "radial-gradient(circle, var(--color-primary) 0%, transparent 70%)",
          filter: "blur(80px)",
        }}
      />

      <div className="relative mx-auto max-w-4xl text-center">
        <Badge
          variant="outline"
          className="mb-5 gap-1.5 border-primary/20 bg-background/50 px-3.5 py-1.5 text-xs font-semibold text-primary"
        >
          <IconSparkles className="size-3.5 animate-pulse text-primary" />
          Simple & Transparent Pricing
        </Badge>

        <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl md:text-7xl">
          Plans That{" "}
          <span className="bg-gradient-to-r from-primary via-rose-500 to-orange-500 bg-clip-text text-transparent">
            Grow With You
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
          Launch pricing built for modern restaurants. No hidden setup fees —
          upgrade anytime as your outlets grow.
        </p>

        {/* Billing cycle switcher (shown only when API returns multiple billing cycles) */}
        {availableCycles.length > 1 ? (
          <div className="mt-8 inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/50 p-1 shadow-sm backdrop-blur-xs">
            {availableCycles.map((cycle) => {
              const isSelected = selectedCycle === cycle
              const label = cycle.charAt(0).toUpperCase() + cycle.slice(1)
              return (
                <button
                  key={cycle}
                  onClick={() => setSelectedCycle(cycle)}
                  className={cn(
                    "cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200",
                    isSelected
                      ? "bg-background font-bold text-foreground shadow-xs ring-1 ring-border/20"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground shadow-xs backdrop-blur-xs">
            <IconBuildingStore className="size-4 text-primary" />
            <span>{pricingUnit}</span>
          </div>
        )}
      </div>
    </section>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// PLAN CARDS
// ═══════════════════════════════════════════════════════════════════════════

function PlanCardsSkeleton() {
  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl items-stretch gap-8 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card
            key={i}
            className="flex flex-col justify-between border border-border/80 bg-card/75 p-6"
          >
            <div className="space-y-4">
              <div className="h-4 w-20 animate-pulse rounded bg-muted" />
              <div className="h-8 w-36 animate-pulse rounded bg-muted" />
              <div className="h-10 w-full animate-pulse rounded bg-muted/70" />
              <div className="h-12 w-32 animate-pulse rounded bg-muted" />
              <Separator className="my-4 border-border/40" />
              <div className="space-y-3">
                {[0, 1, 2, 3, 4].map((j) => (
                  <div
                    key={j}
                    className="h-4 w-full animate-pulse rounded bg-muted/60"
                  />
                ))}
              </div>
            </div>
            <div className="mt-8 h-11 w-full animate-pulse rounded-lg bg-muted" />
          </Card>
        ))}
      </div>
    </section>
  )
}

function PlanCards({
  plans,
  meta,
  isLoading,
  isError,
  onRetry,
}: {
  plans: Plan[]
  meta?: PricingMeta
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}) {
  if (isLoading) {
    return <PlanCardsSkeleton />
  }

  if (isError) {
    return (
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg">
          <Card className="border-destructive/30 bg-card/80 text-center">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
              <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <IconAlertCircle className="size-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Unable to load pricing plans
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We couldn&apos;t fetch the latest pricing right now. Please
                  try again in a moment.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={onRetry}
                className="cursor-pointer gap-2"
              >
                <IconRefresh className="size-4" />
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    )
  }

  if (plans.length === 0) {
    return (
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg text-center">
          <Card className="border-border/80 bg-card/80">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
              <IconBuildingStore className="size-10 text-muted-foreground/50" />
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Pricing plans are being updated
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Reach out to our team for current launch offers and early
                  access pricing.
                </p>
              </div>
              <Link to={APP_PATHS.REQUEST}>
                <Button className="cursor-pointer gap-1.5">
                  <IconRocket className="size-4" />
                  Get Early Access
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    )
  }

  const gridColsClass =
    plans.length === 1
      ? "max-w-md lg:grid-cols-1"
      : plans.length === 2
        ? "max-w-4xl lg:grid-cols-2"
        : "max-w-6xl lg:grid-cols-3"

  const pricingUnit =
    meta?.pricingUnit || "Per restaurant outlet, excluding GST"

  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-8">
      <div
        className={cn(
          "mx-auto grid items-stretch gap-8",
          gridColsClass
        )}
      >
        {plans.map((plan) => {
          const isHighlighted = Boolean(plan.isRecommended)
          const badgeText =
            plan.badge || (isHighlighted ? "Recommended" : null)
          const ctaHref = `${APP_PATHS.REQUEST}?plan=${encodeURIComponent(plan.slug)}`

          return (
            <Card
              key={plan._id || plan.id || plan.slug}
              className={cn(
                "relative flex flex-col justify-between overflow-visible border border-border/80 bg-card/75 backdrop-blur-xs transition-all duration-300 hover:-translate-y-2",
                isHighlighted
                  ? "z-10 border-transparent shadow-2xl ring-2 shadow-primary/15 ring-primary lg:scale-105"
                  : "hover:border-border-foreground/30 hover:shadow-xl hover:shadow-border/40"
              )}
            >
              {badgeText && (
                <div className="absolute -top-4 left-1/2 z-20 -translate-x-1/2">
                  <Badge
                    className={cn(
                      "gap-1.5 px-4 py-1 text-xs font-black tracking-wider uppercase whitespace-nowrap",
                      isHighlighted
                        ? "border-none bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                        : "border border-primary/25 bg-background text-primary shadow-sm"
                    )}
                  >
                    {badgeText}
                  </Badge>
                </div>
              )}

              <div>
                <CardHeader className="pt-8 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-xs font-bold tracking-wider uppercase",
                        isHighlighted
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                    >
                      {plan.slug || plan.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      <IconBuildingStore className="size-3 text-primary" />
                      {formatOutletsLabel(plan.maxOutlets)}
                    </span>
                  </div>

                  <CardTitle className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">
                    {plan.name}
                  </CardTitle>

                  <CardDescription className="mt-2 min-h-[40px] text-sm leading-relaxed">
                    {plan.description}
                  </CardDescription>

                  {/* Price */}
                  <div className="mt-5 flex flex-col gap-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-5xl font-black tracking-tight text-foreground">
                        {formatPlanPrice(plan)}
                      </span>
                      <span className="text-sm font-medium text-muted-foreground">
                        {formatBillingCycleSuffix(plan.billingCycle)}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {pricingUnit}
                    </span>
                  </div>
                </CardHeader>

                <Separator className="mx-6 border-border/40" />

                <CardContent className="py-6">
                  <ul className="flex flex-col gap-3.5">
                    {plan.features.map((feature, idx) => (
                      <li
                        key={`${plan.slug}-feat-${idx}`}
                        className="flex items-start gap-3"
                      >
                        <div className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20">
                          <IconCheck className="size-3.5" stroke={3} />
                        </div>
                        <span className="text-sm leading-tight font-medium text-foreground">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <CardFooter className="pt-4 pb-8">
                <Link to={ctaHref} className="w-full">
                  <Button
                    variant={isHighlighted ? "default" : "outline"}
                    className={cn(
                      "h-11 w-full cursor-pointer gap-1.5 text-sm font-bold transition-all duration-300",
                      isHighlighted
                        ? "border-none bg-gradient-to-r from-primary to-rose-600 text-white shadow-lg shadow-primary/20 hover:from-primary/90 hover:to-rose-600/90"
                        : "hover:border-foreground/30 hover:bg-muted"
                    )}
                  >
                    <IconRocket className="size-4" />
                    Get Started with {plan.name}
                    <IconArrowRight className="size-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          )
        })}
      </div>

      <p className="mx-auto mt-12 max-w-xl rounded-full border border-border/40 bg-muted/30 px-5 py-2.5 text-center text-xs text-muted-foreground">
        {pricingUnit} · Cancel anytime · No setup fees · Switch plans as you
        grow
      </p>
    </section>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON TABLE (dynamic from API plans)
// ═══════════════════════════════════════════════════════════════════════════

function renderCell(value: boolean | string) {
  if (typeof value === "string") {
    return (
      <span className="text-sm font-semibold text-foreground">{value}</span>
    )
  }
  return value ? (
    <div className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20">
      <IconCheck className="size-4" stroke={3} />
    </div>
  ) : (
    <div className="inline-flex size-6 items-center justify-center rounded-full bg-muted/40 text-muted-foreground/20">
      <IconX className="size-3.5" stroke={1.5} />
    </div>
  )
}

function ComparisonTable({ plans }: { plans: Plan[] }) {
  const uniqueFeatures = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const plan of plans) {
      for (const feat of plan.features) {
        const key = feat.trim().toLowerCase()
        if (!key || seen.has(key)) continue
        seen.add(key)
        list.push(feat.trim())
      }
    }
    return list
  }, [plans])

  if (plans.length === 0) return null

  return (
    <section className="relative overflow-hidden bg-muted/10 px-4 py-24 sm:px-6 lg:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_70%_120%,rgba(199,0,54,0.04),transparent)]" />
      <div className="mx-auto max-w-5xl">
        <div className="mb-14 text-center">
          <Badge
            variant="outline"
            className="mb-4 border-primary/20 bg-background/50 text-primary"
          >
            Full Feature Breakdown
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            See What&apos;s Included
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            A side-by-side breakdown of every feature across all plans.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/40 shadow-xl backdrop-blur-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40">
                  <th className="px-6 py-5 text-left text-sm font-bold tracking-wide text-foreground">
                    Feature
                  </th>
                  {plans.map((plan) => (
                    <th
                      key={plan._id || plan.slug}
                      className={cn(
                        "relative w-[180px] px-6 py-5 text-center text-sm font-bold tracking-wide",
                        plan.isRecommended
                          ? "border-x border-primary/10 bg-primary/3 text-primary dark:bg-primary/5"
                          : "text-foreground"
                      )}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <span>{plan.name}</span>
                        <span className="text-xs font-medium text-muted-foreground">
                          {formatPlanPrice(plan)}
                          {formatBillingCycleSuffix(plan.billingCycle)}
                        </span>
                      </div>
                      {plan.isRecommended && (
                        <span className="absolute top-1.5 right-2 rounded-full bg-primary px-2 py-0.5 text-[8px] font-black tracking-widest text-primary-foreground uppercase shadow-xs">
                          POPULAR
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                <tr className="transition-colors hover:bg-muted/30">
                  <td className="px-6 py-4 text-sm font-semibold text-foreground">
                    Outlets Included
                  </td>
                  {plans.map((plan) => (
                    <td
                      key={`${plan.slug}-outlets`}
                      className={cn(
                        "px-6 py-4 text-center",
                        plan.isRecommended &&
                          "border-x border-primary/10 bg-primary/3 dark:bg-primary/5"
                      )}
                    >
                      {renderCell(formatOutletsLabel(plan.maxOutlets))}
                    </td>
                  ))}
                </tr>
                {uniqueFeatures.map((feature) => (
                  <tr
                    key={feature}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-6 py-4 text-sm font-semibold text-foreground">
                      {feature}
                    </td>
                    {plans.map((plan) => {
                      const hasFeature = plan.features.some(
                        (f) =>
                          f.trim().toLowerCase() === feature.toLowerCase()
                      )
                      return (
                        <td
                          key={`${plan.slug}-${feature}`}
                          className={cn(
                            "px-6 py-4 text-center",
                            plan.isRecommended &&
                              "border-x border-primary/10 bg-primary/3 dark:bg-primary/5"
                          )}
                        >
                          {renderCell(hasFeature)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// TRUST BAR
// ═══════════════════════════════════════════════════════════════════════════

const TRUST_ITEMS = [
  { icon: IconBrandSpeedtest, label: "99.9% Uptime SLA" },
  { icon: IconShield, label: "Secure Cloud Platform" },
  { icon: IconHeadset, label: "24/7 Founder Support" },
  { icon: IconDeviceMobile, label: "Works on Any Device" },
]

function TrustBar() {
  return (
    <div className="border-y border-border/40 bg-muted/10 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {TRUST_ITEMS.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center justify-center gap-3 text-center transition-transform duration-300 hover:scale-105 sm:flex-row sm:text-left"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs dark:bg-primary/25">
                <Icon className="size-5" stroke={2} />
              </div>
              <span className="text-sm font-semibold tracking-tight text-foreground">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// FAQ
// ═══════════════════════════════════════════════════════════════════════════

const FAQS = [
  {
    q: "Are prices per outlet or per brand?",
    a: "Prices are per restaurant outlet, excluding applicable GST. As you add more outlets, you can upgrade to our Growth or Business plan for seamless multi-outlet management.",
  },
  {
    q: "Can I switch plans later?",
    a: "Yes, you can upgrade or downgrade at any time. When upgrading, we prorate the difference. When downgrading, the change takes effect at the end of your billing cycle.",
  },
  {
    q: "What happens if I exceed my plan limits?",
    a: "We'll notify you before any disruption. You won't be cut off suddenly — we'll work with you to find the right plan upgrade.",
  },
  {
    q: "Are there any setup or onboarding fees?",
    a: "No! All launch plans include zero setup fees, instant QR menu setup, and guided onboarding so your staff can start taking orders right away.",
  },
  {
    q: "Do you offer custom plans for large chains or franchises?",
    a: "Yes! If you operate a large restaurant chain, franchise, or cloud kitchen group and need custom integrations, white-labelling, or volume pricing, reach out to our team directly.",
  },
]

function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/10 px-4 py-24 sm:px-6 lg:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_25%,rgba(199,0,54,0.03),transparent)]" />
      <div className="mx-auto max-w-4xl">
        <div className="mb-14 text-center">
          <Badge
            variant="outline"
            className="mb-4 border-primary/20 bg-background/50 text-primary"
          >
            FAQ
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-base text-muted-foreground md:text-lg">
            Can&apos;t find your answer?{" "}
            <Link
              to={APP_PATHS.REQUEST}
              className="font-semibold text-primary transition-colors hover:text-rose-500 hover:underline"
            >
              Get in touch with us
            </Link>
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {FAQS.map(({ q, a }, i) => {
            const isOpen = openIdx === i
            return (
              <div
                key={i}
                className={cn(
                  "overflow-hidden rounded-2xl border bg-card/60 backdrop-blur-xs transition-all duration-300",
                  isOpen
                    ? "border-primary/30 shadow-md ring-1 ring-primary/10"
                    : "hover:border-border-foreground/30 border-border/60 hover:shadow-xs"
                )}
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors duration-200"
                >
                  <span className="text-base leading-snug font-bold text-foreground">
                    {q}
                  </span>
                  <div
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-all duration-300",
                      isOpen && "rotate-180 bg-primary/10 text-primary"
                    )}
                  >
                    <IconChevronDown className="size-4" />
                  </div>
                </button>
                <div
                  className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "pointer-events-none grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-border/40 bg-muted/10 px-6 py-5 text-sm leading-relaxed text-muted-foreground">
                      {a}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOMIZE CTA
// ═══════════════════════════════════════════════════════════════════════════

function CustomizeCTA() {
  return (
    <section className="relative overflow-hidden px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Card className="relative overflow-hidden rounded-3xl border-none bg-[#120004] text-white shadow-2xl shadow-primary/5">
          {/* Accent light beams */}
          <div className="pointer-events-none absolute top-0 right-0 -mt-16 -mr-16 size-80 rounded-full bg-primary/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 -mb-16 -ml-16 size-80 rounded-full bg-orange-600/10 blur-3xl" />

          <CardContent className="relative z-10 flex flex-col items-center px-8 py-14 text-center sm:px-12">
            <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-white/10 shadow-inner backdrop-blur-md">
              <IconBuildingStore className="size-8 text-primary" stroke={1.5} />
            </div>

            <Badge
              variant="outline"
              className="mb-4 border-primary/30 bg-primary/5 px-3.5 py-1 text-xs font-bold tracking-widest text-primary uppercase"
            >
              Enterprise Solution
            </Badge>

            <h2 className="max-w-xl text-3xl font-black tracking-tight text-white sm:text-4xl">
              Running a large chain or franchise?
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg">
              We design custom onboarding, multi-brand consolidation, offline
              POS integrations, and custom SLA-backed hosting for large-scale
              operators.
            </p>

            <div className="mt-8 flex w-full flex-wrap justify-center gap-4 sm:w-auto">
              <Link to={APP_PATHS.REQUEST} className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="h-12 w-full cursor-pointer gap-2 bg-white px-8 font-bold text-[#120004] shadow-lg hover:bg-neutral-100 sm:w-auto"
                >
                  <IconMail className="size-4" />
                  Contact Sales Team
                </Button>
              </Link>
              <Link to={APP_PATHS.REQUEST} className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full cursor-pointer gap-2 border-white/20 px-8 font-bold text-white hover:bg-white/10 sm:w-auto"
                >
                  <IconRocket className="size-4" />
                  Get Early Access
                </Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-neutral-400">
              {[
                "Custom onboarding & training",
                "SLA-backed support",
                "Dedicated staging sandbox",
              ].map((t) => (
                <span key={t} className="flex items-center gap-1.5 font-medium">
                  <IconCheck
                    className="size-4 shrink-0 text-primary"
                    stroke={3}
                  />
                  {t}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// FOOTER (minimal)
// ═══════════════════════════════════════════════════════════════════════════

function Footer() {
  return (
    <footer className="border-t border-border bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <Link to={APP_PATHS.HOME}>
            <BrandLogo />
          </Link>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <Link
              to={APP_PATHS.PRIVACY_POLICY}
              className="transition-colors hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              to={APP_PATHS.TERMS_OF_SERVICE}
              className="transition-colors hover:text-foreground"
            >
              Terms
            </Link>
            <Link
              to={APP_PATHS.REQUEST}
              className="transition-colors hover:text-foreground"
            >
              Contact
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// PAGE EXPORT
// ═══════════════════════════════════════════════════════════════════════════

export default function PricingPage() {
  const { data, isLoading, isError, refetch } = usePublicPricing()

  const allPlans = data?.plans ?? []
  const meta = data?.meta

  const availableCycles = useMemo(() => {
    const cycles = Array.from(
      new Set(
        allPlans
          .map((p) => p.billingCycle?.toLowerCase())
          .filter((c): c is string => Boolean(c))
      )
    )
    return cycles
  }, [allPlans])

  const [selectedCycle, setSelectedCycle] = useState<string>("monthly")

  const activeCycle = availableCycles.includes(selectedCycle)
    ? selectedCycle
    : availableCycles[0] || "monthly"

  const visiblePlans = useMemo(() => {
    if (availableCycles.length <= 1) return allPlans
    return allPlans.filter(
      (p) => (p.billingCycle?.toLowerCase() || "monthly") === activeCycle
    )
  }, [allPlans, availableCycles.length, activeCycle])

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <PricingHero
          meta={meta}
          availableCycles={availableCycles}
          selectedCycle={activeCycle}
          setSelectedCycle={setSelectedCycle}
        />
        <PlanCards
          plans={visiblePlans}
          meta={meta}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => refetch()}
        />
        <TrustBar />
        <ComparisonTable plans={visiblePlans} />
        <FAQ />
        <CustomizeCTA />
      </main>
      <Footer />
    </div>
  )
}
