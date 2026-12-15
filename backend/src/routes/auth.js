import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function sendSession(res, user) {
  const token = jwt.sign(
    { id: user.id, role: user.role.name, storeId: user.storeId },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      email: user.email,
      role: user.role.name,
      storeId: user.storeId,
    },
  });
}

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (!user || !user.active || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Credenciales incorrectas" });
  }

  return sendSession(res, user);
});

router.post("/google", async (req, res) => {
  const credential = req.body?.credential;
  if (!credential) return res.status(400).json({ error: "Falta la credencial de Google" });

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: "Token de Google inválido" });
  }

  if (!payload.email_verified) {
    return res.status(401).json({ error: "El correo de Google no está verificado" });
  }

  const user = await prisma.user.findUnique({
    where: { email: payload.email },
    include: { role: true },
  });

  if (!user || !user.active) {
    return res.status(403).json({ error: "Tu correo no está autorizado. Pide acceso al encargado." });
  }

  return sendSession(res, user);
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
