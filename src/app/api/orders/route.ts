import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { orders, orderItems, products, coupons } from "@/lib/schema"
import { desc, eq, sql } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"
import { cookies } from "next/headers"
import { verifyToken } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const result = await db.query.orders.findMany({
      with: { items: { with: { product: true } } },
      orderBy: [desc(orders.createdAt)],
    })

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch orders", details: error.message },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("token")?.value

    let userId = null

    if (token) {
      try {
        const user = (await verifyToken(token)) as any
        userId = user.id
      } catch {
        userId = null
      }
    }

    const body = await req.json()

    if (!body.items || body.items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 })
    }
    if (!body.customerName || !body.customerPhone || !body.address || !body.city || !body.province) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const orderId = createId()

    // 1. Create order
    await db.insert(orders).values({
      id: orderId,
      orderNumber: `AF-${Date.now()}`,
      userId,

      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,

      address: body.address,
      city: body.city,
      province: body.province,
      postalCode: body.postalCode || null,

      subtotal: body.subtotal,
      shippingCost: body.shippingCost || 0,
      total: body.total,

      notes: body.notes || null,
      paymentMethod: body.paymentMethod || "COD",

      payerName: body.payerName ?? null,
      paymentScreenshot: body.paymentScreenshot ?? null,
      amountSent: body.amountSent ?? null,

      couponCode: body.couponCode ?? null,
      discount: body.discount || 0,

      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // 2. Increment coupon usage (if a coupon was applied)
    if (body.couponCode) {
      await db.update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.code, body.couponCode))
    }

    // 3. Insert items
    await db.insert(orderItems).values(
      body.items.map((item: any) => ({
        id: createId(),
        orderId,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
      }))
    )

    // 4. Update stock directly
    for (const item of body.items) {
      const product = await db.query.products.findFirst({
        where: (p, { eq }) => eq(p.id, item.productId),
      })
      if (product) {
        const newStock = Math.max(0, Number(product.stock) - item.quantity)
        await db.update(products)
          .set({ stock: newStock, updatedAt: new Date() })
          .where(eq(products.id, item.productId))
      }
    }

    const order = await db.query.orders.findFirst({
      where: (o, { eq }) => eq(o.id, orderId),
      with: { items: { with: { product: true } } },
    })

    return NextResponse.json(order)
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to create order", details: error.message },
      { status: 500 }
    )
  }
}