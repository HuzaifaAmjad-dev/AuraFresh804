"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, Trash2 } from "lucide-react"

interface Coupon {
  id: string
  code: string
  discountAmount: string
  isActive: boolean
  usageLimit: number | null
  usedCount: number
  expiresAt: string | null
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const [form, setForm] = useState({ code: "", discountAmount: "", usageLimit: "", expiresAt: "" })

  async function loadCoupons() {
    setLoading(true)
    const res = await fetch("/api/coupons")
    if (res.ok) setCoupons(await res.json())
    setLoading(false)
  }

  useEffect(() => { loadCoupons() }, [])

  async function handleCreate() {
    if (!form.code || !form.discountAmount) return toast.error("Code and discount amount required")
    setCreating(true)
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code,
          discountAmount: form.discountAmount,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          expiresAt: form.expiresAt || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to create coupon")
      toast.success("Coupon created")
      setForm({ code: "", discountAmount: "", usageLimit: "", expiresAt: "" })
      loadCoupons()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function toggleActive(id: string, isActive: boolean) {
    await fetch(`/api/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    })
    loadCoupons()
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this coupon?")) return
    await fetch(`/api/coupons/${id}`, { method: "DELETE" })
    loadCoupons()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Coupons</h1>

      <Card>
        <CardHeader><CardTitle>Create Coupon</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            placeholder="Code (e.g. SAVE200)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
          <Input
            placeholder="Discount amount (Rs)"
            type="number"
            value={form.discountAmount}
            onChange={(e) => setForm({ ...form, discountAmount: e.target.value })}
          />
          <Input
            placeholder="Usage limit (optional)"
            type="number"
            value={form.usageLimit}
            onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
          />
          <Input
            placeholder="Expires on (optional)"
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
          />
          <Button onClick={handleCreate} disabled={creating} className="md:col-span-4 w-fit">
            {creating ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
            Create Coupon
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>All Coupons</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <Loader2 className="animate-spin" />
          ) : coupons.length === 0 ? (
            <p className="text-gray-500 text-sm">No coupons yet.</p>
          ) : (
            <div className="space-y-3">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between border rounded-lg p-3">
                  <div>
                    <p className="font-semibold">{c.code}</p>
                    <p className="text-xs text-gray-500">
                      Rs {c.discountAmount} off · used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
                      {c.expiresAt ? ` · expires ${new Date(c.expiresAt).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      variant={c.isActive ? "outline" : "default"}
                      size="sm"
                      onClick={() => toggleActive(c.id, c.isActive)}
                    >
                      {c.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}