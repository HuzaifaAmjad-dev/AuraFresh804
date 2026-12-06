"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, Download } from "lucide-react"

interface Row {
  id: string
  orderNumber: string
  createdAt: string
  customerName: string
  paymentMethod: string
  status: string
  couponCode: string
  subtotal: number
  discount: number
  shipping: number
  total: number
  cost: number
  profit: number
}

interface Summary {
  orders: number
  sales: number
  discounts: number
  shipping: number
  collected: number
  cost: number
  profit: number
  itemsMissingCost: number
}

function toYMD(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return toYMD(d)
}

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString()}`

export default function LedgerPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [statuses, setStatuses] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const [from, setFrom] = useState(daysAgo(30))
  const [to, setTo] = useState(toYMD(new Date()))
  const [status, setStatus] = useState("")
  const [method, setMethod] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (from) params.set("from", from)
      if (to) params.set("to", to)
      if (status) params.set("status", status)
      if (method) params.set("method", method)

      const res = await fetch(`/api/ledger?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to load ledger")

      setRows(data.rows)
      setSummary(data.summary)
      setStatuses(data.statuses)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [from, to, status, method])

  useEffect(() => { load() }, [load])

  function setPreset(preset: "today" | "7" | "30" | "month" | "all") {
    const today = toYMD(new Date())
    if (preset === "today") { setFrom(today); setTo(today) }
    if (preset === "7") { setFrom(daysAgo(7)); setTo(today) }
    if (preset === "30") { setFrom(daysAgo(30)); setTo(today) }
    if (preset === "month") {
      const d = new Date()
      setFrom(toYMD(new Date(d.getFullYear(), d.getMonth(), 1)))
      setTo(today)
    }
    if (preset === "all") { setFrom(""); setTo("") }
  }

  function exportCsv() {
    const header = [
      "Date", "Order", "Customer", "Payment", "Status", "Coupon",
      "Sales", "Discount", "Shipping", "Cost", "Profit",
    ]
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
    const lines = rows.map((r) =>
      [
        new Date(r.createdAt).toLocaleDateString(),
        r.orderNumber, r.customerName, r.paymentMethod, r.status, r.couponCode,
        r.subtotal, r.discount, r.shipping, r.cost, r.profit,
      ].map(esc).join(",")
    )
    const csv = [header.map(esc).join(","), ...lines].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ledger-${from || "start"}-to-${to || "today"}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const cards = summary
    ? [
        { label: "Orders", value: String(summary.orders) },
        { label: "Sales (after discount)", value: rs(summary.sales - summary.discounts) },
        { label: "Discounts given", value: rs(summary.discounts) },
        { label: "Shipping collected", value: rs(summary.shipping) },
        { label: "Cost of goods", value: rs(summary.cost) },
        { label: "Profit", value: rs(summary.profit), highlight: true },
      ]
    : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ledger</h1>
          <p className="text-gray-500">Sales and profit from your orders</p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setPreset("today")}>Today</Button>
            <Button size="sm" variant="outline" onClick={() => setPreset("7")}>Last 7 days</Button>
            <Button size="sm" variant="outline" onClick={() => setPreset("30")}>Last 30 days</Button>
            <Button size="sm" variant="outline" onClick={() => setPreset("month")}>This month</Button>
            <Button size="sm" variant="outline" onClick={() => setPreset("all")}>All time</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-500">From</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500">To</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500">Status</label>
              <select
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All except cancelled</option>
                <option value="__all">All including cancelled</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500">Payment method</label>
              <select
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="">All</option>
                <option value="COD">Cash on Delivery</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {summary && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {cards.map((c) => (
              <Card key={c.label}>
                <CardContent className="pt-6">
                  <p className="text-xs text-gray-500">{c.label}</p>
                  <p
                    className={`text-lg font-bold mt-1 ${
                      c.highlight ? (summary.profit >= 0 ? "text-green-600" : "text-red-600") : "text-gray-900"
                    }`}
                  >
                    {c.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {summary.itemsMissingCost > 0 && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              {summary.itemsMissingCost} order item(s) are for products with no cost price set, so their
              profit is overstated. Add a cost price in Products → Edit.
            </p>
          )}
        </>
      )}

      {/* Table */}
      <Card>
        <CardHeader><CardTitle>Orders</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <Loader2 className="animate-spin" />
          ) : rows.length === 0 ? (
            <p className="text-gray-500 text-sm">No orders in this range.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Order</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4 text-right">Sales</th>
                    <th className="py-2 pr-4 text-right">Discount</th>
                    <th className="py-2 pr-4 text-right">Shipping</th>
                    <th className="py-2 pr-4 text-right">Cost</th>
                    <th className="py-2 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap font-medium">{r.orderNumber}</td>
                      <td className="py-2 pr-4">{r.customerName}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {r.paymentMethod === "BANK_TRANSFER" ? "Bank" : r.paymentMethod}
                      </td>
                      <td className="py-2 pr-4">{r.status}</td>
                      <td className="py-2 pr-4 text-right">{rs(r.subtotal)}</td>
                      <td className="py-2 pr-4 text-right">
                        {r.discount > 0 ? `- ${rs(r.discount)}` : "-"}
                      </td>
                      <td className="py-2 pr-4 text-right">{rs(r.shipping)}</td>
                      <td className="py-2 pr-4 text-right">{rs(r.cost)}</td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          r.profit >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {rs(r.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}