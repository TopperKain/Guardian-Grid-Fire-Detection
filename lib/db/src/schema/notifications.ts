import { pgTable, text, serial, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const priorityEnum = pgEnum("priority", ["normal", "urgent", "emergency"]);
export const notificationStatusEnum = pgEnum("notification_status", ["sent", "delivered", "read"]);

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  alertId: integer("alert_id").notNull(),
  responderId: integer("responder_id").notNull(),
  responderName: text("responder_name").notNull(),
  message: text("message").notNull(),
  priority: priorityEnum("priority").notNull(),
  status: notificationStatusEnum("notification_status").notNull().default("sent"),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ id: true, sentAt: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notificationsTable.$inferSelect;
