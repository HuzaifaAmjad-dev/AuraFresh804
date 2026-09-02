import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { coupons } from "@/lib/schema"
import { eq } from "drizzle-orm"
import { requireAdmin } from "@/lib/auth"

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req)
  if (guard) return guard

  const { id } = await params
  const body = await req.json()

  const [updated] = await db.update(coupons)
    .set({ isActive: body.isActive, updatedAt: new Date() })
    .where(eq(coupons.id, id))
    .returning()

  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin(req)
  if (guard) return guard

  const { id } = await params

  await db.delete(coupons).where(eq(coupons.id, id))
  return NextResponse.json({ success: true })
}