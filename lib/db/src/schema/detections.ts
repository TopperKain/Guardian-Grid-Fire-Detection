import { pgTable, text, serial, timestamp, doublePrecision, boolean, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { severityEnum } from "./alerts";

export const sourceTypeEnum = pgEnum("source_type", ["satellite", "traffic_camera"]);

export const detectionsTable = pgTable("detections", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  sourceType: sourceTypeEnum("source_type").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  location: text("location").notNull(),
  detected: boolean("detected").notNull(),
  confidence: doublePrecision("confidence").notNull(),
  severity: severityEnum("severity").notNull(),
  indicators: text("indicators").array().notNull(),
  alertId: integer("alert_id"),
  analyzedAt: timestamp("analyzed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDetectionSchema = createInsertSchema(detectionsTable).omit({ id: true, analyzedAt: true });
export type InsertDetection = z.infer<typeof insertDetectionSchema>;
export type Detection = typeof detectionsTable.$inferSelect;
