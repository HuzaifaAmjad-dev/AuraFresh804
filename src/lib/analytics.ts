import { db } from "@/lib/db"
import { orders, orderItems, products, users } from "@/lib/schema"
import { eq, count, sum, sql, gte, and, desc } from "drizzle-orm"

// ---------- Types ----------
export type AnalyticsOverview = {
  totalProducts: number
  activeProducts: number
  totalOrders: number
  totalCustomers: number
  totalRevenue: number
  pendingOrders: number
  confirmedOrders: number
  processingOrders: number
  shippedOrders: number
  deliveredOrders: number
  cancelledOrders: number
  refundedOrders: number
  avgOrderValue: number
}

export type RevenuePoint = { date: string; revenue: number; orders: number }
export type StatusSlice = { status: string; count: number }
export type TopProduct = { productId: string; name: string; unitsSold: number; revenue: number }

const REVENUE_STATUSES_SQL = sql`('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')`

// ---------- Overview cards ----------
// Single round trip: products count, orders count + per-status counts, revenue,
// and customer count are combined into 2 queries instead of 6.
export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const [productStats, orderStats, customerStats] = await Promise.all([
    // One query for both total + active product counts using conditional aggregation
    db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where ${products.isActive} = true)`,
      })
      .from(products)
      .where(eq(products.isDeleted, false)),

    // One query for order count, revenue, and every status bucket
    db
      .select({
        totalOrders: count(),
        totalRevenue: sql<string>`coalesce(sum(${orders.total}) filter (where ${orders.status} in ${REVENUE_STATUSES_SQL}), 0)`,
        revenueOrders: sql<number>`count(*) filter (where ${orders.status} in ${REVENUE_STATUSES_SQL})`,
        pending: sql<number>`count(*) filter (where ${orders.status} = 'PENDING')`,
        confirmed: sql<number>`count(*) filter (where ${orders.status} = 'CONFIRMED')`,
        processing: sql<number>`count(*) filter (where ${orders.status} = 'PROCESSING')`,
        shipped: sql<number>`count(*) filter (where ${orders.status} = 'SHIPPED')`,
        delivered: sql<number>`count(*) filter (where ${orders.status} = 'DELIVERED')`,
        cancelled: sql<number>`count(*) filter (where ${orders.status} = 'CANCELLED')`,
        refunded: sql<number>`count(*) filter (where ${orders.status} = 'REFUNDED')`,
      })
      .from(orders),

    db.select({ count: count() }).from(users).where(eq(users.role, "CUSTOMER")),
  ])

  const p = productStats[0]
  const o = orderStats[0]
  const totalRevenue = Number(o?.totalRevenue ?? 0)
  const revenueOrders = Number(o?.revenueOrders ?? 0)

  return {
    totalProducts: Number(p?.total ?? 0),
    activeProducts: Number(p?.active ?? 0),
    totalOrders: Number(o?.totalOrders ?? 0),
    totalCustomers: Number(customerStats[0]?.count ?? 0),
    totalRevenue,
    pendingOrders: Number(o?.pending ?? 0),
    confirmedOrders: Number(o?.confirmed ?? 0),
    processingOrders: Number(o?.processing ?? 0),
    shippedOrders: Number(o?.shipped ?? 0),
    deliveredOrders: Number(o?.delivered ?? 0),
    cancelledOrders: Number(o?.cancelled ?? 0),
    refundedOrders: Number(o?.refunded ?? 0),
    avgOrderValue: revenueOrders > 0 ? totalRevenue / revenueOrders : 0,
  }
}

// ---------- Revenue over time (last N days) ----------
export async function getRevenueTimeseries(days = 30): Promise<RevenuePoint[]> {
  const since = new Date()
  since.setDate(since.getDate() - days)
  since.setHours(0, 0, 0, 0)

  const rows = await db
    .select({
      date: sql<string>`to_char(${orders.createdAt}, 'YYYY-MM-DD')`,
      revenue: sum(orders.total),
      orderCount: count(),
    })
    .from(orders)
    .where(
      and(
        gte(orders.createdAt, since),
        sql`${orders.status} in ${REVENUE_STATUSES_SQL}`
      )
    )
    .groupBy(sql`to_char(${orders.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(${orders.createdAt}, 'YYYY-MM-DD')`)

  const byDate = new Map(rows.map((r) => [r.date, r]))
  const result: RevenuePoint[] = []
  for (let i = 0; i < days; i++) {
    const d = new Date(since)
    d.setDate(d.getDate() + i)
    const key = d.toISOString().slice(0, 10)
    const row = byDate.get(key)
    result.push({
      date: key,
      revenue: Number(row?.revenue ?? 0),
      orders: Number(row?.orderCount ?? 0),
    })
  }
  return result
}

// ---------- Orders by status (for pie/donut) ----------
export async function getOrderStatusBreakdown(): Promise<StatusSlice[]> {
  const rows = await db
    .select({ status: orders.status, count: count() })
    .from(orders)
    .groupBy(orders.status)

  return rows.map((r) => ({ status: r.status ?? "UNKNOWN", count: Number(r.count) }))
}

// ---------- Top selling products ----------
export async function getTopProducts(limit = 5): Promise<TopProduct[]> {
  const rows = await db
    .select({
      productId: orderItems.productId,
      name: products.name,
      unitsSold: sum(orderItems.quantity),
      revenue: sum(orderItems.total),
    })
    .from(orderItems)
    .innerJoin(products, eq(products.id, orderItems.productId))
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(sql`${orders.status} in ${REVENUE_STATUSES_SQL}`)
    .groupBy(orderItems.productId, products.name)
    .orderBy(desc(sum(orderItems.quantity)))
    .limit(limit)

  return rows.map((r) => ({
    productId: r.productId,
    name: r.name,
    unitsSold: Number(r.unitsSold ?? 0),
    revenue: Number(r.revenue ?? 0),
  }))
}

// ---------- Low stock alert list ----------
export async function getLowStockProducts(threshold = 5, limit = 10) {
  return db
    .select({ id: products.id, name: products.name, stock: products.stock })
    .from(products)
    .where(
      and(
        eq(products.isDeleted, false),
        eq(products.isActive, true),
        sql`${products.stock} <= ${threshold}`
      )
    )
    .orderBy(products.stock)
    .limit(limit)
}