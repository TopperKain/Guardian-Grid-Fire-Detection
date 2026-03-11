import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, respondersTable, notificationsTable } from "@workspace/db";
import {
  ListRespondersResponse,
  ListRespondersResponseItem,
  CreateResponderBody,
  NotifyResponderParams,
  NotifyResponderBody,
  NotifyResponderResponse,
  ListNotificationsQueryParams,
  ListNotificationsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/responders", async (_req, res): Promise<void> => {
  const responders = await db
    .select()
    .from(respondersTable)
    .orderBy(respondersTable.name);

  res.json(ListRespondersResponse.parse(responders));
});

router.post("/responders", async (req, res): Promise<void> => {
  const parsed = CreateResponderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [responder] = await db.insert(respondersTable).values(parsed.data).returning();

  res.status(201).json(ListRespondersResponseItem.parse(responder));
});

router.post("/responders/:id/notify", async (req, res): Promise<void> => {
  const params = NotifyResponderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = NotifyResponderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [responder] = await db
    .select()
    .from(respondersTable)
    .where(eq(respondersTable.id, params.data.id));

  if (!responder) {
    res.status(404).json({ error: "Responder not found" });
    return;
  }

  const [notification] = await db.insert(notificationsTable).values({
    alertId: parsed.data.alertId,
    responderId: responder.id,
    responderName: responder.name,
    message: parsed.data.message,
    priority: parsed.data.priority,
  }).returning();

  res.json(NotifyResponderResponse.parse(notification));
});

router.get("/notifications", async (req, res): Promise<void> => {
  const query = ListNotificationsQueryParams.safeParse(req.query);

  let notificationsQuery = db
    .select()
    .from(notificationsTable)
    .orderBy(desc(notificationsTable.sentAt));

  if (query.success && query.data.alertId) {
    const results = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.alertId, query.data.alertId))
      .orderBy(desc(notificationsTable.sentAt));
    res.json(ListNotificationsResponse.parse(results));
    return;
  }

  const results = await notificationsQuery;
  res.json(ListNotificationsResponse.parse(results));
});

export default router;
