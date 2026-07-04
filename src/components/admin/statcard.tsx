import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  accent = "blue",
  subtext,
}: {
  title: string
  value: string | number
  icon: LucideIcon
  accent?: "blue" | "purple" | "green" | "orange" | "red" | "gray"
  subtext?: string
}) {
  const accentMap: Record<string, { text: string; bg: string }> = {
    blue: { text: "text-blue-600", bg: "bg-blue-50" },
    purple: { text: "text-purple-600", bg: "bg-purple-50" },
    green: { text: "text-green-600", bg: "bg-green-50" },
    orange: { text: "text-orange-600", bg: "bg-orange-50" },
    red: { text: "text-red-600", bg: "bg-red-50" },
    gray: { text: "text-gray-600", bg: "bg-gray-50" },
  }
  const colors = accentMap[accent]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">{title}</CardTitle>
        <div className={cn("p-2 rounded-lg", colors.bg)}>
          <Icon className={cn("h-5 w-5", colors.text)} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-gray-900">{value}</div>
        {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
      </CardContent>
    </Card>
  )
}