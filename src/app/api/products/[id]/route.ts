import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { products } from "@/lib/schema"
import { eq } from "drizzle-orm"
import slugify from "slugify"

export const dynamic = "force-dynamic"

function generateSlug(name: string): string {
  const base = slugify(name, { lower: true, strict: true })
  const suffix = Math.random().toString(36).slice(2, 8)
  return `${base}-${suffix}`
}

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const product = await db.query.products.findFirst({
      where: (p, { eq }) => eq(p.id, id),
      with: { category: true },
    })

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json(product)
  } catch (error: any) {
    console.error("Product GET [id] error:", error)
    return NextResponse.json({ error: "Failed to fetch product", details: error.message }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()

    // Fetch existing product to compare name and reuse its slug
    const existing = await db.query.products.findFirst({
      where: (p, { eq }) => eq(p.id, id),
    })

    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    // Only generate a new slug if the name actually changed
    const nameChanged = existing.name.trim().toLowerCase() !== body.name.trim().toLowerCase()
    const slug = nameChanged ? generateSlug(body.name) : existing.slug

    await db.update(products)
      .set({
        name: body.name,
        slug,
        description: body.description,
        price: parseFloat(body.price).toString(),
        comparePrice: body.comparePrice ? parseFloat(body.comparePrice).toString() : null,
        images: body.images || [],
        stock: parseInt(body.stock) || 0,
        isActive: body.isActive ?? true,
        isFeatured: body.isFeatured ?? false,
        categoryId: body.categoryId,
        volume: body.volume || null,
        gender: body.gender || "UNISEX",
        topNotes: body.topNotes || [],
        middleNotes: body.middleNotes || [],
        baseNotes: body.baseNotes || [],
        occasion: body.occasion || null,
        season: body.season || null,
        updatedAt: new Date(),
        codAvailable: body.codAvailable ?? true,
      })
      .where(eq(products.id, id))

    const product = await db.query.products.findFirst({
      where: (p, { eq }) => eq(p.id, id),
    })

    return NextResponse.json(product)
  } catch (error: any) {
    console.error("Product PUT error:", error)
    return NextResponse.json(
      { error: "Failed to update product", details: error.message },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await db.update(products)
      .set({
        isDeleted: true,
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Product DELETE error:", error)
    return NextResponse.json(
      { error: "Failed to delete product", details: error.message },
      { status: 500 }
    )
  }
}