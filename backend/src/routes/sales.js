import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const saleSchema = z.object({
  paymentMethod: z.enum(["efectivo", "tarjeta", "transferencia"]),
  discount: z.coerce.number().nonnegative().default(0),
  items: z
    .array(
      z.object({
        productId: z.number().int(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

// Crear venta directa
router.post("/", requireAuth, async (req, res) => {
  const parsed = saleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", detalle: parsed.error.flatten() });
  }

  const { paymentMethod, discount, items } = parsed.data;

  try {
    const sale = await prisma.$transaction(async (tx) => {
      // 1. Traer los productos reales desde la base (nunca confiar en precios del cliente)
      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, active: true },
      });

      if (products.length !== productIds.length) {
        throw new Error("Algún producto no existe o está inactivo");
      }

      // 2. Calcular detalle y validar stock
      let subtotal = 0;
      const details = items.map((item) => {
        const product = products.find((p) => p.id === item.productId);

        if (product.stock < item.quantity) {
          throw new Error(`Stock insuficiente para ${product.name}`);
        }

        const unitPrice = Number(product.sellPrice);
        const lineSubtotal = unitPrice * item.quantity;
        subtotal += lineSubtotal;

        return {
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
          subtotal: lineSubtotal,
        };
      });

      const total = subtotal - discount;
      if (total < 0) throw new Error("El descuento no puede ser mayor al subtotal");

      // 3. Crear la venta con sus detalles
      const newSale = await tx.sale.create({
        data: {
          userId: req.user.id,
          subtotal,
          discount,
          total,
          paymentMethod,
          state: "completed",
          details: { create: details },
        },
        include: { details: true },
      });

      // 4. Descontar inventario
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return newSale;
    });

    res.status(201).json(sale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Listar ventas recientes
router.get("/", requireAuth, async (req, res) => {
  const sales = await prisma.sale.findMany({
    orderBy: { date: "desc" },
    take: 50,
    include: { details: true },
  });
  res.json(sales);
});

export default router;
