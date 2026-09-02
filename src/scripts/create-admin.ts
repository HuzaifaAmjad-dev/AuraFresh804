import { config } from "dotenv"
config()

async function main() {
  console.log("Using DB:", process.env.DATABASE_URL?.slice(0, 40) + "...")

  const bcrypt = (await import("bcryptjs")).default
  const { db } = await import("../lib/db")
  const { users } = await import("../lib/schema")
  const { createId } = await import("@paralleldrive/cuid2")

  const hashed = await bcrypt.hash("Aizaz321", 10)

  await db.insert(users).values({
    id: createId(),
    name: "Admin",
    email: "admin@aurafresh.com",
    phone: "0000000000",
    password: hashed,
    role: "ADMIN",
    createdAt: new Date(),
    updatedAt: new Date(),
  })

  console.log("Admin created")
  process.exit(0)
}

main()