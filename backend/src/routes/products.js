import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { inStore } from "../lib/scope.js";

const router = Router();

const productSchema = z.object({
  categoryId: z.number().int(),
  name: z.string().min(1),
  description: z.string().optional(),
  purchasePrice: z.coerce.number().nonnegative(),
  sellPrice: z.coerce.number().nonnegative(),
  stock: z.coerce.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
});

router.get("/", requireAuth, async (req, res) => {
  const showAll = req.query.all === "true" && req.user.role === "admin";
  const products = await prisma.product.findMany({
    where: { ...inStore(req), ...(showAll ? {} : { active: true }) },
    include: { category: true },
    orderBy: { name: "asc" },
  });
  res.json(products);
});

router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, ...inStore(req) },
  });
  if (!category) return res.status(400).json({ error: "La categoría no existe en tu puesto" });

  const product = await prisma.product.create({
    data: { ...parsed.data, storeId: req.user.storeId },
  });
  res.status(201).json(product);
});

router.put("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const id = Number(req.params.id);
  const existing = await prisma.product.findFirst({ where: { id, ...inStore(req) } });
  if (!existing) return res.status(404).json({ error: "Producto no encontrado" });

  if (parsed.data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, ...inStore(req) },
    });
    if (!category) return res.status(400).json({ error: "La categoría no existe en tu puesto" });
  }

  const product = await prisma.product.update({ where: { id }, data: parsed.data });
  res.json(product);
});

export default router;
