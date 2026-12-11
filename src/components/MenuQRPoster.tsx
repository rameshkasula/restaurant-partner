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
import posterTemplateUrl from "@/assets/menu-qr-poster-template.jpg"

interface MenuQRPosterProps {
  value: string
  fileName?: string
  className?: string
}

// Template dimensions: 935 x 1024
// Red corner bracket inner bounds: x = 325..609 (284px), y = 457..714 (257px)
const CANVAS_WIDTH = 935
const CANVAS_HEIGHT = 1024
const CLEAR_BOX = { x: 335, y: 466, w: 264, h: 240 }
const QR_BOX = { x: 353, y: 471, size: 228 }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

export function MenuQRPoster({
  value,
  fileName,
  className,
}: MenuQRPosterProps) {
  const [posterUrl, setPosterUrl] = React.useState<string>("")
  const [loading, setLoading] = React.useState<boolean>(true)
  const [copied, setCopied] = React.useState<boolean>(false)

  React.useEffect(() => {
    let active = true
    setLoading(true)

    async function composePoster() {
      try {
        const [templateImg, qrDataUrl] = await Promise.all([
          loadImage(posterTemplateUrl),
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

        // 1. Draw the full branded poster template
        ctx.drawImage(templateImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

        // 2. Clear the sample QR inside the 4 crimson corner brackets
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(CLEAR_BOX.x, CLEAR_BOX.y, CLEAR_BOX.w, CLEAR_BOX.h)

        // 3. Draw the live outlet QR code sharply centered inside the brackets
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(qrImg, QR_BOX.x, QR_BOX.y, QR_BOX.size, QR_BOX.size)

        const composedDataUrl = canvas.toDataURL("image/png")
        if (active) {
          setPosterUrl(composedDataUrl)
          setLoading(false)
        }
      } catch (err) {
        console.error("Failed to compose menu QR poster:", err)
        if (active) {
          setLoading(false)
          toast.error("Failed to generate menu QR poster")
        }
      }
    }

    if (value) {
      composePoster()
    } else {
      setLoading(false)
    }

    return () => {
      active = false
    }
  }, [value])

  const handleDownload = () => {
    if (!posterUrl) return
    const link = document.createElement("a")
    link.href = posterUrl
    link.download = fileName || `menu-qr-poster-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("Menu QR Poster downloaded!")
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success("URL copied to clipboard!")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Failed to copy URL")
    }
  }

  return (
    <div className={`flex flex-col items-center gap-4 ${className || ""}`}>
      <div className="relative flex w-[280px] items-center justify-center overflow-hidden rounded-xl border border-border bg-white shadow-sm sm:w-[320px]">
        {loading ? (
          <div className="flex aspect-[935/1024] w-full items-center justify-center bg-muted/20">
            <IconLoader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : posterUrl ? (
          <img
            src={posterUrl}
            alt="Restaurant Menu QR Poster"
            className="block h-auto w-full"
          />
        ) : null}
      </div>

      <div className="flex w-full max-w-[320px] gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopyLink}
          className="h-9 flex-1 cursor-pointer gap-1.5 text-xs"
        >
          {copied ? (
            <IconCheck className="size-4 text-emerald-500" />
          ) : (
            <IconCopy className="size-4" />
          )}
          {copied ? "Copied" : "Copy Link"}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleDownload}
          className="h-9 flex-1 cursor-pointer gap-1.5 text-xs"
          disabled={loading || !posterUrl}
        >
          <IconDownload className="size-4" />
          Download Poster
        </Button>
      </div>
    </div>
  )
}

export default MenuQRPoster
