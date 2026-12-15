import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "No autorizado" });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Sesión inválida o expirada" });
  }

  // Se revisa en la base en cada petición: el rol, el puesto y si la cuenta sigue activa
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    include: { role: true },
  });
  if (!user || !user.active) {
    return res.status(401).json({ error: "Cuenta desactivada" });
  }

  req.user = { id: user.id, role: user.role.name, storeId: user.storeId };
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Sin permiso" });
    }
    next();
  };
}
