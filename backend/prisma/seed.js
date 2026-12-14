import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  let adminRole = await prisma.role.findFirst({ where: { name: "admin" } });
  if (!adminRole) {
    adminRole = await prisma.role.create({
      data: { name: "admin", description: "Administrador" },
    });
  }

  const hash = await bcrypt.hash("12345678", 10);

  await prisma.user.upsert({
    where: { email: "admin@punto.com" },
    update: { password: hash },
    create: {
      name: "Admin",
      lastName: "Principal",
      email: "admin@punto.com",
      password: hash,
      roleId: adminRole.id,
    },
  });

  console.log("Seed listo");
}

main()
  .catch((err) => console.error(err))
  .finally(() => prisma.$disconnect());
