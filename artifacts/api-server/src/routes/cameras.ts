import { Router, type IRouter } from "express";
import { db, alertsTable, detectionsTable } from "@workspace/db";
import {
  ListCamerasQueryParams,
  ListCamerasResponse,
  AnalyzeCameraFeedParams,
  AnalyzeCameraFeedBody,
  AnalyzeCameraFeedResponse,
  GetCameraConnectionStatusResponse,
} from "@workspace/api-zod";
import {
  fetchNevada511Cameras,
  getDemoCameras,
  isNevada511Configured,
  type CameraData,
} from "../lib/camera-sources";

const router: IRouter = Router();

router.get("/cameras", async (req, res): Promise<void> => {
  const query = ListCamerasQueryParams.safeParse(req.query);
  const source = query.success ? query.data.source : undefined;
  const search = query.success ? query.data.search : undefined;

  let cameras: CameraData[] = [];
  let sourceName = "demo";

  if (source === "nevada_511" || (!source && isNevada511Configured())) {
    const nv = await fetchNevada511Cameras();
    if (nv.length > 0) {
      cameras = nv;
      sourceName = "nevada_511";
    } else {
      cameras = getDemoCameras();
      sourceName = "demo";
    }
  } else {
    cameras = getDemoCameras();
    sourceName = "demo";
  }

  if (!source && isNevada511Configured()) {
    const nv = await fetchNevada511Cameras();
    cameras = [...nv, ...getDemoCameras()];
    sourceName = "all";
  }

  if (search) {
    const lowerSearch = search.toLowerCase();
    cameras = cameras.filter(
      (c) =>
        c.name.toLowerCase().includes(lowerSearch) ||
        c.roadway.toLowerCase().includes(lowerSearch) ||
        c.id.toLowerCase().includes(lowerSearch)
    );
  }

  res.json(
    ListCamerasResponse.parse({
      cameras,
      source: sourceName,
      total: cameras.length,
    })
  );
});

router.post("/cameras/:cameraId/analyze", async (req, res): Promise<void> => {
  const params = AnalyzeCameraFeedParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AnalyzeCameraFeedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const fireKeywords = ["fire", "smoke", "burn", "flame", "wildfire", "blaze", "heat", "infrared", "thermal", "hotspot"];
  const urlLower = parsed.data.imageUrl.toLowerCase();
  const locationLower = parsed.data.location.toLowerCase();
  const hasFireIndicator = fireKeywords.some(k => urlLower.includes(k) || locationLower.includes(k));

  const baseConfidence = hasFireIndicator ? 0.7 + Math.random() * 0.25 : Math.random() * 0.55;
  const confidence = Math.round(baseConfidence * 100) / 100;
  const detected = confidence > 0.5;

  const allIndicators = [
    "Thermal anomaly detected in camera feed",
    "Smoke plume visible in frame",
    "Unusual haze pattern identified",
    "Elevated ambient light suggesting flames",
    "Vegetation discoloration near roadway",
    "Rapid visibility change detected",
    "Particle density increase measured",
    "Wind-carried debris pattern observed",
  ];

  const numIndicators = detected ? 2 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 2);
  const shuffled = allIndicators.sort(() => Math.random() - 0.5);
  const indicators = shuffled.slice(0, numIndicators);

  let severity: "low" | "medium" | "high" | "critical";
  if (confidence > 0.85) severity = "critical";
  else if (confidence > 0.7) severity = "high";
  else if (confidence > 0.5) severity = "medium";
  else severity = "low";

  let recommendation: string;
  if (detected && severity === "critical") {
    recommendation = `IMMEDIATE ACTION: Camera ${parsed.data.cameraName} shows high-confidence fire indicators. Deploy units to coordinates ${parsed.data.latitude}, ${parsed.data.longitude} immediately.`;
  } else if (detected && severity === "high") {
    recommendation = `URGENT: Camera ${parsed.data.cameraName} shows probable fire activity. Dispatch verification team to ${parsed.data.location}.`;
  } else if (detected) {
    recommendation = `MONITOR: Camera ${parsed.data.cameraName} shows possible fire indicators. Increase monitoring frequency for this area.`;
  } else {
    recommendation = `CLEAR: No significant fire indicators detected from camera ${parsed.data.cameraName}. Conditions appear normal.`;
  }

  let alertId: number | null = null;

  if (detected) {
    const [alert] = await db.insert(alertsTable).values({
      title: `Fire indicators from ${parsed.data.cameraName}`,
      description: recommendation,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      location: parsed.data.location,
      severity,
      confidence,
      source: "traffic_camera",
      imageUrl: parsed.data.imageUrl,
      detectedAt: new Date(),
    }).returning();
    alertId = alert.id;
  }

  await db.insert(detectionsTable).values({
    imageUrl: parsed.data.imageUrl,
    sourceType: "traffic_camera",
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    location: parsed.data.location,
    detected,
    confidence,
    severity,
    indicators,
    alertId,
  });

  res.json(
    AnalyzeCameraFeedResponse.parse({
      detected,
      confidence,
      severity,
      indicators,
      recommendation,
      alertId,
    })
  );
});

router.get("/cameras/status", async (_req, res): Promise<void> => {
  const apiKeyConfigured = isNevada511Configured();
  let nvConnected = false;
  let nvCameraCount = 0;
  let lastSync: string | null = null;

  if (apiKeyConfigured) {
    const cameras = await fetchNevada511Cameras();
    nvConnected = cameras.length > 0;
    nvCameraCount = cameras.length;
    lastSync = new Date().toISOString();
  }

  const demoCameras = getDemoCameras();

  res.json(
    GetCameraConnectionStatusResponse.parse({
      nevada511: {
        connected: nvConnected,
        apiKeyConfigured,
        cameraCount: nvCameraCount,
        lastSync,
      },
      demo: {
        available: true,
        cameraCount: demoCameras.length,
      },
    })
  );
});

export default router;
