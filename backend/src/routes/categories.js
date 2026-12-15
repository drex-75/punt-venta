import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { inStore } from "../lib/scope.js";

const router = Router();

const categorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

router.get("/", requireAuth, async (req, res) => {
  const categories = await prisma.category.findMany({
    where: inStore(req),
    orderBy: { name: "asc" },
  });
  res.json(categories);
});

router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const category = await prisma.category.create({
    data: { ...parsed.data, storeId: req.user.storeId },
  });
  res.status(201).json(category);
});

export default router;
