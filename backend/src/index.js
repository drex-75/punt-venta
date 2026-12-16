import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";

import categoryRoutes from "./routes/categories.js";
import productRoutes from "./routes/products.js";
import saleRoutes from "./routes/sales.js";
import clientRoutes from "./routes/clients.js";
import layawayRoutes from "./routes/layaways.js";
import publicRoutes from "./routes/public.js";
import announcementRoutes from "./routes/announcements.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/layaways", layawayRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API en puerto ${port}`));
