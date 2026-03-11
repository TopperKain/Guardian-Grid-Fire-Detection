import { Router, type IRouter } from "express";
import { eq, count, desc, and, gte } from "drizzle-orm";
import { db, alertsTable, detectionsTable, respondersTable, notificationsTable } from "@workspace/db";
import { GetDashboardStatsResponse, ListAlertsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalAlertsResult] = await db.select({ count: count() }).from(alertsTable);
  const [activeAlertsResult] = await db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.status, "active"));
  const [criticalAlertsResult] = await db.select({ count: count() }).from(alertsTable).where(and(eq(alertsTable.severity, "critical"), eq(alertsTable.status, "active")));
  const [resolvedTodayResult] = await db.select({ count: count() }).from(alertsTable).where(and(eq(alertsTable.status, "resolved"), gte(alertsTable.updatedAt, today)));
  const [totalDetectionsResult] = await db.select({ count: count() }).from(detectionsTable);
  const [positiveDetectionsResult] = await db.select({ count: count() }).from(detectionsTable).where(eq(detectionsTable.detected, true));
  const [availableRespondersResult] = await db.select({ count: count() }).from(respondersTable).where(eq(respondersTable.available, true));
  const [totalRespondersResult] = await db.select({ count: count() }).from(respondersTable);
  const [notificationsSentResult] = await db.select({ count: count() }).from(notificationsTable);

  const recentAlerts = await db
    .select()
    .from(alertsTable)
    .orderBy(desc(alertsTable.createdAt))
    .limit(5);

  const stats = {
    totalAlerts: totalAlertsResult.count,
    activeAlerts: activeAlertsResult.count,
    criticalAlerts: criticalAlertsResult.count,
    resolvedToday: resolvedTodayResult.count,
    totalDetections: totalDetectionsResult.count,
    positiveDetections: positiveDetectionsResult.count,
    availableResponders: availableRespondersResult.count,
    totalResponders: totalRespondersResult.count,
    notificationsSent: notificationsSentResult.count,
    recentAlerts: ListAlertsResponse.parse(recentAlerts),
  };

  res.json(GetDashboardStatsResponse.parse(stats));
});

export default router;
