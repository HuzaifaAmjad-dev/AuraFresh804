import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { coupons } from "@/lib/schema"
import { desc } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"
import { requireAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req)
  if (guard) return guard

  const result = await db.query.coupons.findMany({
    orderBy: [desc(coupons.createdAt)],
  })
  return NextResponse.json(result)
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin(req)
  if (guard) return guard

  try {
    const body = await req.json()

    if (!body.code || !body.discountAmount) {
      return NextResponse.json({ error: "Code and discount amount are required" }, { status: 400 })
    }

    const [coupon] = await db.insert(coupons).values({
      id: createId(),
      code: body.code.trim().toUpperCase(),
      discountAmount: body.discountAmount,
      usageLimit: body.usageLimit || null,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      isActive: true,
    }).returning()

    return NextResponse.json(coupon)
  } catch (error: any) {
    if (error.message?.includes("unique")) {
      return NextResponse.json({ error: "Coupon code already exists" }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to create coupon", details: error.message }, { status: 500 })
  }
}