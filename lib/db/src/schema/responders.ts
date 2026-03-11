import { pgTable, text, serial, timestamp, doublePrecision, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const unitTypeEnum = pgEnum("unit_type", ["fire_department", "emergency_services", "forest_service", "police"]);

export const respondersTable = pgTable("responders", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  unitType: unitTypeEnum("unit_type").notNull(),
  contactPhone: text("contact_phone").notNull(),
  contactEmail: text("contact_email").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  region: text("region").notNull(),
  available: boolean("available").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertResponderSchema = createInsertSchema(respondersTable).omit({ id: true, createdAt: true });
export type InsertResponder = z.infer<typeof insertResponderSchema>;
export type Responder = typeof respondersTable.$inferSelect;
