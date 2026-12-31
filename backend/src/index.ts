import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler } from "./lib/http";
import authRoutes from "./routes/auth";
import bookingRoutes from "./routes/bookings";
import hostRoutes from "./routes/host";
import spaceRoutes from "./routes/spaces";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "nookwise-api", time: new Date().toISOString() }));
app.use("/api/auth", authRoutes);
app.use("/api/spaces", spaceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/host", hostRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

const port = Number(process.env.PORT) || 4004;
if (!process.env.VERCEL) app.listen(port, () => console.log(`Nookwise API listening on http://localhost:${port}`));

export default app;
