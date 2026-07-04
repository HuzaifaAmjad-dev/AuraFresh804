import { db } from "@/lib/db"
import { orders, orderItems, products } from "@/lib/schema"
import { eq, desc } from "drizzle-orm"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: customerId } = await params

  const rows = await db
    .select({
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
      orderDate: orders.createdAt,
      productId: products.id,
      productName: products.name,
      productImage: products.images,
      quantity: orderItems.quantity,
      price: orderItems.price,
      lineTotal: orderItems.total,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(eq(orders.userId, customerId))
    .orderBy(desc(orders.createdAt))

  const orderMap = new Map<string, any>()
  for (const r of rows) {
    if (!orderMap.has(r.orderId)) {
      orderMap.set(r.orderId, {
        orderId: r.orderId,
        orderNumber: r.orderNumber,
        status: r.orderStatus,
        date: r.orderDate,
        items: [],
      })
    }
    orderMap.get(r.orderId).items.push({
      productId: r.productId,
      name: r.productName,
      image: r.productImage?.[0] ?? null,
      quantity: r.quantity,
      price: Number(r.price),
      lineTotal: Number(r.lineTotal),
    })
  }

  return NextResponse.json(Array.from(orderMap.values()))
}