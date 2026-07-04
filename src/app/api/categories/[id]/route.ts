import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { categories, products } from "@/lib/schema"
import { eq, and, count } from "drizzle-orm"
import slugify from "slugify"

export const dynamic = "force-dynamic"

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const category = await db.query.categories.findFirst({
      where: (c, { eq }) => eq(c.id, id),
      with: { products: true },
    })

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    return NextResponse.json(category)
  } catch (error: any) {
    console.error("Category GET [id] error:", error)
    return NextResponse.json({ error: "Failed to fetch category", details: error.message }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const slug = slugify(body.name, { lower: true, strict: true })

    await db.update(categories)
      .set({ ...body, slug, updatedAt: new Date() })
      .where(eq(categories.id, id))

    const updated = await db.query.categories.findFirst({
      where: (c, { eq }) => eq(c.id, id),
    })

    return NextResponse.json(updated)
  } catch (error: any) {
    console.error("Category PUT error:", error)
    return NextResponse.json({ error: "Failed to update category", details: error.message }, { status: 500 })
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existing = await db.query.categories.findFirst({
      where: (c, { eq }) => eq(c.id, id),
    })

    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    // Count active (non-deleted) products still in this category, just for the response message
    const [{ value: activeProductCount }] = await db
      .select({ value: count() })
      .from(products)
      .where(and(eq(products.categoryId, id), eq(products.isDeleted, false)))

    // Soft delete — never hard-delete a category that products may reference.
    // Any product ever ordered has a row in order_items with onDelete: "restrict",
    // so a hard delete on categories cascading to products would eventually hit
    // that same foreign key wall. Soft delete keeps order history intact.
    await db
      .update(categories)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(categories.id, id))

    return NextResponse.json({
      success: true,
      message:
        activeProductCount > 0
          ? `Category archived. ${activeProductCount} product(s) still reference it — consider reassigning them.`
          : "Category archived.",
    })
  } catch (error: any) {
    console.error("Category DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete category", details: error.message }, { status: 500 })
  }
}