import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Evita errores de punto flotante (0.1 + 0.2)
const round2 = (n) => Math.round(n * 100) / 100;

const layawaySchema = z.object({
  clientId: z.number().int(),
  deadline: z.string().optional(),
  discount: z.coerce.number().nonnegative().default(0),
  paymentMethod: z.enum(["efectivo", "tarjeta", "transferencia"]).default("efectivo"),
  items: z
    .array(
      z.object({
        productId: z.number().int(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

const paymentSchema = z.object({
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(["efectivo", "tarjeta", "transferencia"]).default("efectivo"),
});

const layawayInclude = {
  client: true,
  payments: true,
  sale: { include: { details: true } },
};

// Listar apartados (pendientes por defecto)
router.get("/", requireAuth, async (req, res) => {
  const layaways = await prisma.layaway.findMany({
    where: { state: "pending" },
    include: layawayInclude,
    orderBy: { createdAt: "desc" },
  });
  res.json(layaways);
});

// Crear apartado: reserva el stock
router.post("/", requireAuth, async (req, res) => {
  const parsed = layawaySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", detalle: parsed.error.flatten() });
  }

  const { clientId, deadline, discount, paymentMethod, items } = parsed.data;

  try {
    const layaway = await prisma.$transaction(async (tx) => {
      const client = await tx.client.findUnique({ where: { id: clientId } });
      if (!client) throw new Error("El cliente no existe");

      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, active: true },
      });
      if (products.length !== productIds.length) {
        throw new Error("Algún producto no existe o está inactivo");
      }

      let subtotal = 0;
      const details = items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (product.stock < item.quantity) {
          throw new Error(`Stock insuficiente para ${product.name}`);
        }
        const unitPrice = Number(product.sellPrice);
        const lineSubtotal = round2(unitPrice * item.quantity);
        subtotal += lineSubtotal;
        return { productId: product.id, quantity: item.quantity, unitPrice, subtotal: lineSubtotal };
      });

      subtotal = round2(subtotal);
      const total = round2(subtotal - discount);
      if (total < 0) throw new Error("El descuento no puede ser mayor al subtotal");

      const sale = await tx.sale.create({
        data: {
          userId: req.user.id,
          subtotal,
          discount,
          total,
          paymentMethod,
          state: "layaway",
          details: { create: details },
        },
      });

      // Reservar inventario
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return tx.layaway.create({
        data: {
          saleId: sale.id,
          clientId,
          deadline: deadline ? new Date(deadline) : null,
          outstandingBalance: total,
          state: "pending",
        },
        include: layawayInclude,
      });
    });

    res.status(201).json(layaway);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Registrar abono
router.post("/:id/payments", requireAuth, async (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const id = Number(req.params.id);
  const { amount, paymentMethod } = parsed.data;

  try {
    const layaway = await prisma.$transaction(async (tx) => {
      const current = await tx.layaway.findUnique({ where: { id } });
      if (!current) throw new Error("El apartado no existe");
      if (current.state !== "pending") throw new Error("El apartado ya no está pendiente");

      const balance = Number(current.outstandingBalance);
      if (amount > balance) {
        throw new Error(`El abono excede el saldo pendiente (${balance})`);
      }

      await tx.payment.create({
        data: { layawayId: id, amount, paymentMethod },
      });

      const newBalance = round2(balance - amount);
      const paid = newBalance === 0;

      await tx.layaway.update({
        where: { id },
        data: { outstandingBalance: newBalance, state: paid ? "paid" : "pending" },
      });

      if (paid) {
        await tx.sale.update({
          where: { id: current.saleId },
          data: { state: "completed" },
        });
      }

      return tx.layaway.findUnique({ where: { id }, include: layawayInclude });
    });

    res.json(layaway);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Cancelar apartado: regresa el stock
router.post("/:id/cancel", requireAuth, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const layaway = await prisma.$transaction(async (tx) => {
      const current = await tx.layaway.findUnique({
        where: { id },
        include: { sale: { include: { details: true } } },
      });
      if (!current) throw new Error("El apartado no existe");
      if (current.state !== "pending") throw new Error("Solo se pueden cancelar apartados pendientes");

      for (const detail of current.sale.details) {
        await tx.product.update({
          where: { id: detail.productId },
          data: { stock: { increment: detail.quantity } },
        });
      }

      await tx.sale.update({ where: { id: current.saleId }, data: { state: "cancelled" } });

      return tx.layaway.update({
        where: { id },
        data: { state: "cancelled" },
        include: layawayInclude,
      });
    });

    res.json(layaway);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
