import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(req: NextRequest) {
  const { ids } = await req.json()
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ codBlocked: [] })
  }
  const rows = await db.query.products.findMany({
    where: (p, { inArray }) => inArray(p.id, ids),
  })
  return NextResponse.json({
    codBlocked: rows.filter((p) => p.codAvailable === false).map((p) => p.name),
  })
}