import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// Catálogo público de un puesto. No requiere sesión y no expone cantidades ni costos.
router.get("/stores/:slug/products", async (req, res) => {
  const store = await prisma.store.findUnique({
    where: { slug: req.params.slug },
    select: { id: true, name: true },
  });
  if (!store) return res.status(404).json({ error: "Puesto no encontrado" });

  const products = await prisma.product.findMany({
    where: { storeId: store.id, active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, imageUrl: true, stock: true },
  });

  res.json({
    store: { name: store.name },
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      available: p.stock > 0,
    })),
  });
});

export default router;
