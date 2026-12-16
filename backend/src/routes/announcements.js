import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { inStore } from "../lib/scope.js";

const router = Router();

const announcementSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    body: z.string().trim().min(1).max(300),
    active: z.boolean().default(true),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
  })
  .refine((d) => d.endsAt > d.startsAt, {
    message: "La fecha de fin debe ser posterior a la de inicio",
    path: ["endsAt"],
  });

// Lista completa del puesto, incluidos vencidos e inactivos, para administrarlos
router.get("/", requireAuth, requireRole("admin"), async (req, res) => {
  const items = await prisma.announcement.findMany({
    where: inStore(req),
    orderBy: { createdAt: "desc" },
  });
  res.json(items);
});

router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", detalle: parsed.error.flatten() });
  }

  const item = await prisma.announcement.create({
    data: { ...parsed.data, storeId: req.user.storeId },
  });
  res.status(201).json(item);
});

router.put("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", detalle: parsed.error.flatten() });
  }

  const id = Number(req.params.id);
  const existing = await prisma.announcement.findFirst({ where: { id, ...inStore(req) } });
  if (!existing) return res.status(404).json({ error: "Anuncio no encontrado" });

  const item = await prisma.announcement.update({ where: { id }, data: parsed.data });
  res.json(item);
});

router.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.announcement.findFirst({ where: { id, ...inStore(req) } });
  if (!existing) return res.status(404).json({ error: "Anuncio no encontrado" });

  await prisma.announcement.delete({ where: { id } });
  res.status(204).end();
});

export default router;
