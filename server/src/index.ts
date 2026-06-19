import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import { initDb } from "./db";
import { router } from "./routes/api";

const app  = express();
const PORT = process.env.PORT ?? 3002;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? "*";

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: "16kb" }));

// API routes
app.use("/api", router);

// Dashboard (static HTML)
app.use("/", express.static(path.join(__dirname, "../../dashboard")));

// 404
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

initDb();
app.listen(PORT, () => {
  console.log(`[anvl-analytics] server running on port ${PORT}`);
  console.log(`[anvl-analytics] dashboard: http://localhost:${PORT}`);
  console.log(`[anvl-analytics] tracker:   http://localhost:${PORT}/api/tracker.js`);
});

export default app;
