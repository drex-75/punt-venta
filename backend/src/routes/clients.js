import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { inStore } from "../lib/scope.js";

const router = Router();

const clientSchema = z.object({
  name: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});

router.get("/", requireAuth, async (req, res) => {
  const clients = await prisma.client.findMany({
    where: inStore(req),
    orderBy: { lastName: "asc" },
  });
  res.json(clients);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = clientSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const client = await prisma.client.create({
    data: { ...parsed.data, storeId: req.user.storeId },
  });
  res.status(201).json(client);
});

export default router;
