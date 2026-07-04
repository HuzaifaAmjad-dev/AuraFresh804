"use client"

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts"
import type { StatusSlice } from "@/lib/analytics"

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f97316",
  CONFIRMED: "#3b82f6",
  PROCESSING: "#8b5cf6",
  SHIPPED: "#06b6d4",
  DELIVERED: "#22c55e",
  CANCELLED: "#ef4444",
  REFUNDED: "#6b7280",
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const p = payload[0]
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm shadow-lg">
      <p className="text-gray-800 font-medium">{p.name}</p>
      <p className="text-gray-400 text-xs">{p.value} orders</p>
    </div>
  )
}

export default function StatusChart({ data }: { data: StatusSlice[] }) {
  const chartData = data.map((d) => ({ name: d.status, value: d.count }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={95}
          paddingAngle={3}
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? "#999"} stroke="#fff" />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="bottom"
          height={36}
          wrapperStyle={{ fontSize: 12, color: "#6b7280" }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}