import { SignJWT, jwtVerify } from "jose"

import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

const secret = new TextEncoder().encode(process.env.JWT_SECRET!)

export async function createToken(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret)
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret)
  return payload
}


export async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get("admin_token")?.value
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  try {
    const payload = (await verifyToken(token)) as any
    const user = await db.query.users.findFirst({
      where: (u, { eq }) => eq(u.id, payload.id),
    })
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    return null // means "ok, continue"
  } catch {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 })
  }
}