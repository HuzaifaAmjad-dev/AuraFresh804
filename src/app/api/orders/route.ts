import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { orders, orderItems, products, coupons } from "@/lib/schema"
import { desc, eq, sql, and, or, isNull } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"
import { cookies } from "next/headers"
import { verifyToken } from "@/lib/auth"
import { getShippingCost } from "@/lib/shipping"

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

// Recalculate subtotal from real product prices
const productIds = body.items.map((i: any) => i.productId)
const dbProducts = await db.query.products.findMany({
  where: (p, { inArray }) => inArray(p.id, productIds),
})
const priceById = new Map<string, number>(
  dbProducts.map((p) => [p.id, Number(p.price)] as [string, number])
)

let subtotal = 0
const lineItems: { productId: string; quantity: number; price: number }[] = []
for (const item of body.items) {
  const price = priceById.get(item.productId)
  const quantity = Number(item.quantity)
  if (price === undefined || !Number.isInteger(quantity) || quantity < 1) {
    return NextResponse.json({ error: "Invalid cart item" }, { status: 400 })
  }
  subtotal += price * quantity
  lineItems.push({ productId: item.productId, quantity, price })
}
const paymentMethod = body.paymentMethod || "COD"
if (!["COD", "BANK_TRANSFER"].includes(paymentMethod)) {
  return NextResponse.json({ error: "Invalid payment method" }, { status: 400 })
}
if (paymentMethod === "COD") {
  const blocked = dbProducts.filter((p) => p.codAvailable === false)
  if (blocked.length > 0) {
    return NextResponse.json(
      { error: `Cash on delivery is not available for: ${blocked.map((p) => p.name).join(", ")}` },
      { status: 400 }
    )
  }
}
// Validate coupon and calculate discount
let discount = 0
let couponCode: string | null = null

if (body.couponCode) {
  const coupon = await db.query.coupons.findFirst({
    where: (c, { eq }) => eq(c.code, String(body.couponCode).trim().toUpperCase()),
  })

  if (!coupon || !coupon.isActive) {
    return NextResponse.json({ error: "Invalid or inactive coupon" }, { status: 400 })
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return NextResponse.json({ error: "This coupon has expired" }, { status: 400 })
  }

  const [claimed] = await db.update(coupons)
    .set({ usedCount: sql`coalesce(${coupons.usedCount}, 0) + 1` })
    .where(and(
      eq(coupons.id, coupon.id),
      or(
        isNull(coupons.usageLimit),
        sql`coalesce(${coupons.usedCount}, 0) < ${coupons.usageLimit}`
      )
    ))
    .returning()

  if (!claimed) {
    return NextResponse.json({ error: "This coupon has reached its usage limit" }, { status: 400 })
  }

  const value = Number(coupon.discountAmount)
  const raw = coupon.discountType === "percentage" ? (subtotal * value) / 100 : value
  discount = Math.min(Math.round(raw), subtotal)
  couponCode = coupon.code
}

const shippingCost = getShippingCost(subtotal - discount)
const total = subtotal - discount + shippingCost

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

    subtotal: String(subtotal),
shippingCost: String(shippingCost),
total: String(total),

      notes: body.notes || null,
      paymentMethod: body.paymentMethod || "COD",

      payerName: body.payerName ?? null,
      paymentScreenshot: body.paymentScreenshot ?? null,
      amountSent: body.amountSent ?? null,

      couponCode,
discount: String(discount),

      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // 2. Increment coupon usage (if a coupon was applied)
    // if (body.couponCode) {
    //   await db.update(coupons)
    //     .set({ usedCount: sql`${coupons.usedCount} + 1` })
    //     .where(eq(coupons.code, body.couponCode))
    // }

    // 3. Insert items
    await db.insert(orderItems).values(
     lineItems.map((item) => ({
  id: createId(),
  orderId,
  productId: item.productId,
  quantity: item.quantity,
  price: String(item.price),
  total: String(item.price * item.quantity),
}))
    )

    // 4. Update stock directly
    for (const item of lineItems) {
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