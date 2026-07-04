import type { LucideIcon } from "lucide-react"

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  accent = "gold",
  subtext,
}: {
  title: string
  value: string | number
  icon: LucideIcon
  accent?: "gold" | "green" | "blue" | "red" | "neutral"
  subtext?: string
}) {
  const accentMap: Record<string, string> = {
    gold: "text-[#D4AF7A] bg-[#D4AF7A]/10 border-[#D4AF7A]/20",
    green: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    blue: "text-sky-400 bg-sky-400/10 border-sky-400/20",
    red: "text-rose-400 bg-rose-400/10 border-rose-400/20",
    neutral: "text-neutral-300 bg-white/5 border-white/10",
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-neutral-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
          {subtext && <p className="mt-1 text-xs text-neutral-500">{subtext}</p>}
        </div>
        <div className={cn("p-2.5 rounded-xl border", accentMap[accent])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}