import * as React from "react"
import QRCode from "qrcode"
import { Button } from "@/components/ui/button"
import {
  IconDownload,
  IconCopy,
  IconCheck,
  IconLoader2,
} from "@tabler/icons-react"
import { toast } from "sonner"
import tableTemplateUrl from "@/assets/table-qr-poster-template.jpg"

interface TableQRPosterProps {
  value: string
  tableNumber: number
  fileName?: string
  className?: string
}

// Template dimensions: 738 x 1024
// Red corner bracket inner bounds: x = 227..511 (284px), y = 512..754 (242px)
// Crimson TABLE pill: top = 407, bot = 482, divider = 275, original "TABLE 01" = 301..553, pill right = 585
const CANVAS_WIDTH = 738
const CANVAS_HEIGHT = 1024
const CLEAR_QR_BOX = { x: 240, y: 524, w: 258, h: 218 }
const QR_BOX = { x: 261, y: 525, size: 216 }
const TABLE_TEXT_COVER = { x: 288, y: 414, w: 280, h: 62 }
const TABLE_TEXT_CENTER = { x: 427, y: 446 }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

// Cache template decode across all table cards
let cachedTemplatePromise: Promise<HTMLImageElement> | null = null
function getTableTemplateImage() {
  if (!cachedTemplatePromise) {
    cachedTemplatePromise = loadImage(tableTemplateUrl).catch((err) => {
      cachedTemplatePromise = null
      throw err
    })
  }
  return cachedTemplatePromise
}

export function TableQRPoster({
  value,
  tableNumber,
  fileName,
  className,
}: TableQRPosterProps) {
  const [posterUrl, setPosterUrl] = React.useState<string>("")
  const [loading, setLoading] = React.useState<boolean>(true)
  const [copied, setCopied] = React.useState<boolean>(false)

  const formattedTableLabel = `TABLE ${String(tableNumber).padStart(2, "0")}`

  React.useEffect(() => {
    let active = true
    setLoading(true)

    async function composeTablePoster() {
      try {
        const [templateImg, qrDataUrl] = await Promise.all([
          getTableTemplateImage(),
          QRCode.toDataURL(value, {
            width: 512,
            margin: 0,
            errorCorrectionLevel: "M",
            color: {
              dark: "#111111",
              light: "#ffffff",
            },
          }),
        ])

        const qrImg = await loadImage(qrDataUrl)
        if (!active) return

        const canvas = document.createElement("canvas")
        canvas.width = CANVAS_WIDTH
        canvas.height = CANVAS_HEIGHT
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          throw new Error("Unable to initialize 2D canvas context")
        }

        // 1. Draw the flat printable table poster template
        ctx.drawImage(templateImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

        // 2. Replace "TABLE 01" text inside the crimson pill with the dynamic table number
        ctx.fillStyle = "#B6012E"
        ctx.fillRect(
          TABLE_TEXT_COVER.x,
          TABLE_TEXT_COVER.y,
          TABLE_TEXT_COVER.w,
          TABLE_TEXT_COVER.h
        )

        ctx.fillStyle = "#ffffff"
        ctx.font =
          tableNumber >= 100
            ? '800 44px "Public Sans", "Inter", system-ui, sans-serif'
            : '800 50px "Public Sans", "Inter", system-ui, sans-serif'
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(
          formattedTableLabel,
          TABLE_TEXT_CENTER.x,
          TABLE_TEXT_CENTER.y
        )

        // 3. Clear the sample QR inside the 4 red corner brackets
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(
          CLEAR_QR_BOX.x,
          CLEAR_QR_BOX.y,
          CLEAR_QR_BOX.w,
          CLEAR_QR_BOX.h
        )

        // 4. Draw the crisp table-specific QR code centered inside the 4 red brackets
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(qrImg, QR_BOX.x, QR_BOX.y, QR_BOX.size, QR_BOX.size)

        const composedDataUrl = canvas.toDataURL("image/png")
        if (active) {
          setPosterUrl(composedDataUrl)
          setLoading(false)
        }
      } catch (err) {
        console.error("Failed to compose table QR poster:", err)
        if (active) {
          setLoading(false)
          toast.error(`Failed to generate QR for Table ${tableNumber}`)
        }
      }
    }

    if (value) {
      composeTablePoster()
    } else {
      setLoading(false)
    }

    return () => {
      active = false
    }
  }, [value, tableNumber, formattedTableLabel])

  const handleDownload = () => {
    if (!posterUrl) return
    const link = document.createElement("a")
    link.href = posterUrl
    link.download =
      fileName ||
      `table-${String(tableNumber).padStart(2, "0")}-qr-poster.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(`Table ${String(tableNumber).padStart(2, "0")} QR downloaded!`)
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success(`Table ${tableNumber} URL copied!`)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Failed to copy URL")
    }
  }

  return (
    <div className={`flex flex-col items-center gap-3 ${className || ""}`}>
      <div className="relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-white shadow-xs">
        {loading ? (
          <div className="flex aspect-[738/1024] w-full items-center justify-center bg-muted/20">
            <IconLoader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : posterUrl ? (
          <img
            src={posterUrl}
            alt={`${formattedTableLabel} QR Standee`}
            className="block h-auto w-full"
          />
        ) : null}
      </div>

      <div className="flex w-full gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopyLink}
          className="h-8 flex-1 cursor-pointer gap-1.5 text-xs"
        >
          {copied ? (
            <IconCheck className="size-3.5 text-emerald-500" />
          ) : (
            <IconCopy className="size-3.5" />
          )}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleDownload}
          className="h-8 flex-1 cursor-pointer gap-1.5 text-xs"
          disabled={loading || !posterUrl}
        >
          <IconDownload className="size-3.5" />
          Download
        </Button>
      </div>
    </div>
  )
}

export default TableQRPoster
