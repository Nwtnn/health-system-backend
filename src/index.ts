import { Hono } from "hono";
import { cors } from "hono/cors";
import { dataSchema } from "./schema";
import { vValidator } from "@hono/valibot-validator";
import { db } from "./db";
import { healthReadings } from "./db/schema";
import { desc, gte, sql } from "drizzle-orm";

const app = new Hono();

app.use("/*", cors());

app.get("/", (c) => {
  return c.json({
    message: "Healthcare IoT API with PostgreSQL",
    version: "1.0.0",
    database: "Connected",
    endpoints: {
      about: "GET /about",
      post_data: "POST /data",
      get_latest: "GET /data/latest",
      get_history: "GET /data/history?hours=24&limit=100",
      get_stats: "GET /data/stats?hours=24",
      get_alerts: "GET /data/alerts?limit=50",
      get_count: "GET /data/count",
    }
  });
});

app.get("/about", (c) => {
  return c.json({
    name: "newton",
    project: "Healthcare IoT System",
    database: "PostgreSQL + Drizzle ORM",
  });
});

app.post("/data", vValidator("json", dataSchema), async (c) => {
  try {
    const data = c.req.valid("json");
    
    const [inserted] = await db.insert(healthReadings).values({
      heartRate: data.heartRate,
      spo2: data.spo2,
      fingerDetected: data.fingerDetected,
      motionDetected: data.motionDetected,
      motionCount: data.motionCount,
      criticalAlert: data.criticalAlert,
      lastAlert: data.lastAlert,
      uptime: data.uptime,
    }).returning();


    if (data.criticalAlert) {
      console.log("CRITICAL ALERT:", data.lastAlert);
    }

    return c.json({
      success: true,
      message: "Data received and stored in PostgreSQL",
      id: inserted.id,
      timestamp: inserted.timestamp,
    });
  } catch (error) {
    console.error("Database error:", error);
    return c.json({
      success: false,
      error: String(error),
    }, 500);
  }
});

app.get("/data/latest", async (c) => {
  try {
    const [latest] = await db
      .select()
      .from(healthReadings)
      .orderBy(desc(healthReadings.timestamp))
      .limit(1);

    if (!latest) {
      return c.json({ 
        success: false,
        message: "No data available yet" 
      }, 404);
    }

    return c.json({
      success: true,
      data: latest,
    });
  } catch (error) {
    return c.json({ 
      success: false,
      error: String(error) 
    }, 500);
  }
});

app.get("/data/history", async (c) => {
  try {
    const hours = parseInt(c.req.query("hours") || "24");
    const limit = parseInt(c.req.query("limit") || "100");
    
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const history = await db
      .select()
      .from(healthReadings)
      .where(gte(healthReadings.timestamp, since))
      .orderBy(desc(healthReadings.timestamp))
      .limit(limit);

    return c.json({
      success: true,
      count: history.length,
      hours,
      data: history,
    });
  } catch (error) {
    return c.json({ 
      success: false,
      error: String(error) 
    }, 500);
  }
});

app.get("/data/stats", async (c) => {
  try {
    const hours = parseInt(c.req.query("hours") || "24");
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const stats = await db
      .select({
        avgHeartRate: sql<number>`ROUND(AVG(${healthReadings.heartRate}))`,
        minHeartRate: sql<number>`MIN(${healthReadings.heartRate})`,
        maxHeartRate: sql<number>`MAX(${healthReadings.heartRate})`,
        avgSpo2: sql<number>`ROUND(AVG(${healthReadings.spo2}))`,
        minSpo2: sql<number>`MIN(${healthReadings.spo2})`,
        maxSpo2: sql<number>`MAX(${healthReadings.spo2})`,
        totalReadings: sql<number>`COUNT(*)`,
        criticalAlerts: sql<number>`SUM(CASE WHEN ${healthReadings.criticalAlert} THEN 1 ELSE 0 END)`,
        motionEvents: sql<number>`SUM(${healthReadings.motionCount})`,
      })
      .from(healthReadings)
      .where(gte(healthReadings.timestamp, since));

    return c.json({
      success: true,
      period: `${hours} hours`,
      statistics: stats[0],
    });
  } catch (error) {
    return c.json({ 
      success: false,
      error: String(error) 
    }, 500);
  }
});

app.get("/data/alerts", async (c) => {
  try {
    const limit = parseInt(c.req.query("limit") || "50");
    
    const alerts = await db
      .select()
      .from(healthReadings)
      .where(sql`${healthReadings.criticalAlert} = true`)
      .orderBy(desc(healthReadings.timestamp))
      .limit(limit);

    return c.json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (error) {
    return c.json({ 
      success: false,
      error: String(error) 
    }, 500);
  }
});

app.get("/data/count", async (c) => {
  try {
    const result = await db
      .select({
        total: sql<number>`COUNT(*)`,
        withFingerDetected: sql<number>`COUNT(*) FILTER (WHERE ${healthReadings.fingerDetected} = true)`,
        criticalAlerts: sql<number>`COUNT(*) FILTER (WHERE ${healthReadings.criticalAlert} = true)`,
      })
      .from(healthReadings);

    return c.json({
      success: true,
      counts: result[0],
    });
  } catch (error) {
    return c.json({ 
      success: false,
      error: String(error) 
    }, 500);
  }
});

export default app;