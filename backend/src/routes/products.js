import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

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

// Lista de productos activos, con su categoría
router.get("/", requireAuth, async (req, res) => {
  const showAll = req.query.all === "true" && req.user.role === "admin";
  const products = await prisma.product.findMany({
    where: showAll ? {} : { active: true },
    include: { category: true },
    orderBy: { name: "asc" },
  });
  res.json(products);
});

router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const product = await prisma.product.create({ data: parsed.data });
  res.status(201).json(product);
});

router.put("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const product = await prisma.product.update({
    where: { id: Number(req.params.id) },
    data: parsed.data,
  });
  res.json(product);
});

export default router;
