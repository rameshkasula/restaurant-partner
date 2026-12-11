import { useEffect, useMemo, useState } from "react"
import { Navigate } from "react-router-dom"
import { toast } from "sonner"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconBuildingStore,
  IconReceiptTax,
  IconShieldLock,
  IconPalette,
  IconDeviceFloppy,
  IconLoader2,
  IconSun,
  IconMoon,
  IconDeviceDesktop,
  IconQrcode,
  IconBell,
  IconPrinter,
  IconLayoutList,
  IconUser,
  IconKey,
  IconEye,
  IconEyeOff,
  IconCheck,
  IconMapPin,
  IconExternalLink,
  IconCopy,
  IconTable,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"
import { MenuQRPoster } from "@/components/MenuQRPoster"
import { TableQRPoster } from "@/components/TableQRPoster"
import { env } from "@/utils/env"
import { useNavigation } from "@/hooks/useNavigation"
import { useCurrentUserProfile } from "@/hooks/useCurrentUserProfile"
import { useOutlet, useOutlets, useUpdateOutlet } from "@/hooks/useOutlets"
import { useUpdateUser } from "@/hooks/useUsers"
import { ROLES } from "@/utils/permissions"
import { APP_PATHS } from "@/router/paths"
import { USER_ROLE_LABELS, type UserRole } from "@/api/users.api"
import { type Outlet } from "@/api/outlets.api"
import { ensureArray } from "@/utils/arrays"

// ── Constants ────────────────────────────────────────────────────────────────

const ALLOWED_SETTINGS_ROLES: readonly string[] = [
  ROLES.RESTAURANT_OWNER,
  ROLES.MANAGER,
]

const PREFS_STORAGE_KEY = "smartbills_partner_preferences"
const TABLE_QR_STORAGE_PREFIX = "smartbills_table_qr_config_"

interface TableQrConfig {
  enabled: boolean
  tableCount: number
}

function loadTableQrConfig(outletId: string): TableQrConfig {
  if (!outletId) return { enabled: false, tableCount: 5 }
  try {
    const raw = localStorage.getItem(`${TABLE_QR_STORAGE_PREFIX}${outletId}`)
    if (!raw) return { enabled: false, tableCount: 5 }
    const parsed = JSON.parse(raw)
    return {
      enabled: Boolean(parsed?.enabled),
      tableCount: Math.max(1, Math.min(100, Number(parsed?.tableCount) || 5)),
    }
  } catch {
    return { enabled: false, tableCount: 5 }
  }
}

interface OperationalPreferences {
  orderSoundAlerts: boolean
  autoPrintKot: boolean
  compactOrderCards: boolean
}

const DEFAULT_PREFS: OperationalPreferences = {
  orderSoundAlerts: true,
  autoPrintKot: false,
  compactOrderCards: false,
}

function loadPreferences(): OperationalPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PREFS
  }
}

function getOrgId(outlet: Outlet): string | null {
  if (!outlet.organizationId) return null
  if (typeof outlet.organizationId === "string") return outlet.organizationId
  return outlet.organizationId._id || outlet.organizationId.id || null
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { userRole, navItems } = useNavigation()
  const profile = useCurrentUserProfile()
  const { theme, setTheme } = useTheme()

  // Strict role guard: only RESTAURANT_OWNER and MANAGER may access Settings
  const isAuthorized = !!userRole && ALLOWED_SETTINGS_ROLES.includes(userRole)
  const isOwner = userRole === ROLES.RESTAURANT_OWNER

  // Fetch outlets for Restaurant Owners (to allow switching outlets) or single outlet for Managers
  const { data: rawOutlets = [], isLoading: outletsLoading } = useOutlets(
    isAuthorized && isOwner
  )

  const orgOutlets = useMemo(() => {
    const list = ensureArray<Outlet>(rawOutlets).filter((o) => !o.isDeleted)
    if (!profile?.organizationId) return list
    const filtered = list.filter((o) => getOrgId(o) === profile.organizationId)
    return filtered.length > 0 ? filtered : list
  }, [rawOutlets, profile?.organizationId])

  const [selectedOutletId, setSelectedOutletId] = useState<string>("")

  // Resolve active outlet ID
  const effectiveOutletId = useMemo(() => {
    if (selectedOutletId) return selectedOutletId
    if (profile?.outletId) return profile.outletId
    if (orgOutlets.length > 0) return orgOutlets[0]._id || orgOutlets[0].id || ""
    return ""
  }, [selectedOutletId, profile?.outletId, orgOutlets])

  const { data: activeOutlet, isLoading: outletLoading } = useOutlet(
    effectiveOutletId || null,
    isAuthorized && Boolean(effectiveOutletId)
  )

  const updateOutletMutation = useUpdateOutlet()
  const updateUserMutation = useUpdateUser()

  // ── Outlet Profile Form State ─────────────────────────────────────────────
  const [outletName, setOutletName] = useState("")
  const [outletAddress, setOutletAddress] = useState("")
  const [isCustomerApp, setIsCustomerApp] = useState(false)

  // ── Tax & Billing Form State ──────────────────────────────────────────────
  const [gstin, setGstin] = useState("")
  const [pan, setPan] = useState("")
  const [isTaxRequired, setIsTaxRequired] = useState(false)
  const [taxPercentage, setTaxPercentage] = useState<string>("5")

  useEffect(() => {
    if (!activeOutlet) return
    setOutletName(activeOutlet.name ?? "")
    setOutletAddress(activeOutlet.address ?? "")
    setIsCustomerApp(Boolean(activeOutlet.isCustomerapp))
    setGstin(activeOutlet.gstin ?? "")
    setPan(activeOutlet.pan ?? "")
    setIsTaxRequired(Boolean(activeOutlet.isTaxRequired))
    setTaxPercentage(
      activeOutlet.taxPercentage !== undefined &&
        activeOutlet.taxPercentage !== null
        ? String(activeOutlet.taxPercentage)
        : "5"
    )
  }, [activeOutlet])

  // ── Password Form State ───────────────────────────────────────────────────
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // ── Preferences State ─────────────────────────────────────────────────────
  const [prefs, setPrefs] = useState<OperationalPreferences>(loadPreferences)
  const [copiedMenuUrl, setCopiedMenuUrl] = useState(false)

  // ── Table-Wise QR State (persisted per outlet) ────────────────────────────
  const [tableWiseEnabled, setTableWiseEnabled] = useState(false)
  const [tableCountInput, setTableCountInput] = useState("5")
  const [generatedTableCount, setGeneratedTableCount] = useState(5)

  useEffect(() => {
    const cfg = loadTableQrConfig(effectiveOutletId)
    setTableWiseEnabled(cfg.enabled)
    setTableCountInput(String(cfg.tableCount))
    setGeneratedTableCount(cfg.tableCount)
  }, [effectiveOutletId])

  const persistTableQrConfig = (enabled: boolean, tableCount: number) => {
    if (!effectiveOutletId) return
    try {
      localStorage.setItem(
        `${TABLE_QR_STORAGE_PREFIX}${effectiveOutletId}`,
        JSON.stringify({ enabled, tableCount })
      )
    } catch {
      // Ignore storage errors
    }
  }

  // Redirect unauthorized roles immediately
  if (!isAuthorized) {
    const fallbackPath = navItems[0]?.path || APP_PATHS.HOME
    return <Navigate to={fallbackPath} replace />
  }

  const customerBaseUrl = env.CUSTOMER_APP_URL.replace(/\/$/, "")

  const menuQrUrl = effectiveOutletId
    ? `${customerBaseUrl}/menuitems?outletId=${encodeURIComponent(effectiveOutletId)}`
    : ""

  const getTableQrUrl = (tableNumber: number) =>
    effectiveOutletId
      ? `${customerBaseUrl}/menuitems/${tableNumber}?outletId=${encodeURIComponent(effectiveOutletId)}`
      : ""

  const handleToggleTableWise = (enabled: boolean) => {
    setTableWiseEnabled(enabled)
    persistTableQrConfig(enabled, generatedTableCount)
    toast.success(
      enabled
        ? "Table-wise ordering QR generation enabled."
        : "Table-wise ordering QR generation disabled."
    )
  }

  const handleGenerateTableQrs = (countOverride?: number) => {
    const parsed = countOverride ?? parseInt(tableCountInput, 10)
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 100) {
      toast.error("Please enter a valid number of tables between 1 and 100.")
      return
    }
    setTableCountInput(String(parsed))
    setGeneratedTableCount(parsed)
    persistTableQrConfig(tableWiseEnabled, parsed)
    toast.success(
      `Generated ${parsed} table QR ${parsed === 1 ? "code" : "codes"}.`
    )
  }

  const handleCopyMenuUrl = async () => {
    if (!menuQrUrl) return
    try {
      await navigator.clipboard.writeText(menuQrUrl)
      setCopiedMenuUrl(true)
      toast.success("Menu URL copied to clipboard!")
      setTimeout(() => setCopiedMenuUrl(false), 2000)
    } catch {
      toast.error("Failed to copy menu URL.")
    }
  }

  const roleLabel =
    USER_ROLE_LABELS[userRole as UserRole] ||
    userRole.replace(/_/g, " ")

  const isLoadingOutletData = outletsLoading || outletLoading

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSaveOutletProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!effectiveOutletId) {
      toast.error("No outlet selected to update.")
      return
    }
    if (!outletName.trim()) {
      toast.error("Outlet name is required.")
      return
    }
    try {
      await updateOutletMutation.mutateAsync({
        id: effectiveOutletId,
        data: {
          name: outletName.trim(),
          address: outletAddress.trim(),
          isCustomerapp: isCustomerApp,
        },
      })
      toast.success("Outlet profile updated successfully.")
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (err as { message?: string })?.message ||
        "Failed to update outlet profile."
      toast.error(msg)
    }
  }

  const handleSaveTaxSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!effectiveOutletId) {
      toast.error("No outlet selected to update.")
      return
    }
    const parsedTax = Number(taxPercentage)
    if (isTaxRequired && (Number.isNaN(parsedTax) || parsedTax < 0 || parsedTax > 100)) {
      toast.error("Tax percentage must be between 0 and 100.")
      return
    }
    try {
      await updateOutletMutation.mutateAsync({
        id: effectiveOutletId,
        data: {
          gstin: gstin.trim().toUpperCase() || null,
          pan: pan.trim().toUpperCase() || null,
          isTaxRequired,
          taxPercentage: isTaxRequired ? parsedTax : 0,
        },
      })
      toast.success("Tax & billing settings saved.")
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (err as { message?: string })?.message ||
        "Failed to update tax settings."
      toast.error(msg)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile?.id) {
      toast.error("Unable to resolve your user account ID. Please re-login.")
      return
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.")
      return
    }
    try {
      await updateUserMutation.mutateAsync({
        id: profile.id,
        payload: { password: newPassword },
      })
      setNewPassword("")
      setConfirmPassword("")
      toast.success("Password updated successfully.")
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ||
        (err as { message?: string })?.message ||
        "Failed to update password."
      toast.error(msg)
    }
  }

  const updatePref = <K extends keyof OperationalPreferences>(
    key: K,
    value: OperationalPreferences[K]
  ) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
    toast.success("Preference saved.")
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Settings
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/5 text-[10px] font-semibold tracking-wide text-primary uppercase"
            >
              {roleLabel}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Configure your restaurant outlet profile, tax &amp; billing details,
            account security, and workspace preferences.
          </p>
        </div>

        {/* Outlet Switcher (for Restaurant Owners with multiple outlets) */}
        {isOwner && orgOutlets.length > 1 && (
          <div className="flex items-center gap-2">
            <Label
              htmlFor="settings-outlet-select"
              className="text-xs whitespace-nowrap text-muted-foreground"
            >
              Outlet:
            </Label>
            <NativeSelect
              id="settings-outlet-select"
              value={effectiveOutletId}
              onChange={(e) => setSelectedOutletId(e.target.value)}
              className="h-9 min-w-[200px] text-xs"
            >
              {orgOutlets.map((o) => {
                const id = o._id || o.id || ""
                return (
                  <NativeSelectOption key={id} value={id}>
                    {o.name}
                  </NativeSelectOption>
                )
              })}
            </NativeSelect>
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <Tabs defaultValue="outlet" className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-lg bg-muted/60 p-1 sm:w-fit">
          <TabsTrigger value="outlet" className="gap-1.5 rounded-md px-3 py-1.5">
            <IconBuildingStore className="size-3.5" />
            Outlet Profile
          </TabsTrigger>
          <TabsTrigger
            value="menu-qr"
            className="gap-1.5 rounded-md px-3 py-1.5"
          >
            <IconQrcode className="size-3.5" />
            Menu QR
          </TabsTrigger>
          <TabsTrigger value="tax" className="gap-1.5 rounded-md px-3 py-1.5">
            <IconReceiptTax className="size-3.5" />
            Tax &amp; Billing
          </TabsTrigger>
          <TabsTrigger value="account" className="gap-1.5 rounded-md px-3 py-1.5">
            <IconShieldLock className="size-3.5" />
            Account &amp; Security
          </TabsTrigger>
          <TabsTrigger
            value="preferences"
            className="gap-1.5 rounded-md px-3 py-1.5"
          >
            <IconPalette className="size-3.5" />
            Preferences
          </TabsTrigger>
        </TabsList>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: OUTLET PROFILE                                               */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="outlet" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <IconBuildingStore className="size-4 text-primary" />
                    Outlet Information
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Update your restaurant outlet details and customer ordering
                    availability.
                  </CardDescription>
                </div>
                {activeOutlet?.status && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "capitalize",
                      activeOutlet.status.toLowerCase() === "active"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                        : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                    )}
                  >
                    {activeOutlet.status}
                  </Badge>
                )}
              </div>
            </CardHeader>

            {isLoadingOutletData ? (
              <CardContent className="flex items-center justify-center py-12">
                <IconLoader2 className="size-6 animate-spin text-muted-foreground" />
              </CardContent>
            ) : !effectiveOutletId ? (
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No outlet is currently linked to your account. Contact platform
                support to assign an outlet.
              </CardContent>
            ) : (
              <form onSubmit={handleSaveOutletProfile}>
                <CardContent className="flex flex-col gap-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="settings-outlet-name">Outlet Name *</Label>
                      <Input
                        id="settings-outlet-name"
                        placeholder="e.g. Spice Garden - Indiranagar"
                        value={outletName}
                        onChange={(e) => setOutletName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="settings-outlet-address">
                        Outlet Address
                      </Label>
                      <div className="relative">
                        <IconMapPin className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="settings-outlet-address"
                          className="pl-8"
                          placeholder="Full street address, city & pincode"
                          value={outletAddress}
                          onChange={(e) => setOutletAddress(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Customer App / QR Menu Toggle */}
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <IconQrcode className="size-4.5" />
                      </div>
                      <div className="space-y-0.5">
                        <Label
                          htmlFor="settings-customer-app"
                          className="cursor-pointer text-sm font-semibold"
                        >
                          Customer QR Menu &amp; Table Ordering
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Allow dine-in guests to scan table QR codes to browse
                          your digital menu and place orders directly.
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="settings-customer-app"
                      checked={isCustomerApp}
                      onCheckedChange={setIsCustomerApp}
                    />
                  </div>
                </CardContent>

                <CardFooter className="mt-4 flex justify-end border-t border-border/60 pt-4">
                  <Button
                    type="submit"
                    disabled={updateOutletMutation.isPending}
                    className="cursor-pointer gap-1.5"
                  >
                    {updateOutletMutation.isPending ? (
                      <IconLoader2 className="size-4 animate-spin" />
                    ) : (
                      <IconDeviceFloppy className="size-4" />
                    )}
                    Save Outlet Profile
                  </Button>
                </CardFooter>
              </form>
            )}
          </Card>
        </TabsContent>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: MENU QR                                                      */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="menu-qr" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <IconQrcode className="size-4 text-primary" />
                    Restaurant Menu QR Code
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Download or share the scannable QR code for{" "}
                    <span className="font-semibold text-foreground">
                      {activeOutlet?.name || "your outlet"}
                    </span>
                    &apos;s digital menu.
                  </CardDescription>
                </div>
                {effectiveOutletId && (
                  <Badge
                    variant="outline"
                    className="font-mono text-[11px] text-muted-foreground"
                  >
                    Outlet ID: {effectiveOutletId}
                  </Badge>
                )}
              </div>
            </CardHeader>

            {isLoadingOutletData ? (
              <CardContent className="flex items-center justify-center py-12">
                <IconLoader2 className="size-6 animate-spin text-muted-foreground" />
              </CardContent>
            ) : !effectiveOutletId ? (
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No outlet is currently linked to your account. Contact platform
                support to assign an outlet.
              </CardContent>
            ) : (
              <CardContent className="grid gap-6 lg:grid-cols-[auto_1fr] lg:items-start">
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/70 bg-muted/20 p-5">
                  <MenuQRPoster
                    value={menuQrUrl}
                    fileName={`${(activeOutlet?.name || "restaurant").toLowerCase().replace(/\s+/g, "-")}-menu-qr-poster.png`}
                  />
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="settings-menu-qr-url">
                      Customer Menu URL
                    </Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="settings-menu-qr-url"
                        value={menuQrUrl}
                        readOnly
                        className="font-mono text-xs"
                      />
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleCopyMenuUrl}
                          className="h-9 cursor-pointer gap-1.5 text-xs"
                        >
                          {copiedMenuUrl ? (
                            <IconCheck className="size-4 text-emerald-500" />
                          ) : (
                            <IconCopy className="size-4" />
                          )}
                          {copiedMenuUrl ? "Copied" : "Copy"}
                        </Button>
                        <a
                          href={menuQrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 cursor-pointer gap-1.5 text-xs"
                          >
                            <IconExternalLink className="size-4" />
                            Open
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
                      <p className="text-[11px] font-medium text-muted-foreground uppercase">
                        Outlet Name
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {activeOutlet?.name || "—"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
                      <p className="text-[11px] font-medium text-muted-foreground uppercase">
                        Customer QR Ordering
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {activeOutlet?.isCustomerapp ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Tip: Download the PNG QR code and place it on dining tables,
                    standees, or your billing counter so guests can scan and
                    view your live menu instantly.
                  </p>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Table-Wise Ordering QR Codes */}
          {effectiveOutletId && !isLoadingOutletData && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <IconTable className="size-4 text-primary" />
                      Table-Wise Ordering QR Codes
                    </CardTitle>
                    <CardDescription>
                      Enable table-wise ordering to generate a unique QR code
                      for each dining table.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Label
                      htmlFor="settings-table-wise-toggle"
                      className="cursor-pointer text-xs font-medium text-muted-foreground"
                    >
                      {tableWiseEnabled ? "Enabled" : "Disabled"}
                    </Label>
                    <Switch
                      id="settings-table-wise-toggle"
                      checked={tableWiseEnabled}
                      onCheckedChange={handleToggleTableWise}
                    />
                  </div>
                </div>
              </CardHeader>

              {tableWiseEnabled && (
                <CardContent className="flex flex-col gap-6">
                  {/* Table count prompt */}
                  <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 p-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="settings-table-count">
                        How many tables do you want to add?
                      </Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          id="settings-table-count"
                          type="number"
                          min={1}
                          max={100}
                          value={tableCountInput}
                          onChange={(e) => setTableCountInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              handleGenerateTableQrs()
                            }
                          }}
                          className="w-28"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleGenerateTableQrs()}
                          className="h-9 cursor-pointer gap-1.5"
                        >
                          <IconQrcode className="size-4" />
                          Generate QRs
                        </Button>
                        <div className="flex items-center gap-1">
                          {[5, 10, 15, 20].map((preset) => (
                            <Button
                              key={preset}
                              type="button"
                              size="sm"
                              variant={
                                generatedTableCount === preset
                                  ? "secondary"
                                  : "outline"
                              }
                              onClick={() => handleGenerateTableQrs(preset)}
                              className="h-8 cursor-pointer px-2.5 text-xs"
                            >
                              {preset}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Enter a number from 1 to 100. Each table gets its own
                        URL like{" "}
                        <span className="font-mono">/menuitems/&#123;table&#125;?outletId=...</span>.
                      </p>
                    </div>

                    <Badge variant="outline" className="w-fit text-xs">
                      Showing {generatedTableCount}{" "}
                      {generatedTableCount === 1 ? "Table" : "Tables"}
                    </Badge>
                  </div>

                  {/* Generated Table QR Grid */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {Array.from(
                      { length: generatedTableCount },
                      (_, idx) => idx + 1
                    ).map((tableNum) => {
                      const tableUrl = getTableQrUrl(tableNum)
                      const slug = (activeOutlet?.name || "restaurant")
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                      return (
                        <div
                          key={tableNum}
                          className="flex flex-col items-center gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs"
                        >
                          <div className="flex w-full items-center justify-between">
                            <Badge className="bg-primary/10 text-primary hover:bg-primary/15">
                              Table {tableNum}
                            </Badge>
                            <a
                              href={tableUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open Table ${tableNum} menu`}
                              className="text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <IconExternalLink className="size-3.5" />
                            </a>
                          </div>

                          <TableQRPoster
                            value={tableUrl}
                            tableNumber={tableNum}
                            fileName={`${slug}-table-${String(tableNum).padStart(2, "0")}-qr.png`}
                            className="w-full"
                          />
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          )}
        </TabsContent>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: TAX & BILLING                                                */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="tax" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconReceiptTax className="size-4 text-primary" />
                Tax &amp; Compliance Details
              </CardTitle>
              <CardDescription>
                Configure GSTIN, PAN, and default tax calculation for bills and
                receipts at{" "}
                <span className="font-semibold text-foreground">
                  {activeOutlet?.name || "your outlet"}
                </span>
                .
              </CardDescription>
            </CardHeader>

            {isLoadingOutletData ? (
              <CardContent className="flex items-center justify-center py-12">
                <IconLoader2 className="size-6 animate-spin text-muted-foreground" />
              </CardContent>
            ) : !effectiveOutletId ? (
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No outlet linked to your account.
              </CardContent>
            ) : (
              <form onSubmit={handleSaveTaxSettings}>
                <CardContent className="flex flex-col gap-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="settings-gstin">GSTIN</Label>
                      <Input
                        id="settings-gstin"
                        placeholder="e.g. 29ABCDE1234F1Z5"
                        maxLength={15}
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value.toUpperCase())}
                        className="font-mono uppercase"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        15-character GST Identification Number printed on tax
                        invoices.
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="settings-pan">PAN</Label>
                      <Input
                        id="settings-pan"
                        placeholder="e.g. ABCDE1234F"
                        maxLength={10}
                        value={pan}
                        onChange={(e) => setPan(e.target.value.toUpperCase())}
                        className="font-mono uppercase"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        10-character Permanent Account Number for business
                        records.
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor="settings-tax-required"
                        className="cursor-pointer text-sm font-semibold"
                      >
                        Apply Tax (GST) on Bills
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Automatically include tax on generated customer bills
                        and POS receipts.
                      </p>
                    </div>
                    <Switch
                      id="settings-tax-required"
                      checked={isTaxRequired}
                      onCheckedChange={setIsTaxRequired}
                    />
                  </div>

                  {isTaxRequired && (
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="settings-tax-percent">
                        Tax Rate (%)
                      </Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          id="settings-tax-percent"
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={taxPercentage}
                          onChange={(e) => setTaxPercentage(e.target.value)}
                          className="w-32"
                        />
                        <div className="flex items-center gap-1.5">
                          {["5", "12", "18"].map((rate) => (
                            <Button
                              key={rate}
                              type="button"
                              size="sm"
                              variant={
                                taxPercentage === rate ? "default" : "outline"
                              }
                              onClick={() => setTaxPercentage(rate)}
                              className="h-8 cursor-pointer px-2.5 text-xs"
                            >
                              {rate}%
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="mt-4 flex justify-end border-t border-border/60 pt-4">
                  <Button
                    type="submit"
                    disabled={updateOutletMutation.isPending}
                    className="cursor-pointer gap-1.5"
                  >
                    {updateOutletMutation.isPending ? (
                      <IconLoader2 className="size-4 animate-spin" />
                    ) : (
                      <IconDeviceFloppy className="size-4" />
                    )}
                    Save Tax Settings
                  </Button>
                </CardFooter>
              </form>
            )}
          </Card>
        </TabsContent>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: ACCOUNT & SECURITY                                           */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="account" className="mt-4 flex flex-col gap-4">
          {/* Account Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconUser className="size-4 text-primary" />
                Account Overview
              </CardTitle>
              <CardDescription>
                Your signed-in partner account details and access level.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase">
                  Email Address
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {profile?.email || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase">
                  Role
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {roleLabel}
                </p>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground uppercase">
                  Active Outlet
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {activeOutlet?.name || profile?.outletName || "All Outlets"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconKey className="size-4 text-primary" />
                Change Password
              </CardTitle>
              <CardDescription>
                Choose a strong password of at least 6 characters to keep your
                restaurant account secure.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleChangePassword}>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-new-password">New Password *</Label>
                  <div className="relative">
                    <Input
                      id="settings-new-password"
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={6}
                      required
                      className="pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {showNewPassword ? (
                        <IconEyeOff className="size-4" />
                      ) : (
                        <IconEye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="settings-confirm-password">
                    Confirm Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="settings-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                      required
                      className="pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label="Toggle confirm password visibility"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <IconEyeOff className="size-4" />
                      ) : (
                        <IconEye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="mt-4 flex justify-end border-t border-border/60 pt-4">
                <Button
                  type="submit"
                  disabled={
                    updateUserMutation.isPending ||
                    !newPassword ||
                    !confirmPassword
                  }
                  className="cursor-pointer gap-1.5"
                >
                  {updateUserMutation.isPending ? (
                    <IconLoader2 className="size-4 animate-spin" />
                  ) : (
                    <IconShieldLock className="size-4" />
                  )}
                  Update Password
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* TAB 4: APPEARANCE & OPERATIONAL PREFERENCES                         */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="preferences" className="mt-4 flex flex-col gap-4">
          {/* Theme */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <IconPalette className="size-4 text-primary" />
                Appearance
              </CardTitle>
              <CardDescription>
                Choose how the partner portal looks on this device.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    { id: "light", label: "Light", icon: IconSun },
                    { id: "dark", label: "Dark", icon: IconMoon },
                    { id: "system", label: "System", icon: IconDeviceDesktop },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = theme === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-all",
                        active
                          ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                          : "border-border/70 hover:bg-muted/40"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            "flex size-8 items-center justify-center rounded-lg",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <Icon className="size-4" />
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {label}
                        </span>
                      </div>
                      {active && (
                        <IconCheck className="size-4 text-primary" stroke={2.5} />
                      )}
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Operational Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                POS &amp; Order Preferences
              </CardTitle>
              <CardDescription>
                Device-level workflow settings saved locally for your terminal.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-3.5">
                <div className="flex items-start gap-3">
                  <IconBell className="mt-0.5 size-4.5 shrink-0 text-primary" />
                  <div>
                    <Label
                      htmlFor="pref-sound-alerts"
                      className="cursor-pointer text-sm font-semibold"
                    >
                      Live Order Sound Alerts
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Play an audio chime whenever a new dine-in or QR order
                      arrives.
                    </p>
                  </div>
                </div>
                <Switch
                  id="pref-sound-alerts"
                  checked={prefs.orderSoundAlerts}
                  onCheckedChange={(v) => updatePref("orderSoundAlerts", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-3.5">
                <div className="flex items-start gap-3">
                  <IconPrinter className="mt-0.5 size-4.5 shrink-0 text-primary" />
                  <div>
                    <Label
                      htmlFor="pref-auto-kot"
                      className="cursor-pointer text-sm font-semibold"
                    >
                      Auto-Print KOT on Accept
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically open the print dialog for kitchen order
                      tickets upon accepting orders.
                    </p>
                  </div>
                </div>
                <Switch
                  id="pref-auto-kot"
                  checked={prefs.autoPrintKot}
                  onCheckedChange={(v) => updatePref("autoPrintKot", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 p-3.5">
                <div className="flex items-start gap-3">
                  <IconLayoutList className="mt-0.5 size-4.5 shrink-0 text-primary" />
                  <div>
                    <Label
                      htmlFor="pref-compact-cards"
                      className="cursor-pointer text-sm font-semibold"
                    >
                      Compact Order View
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Show denser order rows and cards to fit more active tables
                      on screen.
                    </p>
                  </div>
                </div>
                <Switch
                  id="pref-compact-cards"
                  checked={prefs.compactOrderCards}
                  onCheckedChange={(v) => updatePref("compactOrderCards", v)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
