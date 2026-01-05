// src/db/schema.ts - NEW FILE
import { pgTable, serial, integer, boolean, timestamp, text } from 'drizzle-orm/pg-core';

export const healthReadings = pgTable('health_readings', {
  id: serial('id').primaryKey(),
  heartRate: integer('heart_rate').notNull(),
  spo2: integer('spo2').notNull(),
  fingerDetected: boolean('finger_detected').notNull(),
  motionDetected: boolean('motion_detected').notNull(),
  motionCount: integer('motion_count').notNull(),
  criticalAlert: boolean('critical_alert').notNull(),
  lastAlert: text('last_alert').notNull(),
  uptime: integer('uptime').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

export type HealthReading = typeof healthReadings.$inferSelect;
export type NewHealthReading = typeof healthReadings.$inferInsert;