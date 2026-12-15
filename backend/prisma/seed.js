import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

if (!prisma.role) {
  throw new Error("El cliente de Prisma no tiene el modelo 'role'. Revisa el import de PrismaClient.");
}

const puestos = [
  {
    storeName: "Puesto 1",
    email: "jmartin.arriagaa@gmail.com",
    name: "Juan Martin",
    lastName: "Arriaga Alejos",
    password: process.env.SEED_PASSWORD_1,
  },
  {
    storeName: "Puesto 1",
    email: "edgararriagaa24@gmail.com",
    name: "Edgar Eduardo",
    lastName: "Arriaga Alejos",
    password: process.env.SEED_PASSWORD_1B,
  },
  {
    storeName: "Puesto 2",
    email: "encargado2@punto.com",
    name: "Encargado 2",
    lastName: "Puesto 2",
    password: process.env.SEED_PASSWORD_2,
  },
];

async function main() {
  if (puestos.some((p) => !p.password)) {
    throw new Error("Define SEED_PASSWORD_1 y SEED_PASSWORD_2 en backend/.env");
  }

  let adminRole = await prisma.role.findFirst({ where: { name: "admin" } });
  if (!adminRole) {
    adminRole = await prisma.role.create({
      data: { name: "admin", description: "Encargado del puesto" },
    });
  }

  const cajeroRole = await prisma.role.findFirst({ where: { name: "cajero" } });
  if (!cajeroRole) {
    await prisma.role.create({ data: { name: "cajero", description: "Vende y consulta" } });
  }

  for (const p of puestos) {
    let store = await prisma.store.findFirst({ where: { name: p.storeName } });
    if (!store) store = await prisma.store.create({ data: { name: p.storeName } });

    const hash = await bcrypt.hash(p.password, 10);

    await prisma.user.upsert({
      where: { email: p.email },
      update: { password: hash, storeId: store.id, roleId: adminRole.id, active: true },
      create: {
        name: p.name,
        lastName: p.lastName,
        email: p.email,
        password: hash,
        roleId: adminRole.id,
        storeId: store.id,
      },
    });

    console.log(`Listo: ${p.storeName} (${p.email})`);
  }
}

main()
  .catch((err) => console.error(err))
  .finally(() => prisma.$disconnect());
