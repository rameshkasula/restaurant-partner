import { Link } from "react-router-dom"

interface BrandLogoProps {
  className?: string
  textSize?: string
  iconSize?: string
}

function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      className={`shrink-0 text-[#C70036] dark:text-rose-400 ${className}`}
      role="img"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M68 20 H188 A24 24 0 0 1 212 44 V236 L184 212 L156 236 L128 212 L100 236 L72 212 L44 236 V44 A24 24 0 0 1 68 20 Z
           M80 124 L100 104 L116 120 L164 72 L184 92 L116 160 Z"
      />
    </svg>
  )
}

export function BrandLogo({
  className = "",
  textSize = "text-lg",
  iconSize = "size-7",
}: BrandLogoProps) {
  return (
    <Link to="/" className={`group flex items-center gap-2 ${className}`}>
      <BrandMark
        className={`${iconSize} transition-transform duration-200 group-hover:scale-105`}
      />
      <span
        className={`${textSize} font-extrabold tracking-tight text-foreground`}
      >
        TheSmart<span className="text-[#C70036] dark:text-rose-400">Bills</span>
      </span>
    </Link>
  )
}

export function BrandLogoSmall() {
  return (
    <div className="flex items-center gap-2">
      <BrandMark className="size-6" />
      <span className="text-base font-extrabold tracking-tight text-foreground">
        TheSmart<span className="text-[#C70036] dark:text-rose-400">Bills</span>
      </span>
    </div>
  )
}
