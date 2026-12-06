import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { orders } from "@/lib/schema"
import { desc } from "drizzle-orm"
import { requireAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req)
  if (guard) return guard

  try {
    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")
    const status = searchParams.get("status") || ""
    const method = searchParams.get("method") || ""

    // Dates are treated as Pakistan time (UTC+5)
    const fromDate = from ? new Date(`${from}T00:00:00+05:00`) : null
    const toDate = to ? new Date(`${to}T23:59:59.999+05:00`) : null

    const result = await db.query.orders.findMany({
      where: (o, { and, gte, lte }) => {
        const conds: any[] = []
        if (fromDate) conds.push(gte(o.createdAt, fromDate))
        if (toDate) conds.push(lte(o.createdAt, toDate))
        return conds.length ? and(...conds) : undefined
      },
      with: { items: { with: { product: true } } },
      orderBy: [desc(orders.createdAt)],
    })

    // All statuses in this date range (for the filter dropdown)
    const statuses = Array.from(
      new Set(result.map((o: any) => o.status).filter(Boolean))
    ) as string[]

    // status: ""  -> everything except cancelled
    //         "__all" -> everything
    //         other -> exactly that status
    const filtered = result.filter((o: any) => {
      if (status === "__all") {
        // keep all
      } else if (status) {
        if (o.status !== status) return false
      } else if (/cancel/i.test(String(o.status ?? ""))) {
        return false
      }
      if (method && o.paymentMethod !== method) return false
      return true
    })

    let itemsMissingCost = 0

    const rows = filtered.map((o: any) => {
      const subtotal = Number(o.subtotal) || 0
      const discount = Number(o.discount) || 0
      const shipping = Number(o.shippingCost) || 0
      const total = Number(o.total) || 0

      let cost = 0
      for (const it of o.items ?? []) {
        const unitCost = Number(it.product?.costPrice) || 0
        if (!unitCost) itemsMissingCost++
        cost += unitCost * (Number(it.quantity) || 0)
      }

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt,
        customerName: o.customerName,
        paymentMethod: o.paymentMethod,
        status: o.status ?? "",
        couponCode: o.couponCode ?? "",
        subtotal,
        discount,
        shipping,
        total,
        cost,
        profit: subtotal - discount - cost,
      }
    })

    const sum = (key: "subtotal" | "discount" | "shipping" | "total" | "cost" | "profit") =>
      rows.reduce((s, r) => s + r[key], 0)

    return NextResponse.json({
      rows,
      statuses,
      summary: {
        orders: rows.length,
        sales: sum("subtotal"),
        discounts: sum("discount"),
        shipping: sum("shipping"),
        collected: sum("total"),
        cost: sum("cost"),
        profit: sum("profit"),
        itemsMissingCost,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to load ledger", details: error.message },
      { status: 500 }
    )
  }
}