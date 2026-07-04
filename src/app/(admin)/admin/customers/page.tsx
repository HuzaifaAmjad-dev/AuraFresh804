"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Users, ChevronDown, ChevronUp, Package } from "lucide-react"

interface Customer {
  id: string
  name?: string
  email: string
  createdAt: string
  _count: { orders: number }
  orders: {
    total: number
    createdAt: string
  }[]
}

interface OrderItem {
  productId: string
  name: string
  image: string | null
  quantity: number
  price: number
  lineTotal: number
}

interface CustomerOrder {
  orderId: string
  orderNumber: string
  status: string
  date: string
  items: OrderItem[]
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-orange-50 text-orange-600",
  CONFIRMED: "bg-blue-50 text-blue-600",
  PROCESSING: "bg-purple-50 text-purple-600",
  SHIPPED: "bg-gray-100 text-gray-600",
  DELIVERED: "bg-green-50 text-green-600",
  CANCELLED: "bg-red-50 text-red-600",
  REFUNDED: "bg-gray-100 text-gray-500",
}

function ProductThumb({ src, alt }: { src: string | null; alt: string }) {
  const [loaded, setLoaded] = useState(false)

  if (!src) {
    return (
      <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center shrink-0">
        <Package className="h-4 w-4 text-gray-400" />
      </div>
    )
  }

  return (
    <div className="h-10 w-10 rounded-md bg-gray-100 overflow-hidden shrink-0 relative">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Package className="h-4 w-4 text-gray-300" />
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  )
}

function CustomerOrdersDropdown({ customerId }: { customerId: string }) {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(false)
    fetch(`/api/customers/${customerId}/products`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed")
        return r.json()
      })
      .then((data) => setOrders(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [customerId])

  if (loading) {
    return <div className="py-4 text-sm text-gray-400">Loading purchase history...</div>
  }

  if (error) {
    return <div className="py-4 text-sm text-red-500">Couldn't load orders. Try again.</div>
  }

  if (!orders || orders.length === 0) {
    return <div className="py-4 text-sm text-gray-400">No orders found for this customer.</div>
  }

  return (
    <div className="space-y-4 pt-2">
      {orders.map((order) => (
        <div key={order.orderId} className="border border-gray-100 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-medium text-gray-900">#{order.orderNumber}</p>
              <p className="text-xs text-gray-400">
                {new Date(order.date).toLocaleDateString()}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                STATUS_STYLES[order.status] ?? "bg-gray-100 text-gray-600"
              }`}
            >
              {order.status}
            </span>
          </div>

          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.productId} className="flex items-center gap-3">
                <ProductThumb src={item.image} alt={item.name} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 truncate">{item.name}</p>
                  <p className="text-xs text-gray-500">
                    Qty {item.quantity} × Rs {item.price.toLocaleString()}
                  </p>
                </div>
                <p className="text-sm font-medium text-gray-700">
                  Rs {item.lineTotal.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((data) => {
        setCustomers(data)
        setLoading(false)
      })
  }, [])

  function toggleExpand(id: string) {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <p className="text-gray-500">View all registered customers</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : customers.length === 0 ? (
        <div className="text-center py-12">
          <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No customers yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {customers.map((customer) => {
            const isExpanded = expandedId === customer.id
            return (
              <Card key={customer.id}>
                <CardContent className="p-4">
                  <button
                    onClick={() => toggleExpand(customer.id)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                        <span className="text-purple-600 font-semibold text-sm">
                          {customer.name?.[0] || customer.email[0].toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {customer.name || "No name"}
                        </p>
                        <p className="text-sm text-gray-500">{customer.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {customer._count.orders} orders
                        </p>
                        <p className="text-xs text-gray-500">
                          Joined {new Date(customer.createdAt).toLocaleDateString()}
                        </p>
                        {customer.orders[0] && (
                          <p className="text-xs text-gray-400">
                            Last order: Rs.{" "}
                            {Number(customer.orders[0].total).toLocaleString()}
                          </p>
                        )}
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-gray-100 mt-3">
                      <CustomerOrdersDropdown customerId={customer.id} />
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}