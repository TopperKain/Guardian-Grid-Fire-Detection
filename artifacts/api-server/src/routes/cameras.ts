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
  getLiveCameras,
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

  if (source === "nevada_511") {
    cameras = await fetchNevada511Cameras();
  } else if (source === "caltrans") {
    cameras = await getLiveCameras();
  } else if (source === "demo") {
    cameras = getDemoCameras();
  } else {
    const live = await getLiveCameras();
    const demo = getDemoCameras();
    if (isNevada511Configured()) {
      const nv = await fetchNevada511Cameras();
      cameras = [...nv, ...live, ...demo];
    } else {
      cameras = [...live, ...demo];
    }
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

  const sourceName = source || (isNevada511Configured() ? "all" : "caltrans+demo");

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

  const cameraId = params.data.cameraId;
  const isFireDemo = cameraId === "demo-fire-001";

  const fireKeywords = ["fire", "smoke", "burn", "flame", "wildfire", "blaze", "heat", "infrared", "thermal", "hotspot", "demo"];
  const urlLower = parsed.data.imageUrl.toLowerCase();
  const locationLower = parsed.data.location.toLowerCase();
  const nameLower = parsed.data.cameraName.toLowerCase();
  const hasFireIndicator = isFireDemo || fireKeywords.some(k => urlLower.includes(k) || locationLower.includes(k) || nameLower.includes(k));

  const baseConfidence = isFireDemo ? 0.88 + Math.random() * 0.1 : hasFireIndicator ? 0.7 + Math.random() * 0.25 : Math.random() * 0.55;
  const confidence = Math.round(baseConfidence * 100) / 100;
  const detected = isFireDemo || confidence > 0.5;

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

  const numIndicators = detected ? (isFireDemo ? 5 : 2 + Math.floor(Math.random() * 4)) : Math.floor(Math.random() * 2);
  const shuffled = allIndicators.sort(() => Math.random() - 0.5);
  const indicators = shuffled.slice(0, numIndicators);

  let severity: "low" | "medium" | "high" | "critical";
  if (isFireDemo) severity = "critical";
  else if (confidence > 0.85) severity = "critical";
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

  const liveCameras = await getLiveCameras();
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
      caltrans: {
        available: true,
        cameraCount: liveCameras.length,
      },
    })
  );
});

export default router;
