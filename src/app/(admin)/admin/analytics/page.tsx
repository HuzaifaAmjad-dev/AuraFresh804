import { Suspense } from "react"
import Link from "next/link"
import {
  getAnalyticsOverview,
  getRevenueTimeseries,
  getOrderStatusBreakdown,
  getTopProducts,
  getLowStockProducts,
} from "@/lib/analytics"
import StatCard from "../../../../components/admin/statcard"
import RevenueChart from "../../../../components/admin/revenue"
import StatusChart from "../../../../components/admin/status"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Package,
  ShoppingBag,
  Users,
  DollarSign,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react"

export const dynamic = "force-dynamic"

const RANGE_OPTIONS = [
  { label: "7D", days: 7 },
  { label: "14D", days: 14 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
] as const

const VALID_DAYS = RANGE_OPTIONS.map((r) => r.days)

function formatCurrency(n: number) {
  return `Rs ${n.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`
}

function CardSkeleton() {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="h-4 w-20 bg-gray-100 rounded animate-pulse mb-3" />
        <div className="h-7 w-16 bg-gray-100 rounded animate-pulse" />
      </CardContent>
    </Card>
  )
}

function ChartSkeleton() {
  return <div className="h-[300px] bg-gray-50 rounded animate-pulse" />
}

function RangeFilter({ activeDays }: { activeDays: number }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1">
      {RANGE_OPTIONS.map((opt) => {
        const isActive = opt.days === activeDays
        return (
          <Link
            key={opt.days}
            href={`/admin/analytics?days=${opt.days}`}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              isActive
                ? "bg-gray-900 text-white"
                : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            {opt.label}
          </Link>
        )
      })}
    </div>
  )
}

// Each section fetches independently so one slow query doesn't block the rest of the page
async function OverviewCards() {
  const overview = await getAnalyticsOverview()
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(overview.totalRevenue)}
          icon={DollarSign}
          accent="green"
          subtext={`Avg order: ${formatCurrency(Math.round(overview.avgOrderValue))}`}
        />
        <StatCard title="Total Orders" value={overview.totalOrders} icon={ShoppingBag} accent="blue" />
        <StatCard
          title="Products"
          value={overview.totalProducts}
          icon={Package}
          accent="purple"
          subtext={`${overview.activeProducts} active`}
        />
        <StatCard title="Customers" value={overview.totalCustomers} icon={Users} accent="orange" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Pending" value={overview.pendingOrders} icon={Clock} accent="orange" />
        <StatCard title="Confirmed" value={overview.confirmedOrders} icon={CheckCircle2} accent="blue" />
        <StatCard title="Processing" value={overview.processingOrders} icon={Package} accent="purple" />
        <StatCard title="Shipped" value={overview.shippedOrders} icon={Truck} accent="gray" />
        <StatCard title="Delivered" value={overview.deliveredOrders} icon={CheckCircle2} accent="green" />
        <StatCard title="Cancelled" value={overview.cancelledOrders} icon={XCircle} accent="red" />
      </div>
    </>
  )
}

async function RevenueSection({ days }: { days: number }) {
  const revenueSeries = await getRevenueTimeseries(days)
  return <RevenueChart data={revenueSeries} />
}

async function StatusSection() {
  const statusBreakdown = await getOrderStatusBreakdown()
  return <StatusChart data={statusBreakdown} />
}

async function TopProductsSection() {
  const topProducts = await getTopProducts(5)
  if (topProducts.length === 0) {
    return <p className="text-sm text-gray-500">No sales data yet.</p>
  }
  return (
    <>
      {topProducts.map((p, i) => (
        <div
          key={p.productId}
          className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex items-center gap-3">
            <span className="text-blue-600 text-sm font-semibold w-5">{i + 1}</span>
            <div>
              <p className="text-gray-900 text-sm font-medium">{p.name}</p>
              <p className="text-xs text-gray-500">{p.unitsSold} units sold</p>
            </div>
          </div>
          <span className="text-sm font-semibold text-gray-700">{formatCurrency(p.revenue)}</span>
        </div>
      ))}
    </>
  )
}

async function LowStockSection() {
  const lowStock = await getLowStockProducts(5)
  if (lowStock.length === 0) {
    return <p className="text-sm text-gray-500">All products are well stocked.</p>
  }
  return (
    <>
      {lowStock.map((p) => (
        <div
          key={p.id}
          className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
        >
          <p className="text-gray-900 text-sm font-medium">{p.name}</p>
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${
              (p.stock ?? 0) === 0 ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
            }`}
          >
            {p.stock} left
          </span>
        </div>
      ))}
    </>
  )
}

type Props = {
  searchParams: Promise<{ days?: string }>
}

export default async function AnalyticsPage({ searchParams }: Props) {
  const { days: daysParam } = await searchParams
  const parsedDays = Number(daysParam)
  const activeDays = VALID_DAYS.includes(parsedDays as any) ? parsedDays : 30

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-500">Store performance at a glance</p>
        </div>
        <RangeFilter activeDays={activeDays} />
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          </div>
        }
      >
        <OverviewCards />
      </Suspense>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Revenue — Last {activeDays} Day{activeDays !== 1 ? "s" : ""}
            </CardTitle>
            <p className="text-xs text-gray-500">Confirmed, processing, shipped & delivered orders</p>
          </CardHeader>
          <CardContent>
            <Suspense key={activeDays} fallback={<ChartSkeleton />}>
              <RevenueSection days={activeDays} />
            </Suspense>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders by Status</CardTitle>
            <p className="text-xs text-gray-500">All-time distribution</p>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<ChartSkeleton />}>
              <StatusSection />
            </Suspense>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Suspense fallback={<div className="text-sm text-gray-400">Loading...</div>}>
              <TopProductsSection />
            </Suspense>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <CardTitle className="text-base">Low Stock Alerts</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Suspense fallback={<div className="text-sm text-gray-400">Loading...</div>}>
              <LowStockSection />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}