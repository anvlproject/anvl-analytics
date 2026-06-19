import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { getDb } from "../db";

export const router = Router();

// Strict rate limit for event ingestion: 60 events / min per IP
const eventLimiter = rateLimit({ windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false });

// ── POST /api/event — ingest a tracker event ──────────────────────────────
router.post("/event", eventLimiter, (req: Request, res: Response) => {
  const { siteId, sessionId, event, url, referrer, props, ts } = req.body ?? {};

  if (!siteId || !sessionId || !event) {
    return res.status(400).json({ error: "siteId, sessionId, and event are required" });
  }
  if (typeof event !== "string" || event.length > 60) {
    return res.status(400).json({ error: "invalid event name" });
  }

  getDb().prepare(`
    INSERT INTO events (site_id, session_id, event, url, referrer, props, ts)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(siteId).slice(0, 80),
    String(sessionId).slice(0, 40),
    event,
    typeof url === "string" ? url.slice(0, 500) : null,
    typeof referrer === "string" ? referrer.slice(0, 300) : null,
    props ? JSON.stringify(props).slice(0, 500) : null,
    typeof ts === "number" ? ts : Date.now()
  );

  // 204 No Content — tracker uses sendBeacon, no response body needed
  res.status(204).end();
});

// ── GET /api/stats/:siteId — summary for dashboard ────────────────────────
router.get("/stats/:siteId", (req: Request, res: Response) => {
  const { siteId } = req.params;
  const db = getDb();

  const totalPageviews  = (db.prepare("SELECT COUNT(*) as n FROM events WHERE site_id=? AND event='pageview'").get(siteId) as any).n;
  const uniqueSessions  = (db.prepare("SELECT COUNT(DISTINCT session_id) as n FROM events WHERE site_id=?").get(siteId) as any).n;
  const buyClicks       = (db.prepare("SELECT COUNT(*) as n FROM events WHERE site_id=? AND event='buy_click'").get(siteId) as any).n;
  const walletConnects  = (db.prepare("SELECT COUNT(*) as n FROM events WHERE site_id=? AND event='wallet_connect'").get(siteId) as any).n;

  // Daily pageviews — last 30 days
  const daily = db.prepare(`
    SELECT date(created_at) as day, COUNT(*) as views
    FROM events
    WHERE site_id=? AND event='pageview'
      AND ts >= ?
    GROUP BY day
    ORDER BY day ASC
  `).all(siteId, Date.now() - 30 * 86400_000) as { day: string; views: number }[];

  // Top referrers
  const referrers = db.prepare(`
    SELECT referrer, COUNT(*) as n
    FROM events
    WHERE site_id=? AND referrer IS NOT NULL AND event='pageview'
    GROUP BY referrer
    ORDER BY n DESC
    LIMIT 10
  `).all(siteId) as { referrer: string; n: number }[];

  // Event breakdown
  const eventBreakdown = db.prepare(`
    SELECT event, COUNT(*) as n
    FROM events
    WHERE site_id=?
    GROUP BY event
    ORDER BY n DESC
  `).all(siteId) as { event: string; n: number }[];

  res.json({
    siteId,
    summary: { totalPageviews, uniqueSessions, buyClicks, walletConnects },
    daily,
    referrers,
    eventBreakdown,
  });
});

// ── GET /api/sites — list all tracked sites ───────────────────────────────
router.get("/sites", (req: Request, res: Response) => {
  const sites = getDb().prepare(`
    SELECT site_id, COUNT(*) as total_events, MAX(created_at) as last_seen
    FROM events
    GROUP BY site_id
    ORDER BY last_seen DESC
  `).all() as { site_id: string; total_events: number; last_seen: string }[];

  res.json({ sites });
});

// Serve tracker.js as static file
router.get("/tracker.js", (req: Request, res: Response) => {
  const trackerPath = require("path").join(__dirname, "../../../tracker/tracker.js");
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(trackerPath);
});
