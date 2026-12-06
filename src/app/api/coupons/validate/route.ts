import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json()

    if (!code) {
      return NextResponse.json({ error: "Coupon code is required" }, { status: 400 })
    }

    const total = Number(subtotal)
    if (!Number.isFinite(total) || total <= 0) {
      return NextResponse.json({ error: "Invalid order total" }, { status: 400 })
    }

    const coupon = await db.query.coupons.findFirst({
      where: (c, { eq }) => eq(c.code, code.trim().toUpperCase()),
    })

    if (!coupon) {
      return NextResponse.json({ error: "Invalid coupon code" }, { status: 404 })
    }
    if (!coupon.isActive) {
      return NextResponse.json({ error: "This coupon is no longer active" }, { status: 400 })
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return NextResponse.json({ error: "This coupon has expired" }, { status: 400 })
    }
    if (coupon.usageLimit && (coupon.usedCount ?? 0) >= coupon.usageLimit) {
      return NextResponse.json({ error: "This coupon has reached its usage limit" }, { status: 400 })
    }

    const value = Number(coupon.discountAmount)
    const raw = coupon.discountType === "percentage" ? (total * value) / 100 : value
    const discount = Math.min(Math.round(raw), total)

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: value,
      discount,
    })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to validate coupon" }, { status: 500 })
  }
}