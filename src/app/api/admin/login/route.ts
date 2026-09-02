import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { createToken } from "@/lib/auth"
import bcrypt from "bcryptjs"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.email, email.toLowerCase().trim()),
    })

    if (!user || user.role !== "ADMIN" || !user.password) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const token = await createToken({ id: user.id, email: user.email, role: user.role })

    const res = NextResponse.json({ success: true })
    res.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    })
    return res
  } catch (error: any) {
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}