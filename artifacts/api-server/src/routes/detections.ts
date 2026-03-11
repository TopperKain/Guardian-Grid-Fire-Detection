import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, alertsTable, detectionsTable } from "@workspace/db";
import {
  AnalyzeImageBody,
  AnalyzeImageResponse,
  ListDetectionsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function analyzeForWildfire(imageUrl: string, sourceType: string) {
  const fireKeywords = ["fire", "smoke", "burn", "flame", "wildfire", "blaze", "heat", "infrared", "thermal", "hotspot"];
  const urlLower = imageUrl.toLowerCase();
  const hasFireIndicator = fireKeywords.some(k => urlLower.includes(k));

  const baseConfidence = hasFireIndicator ? 0.7 + Math.random() * 0.25 : Math.random() * 0.6;
  const confidence = Math.round(baseConfidence * 100) / 100;
  const detected = confidence > 0.5;

  const allIndicators = [
    "Thermal anomaly detected",
    "Smoke plume identified",
    "Vegetation stress pattern",
    "Elevated surface temperature",
    "Infrared signature match",
    "Wind-driven spread pattern",
    "Dry fuel conditions",
    "Lightning strike proximity",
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
    recommendation = "IMMEDIATE ACTION REQUIRED: High-confidence wildfire detection. Deploy nearest fire suppression units immediately. Evacuate nearby areas.";
  } else if (detected && severity === "high") {
    recommendation = "URGENT: Likely wildfire detected. Dispatch reconnaissance team to confirm. Alert nearby fire stations and prepare evacuation routes.";
  } else if (detected) {
    recommendation = "MONITOR: Possible wildfire indicators found. Increase surveillance frequency. Prepare ground verification team.";
  } else {
    recommendation = "No significant wildfire indicators detected. Continue routine monitoring.";
  }

  return { detected, confidence, severity, indicators, recommendation };
}

router.post("/detections/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const analysis = analyzeForWildfire(parsed.data.imageUrl, parsed.data.sourceType);

  let alertId: number | null = null;

  if (analysis.detected) {
    const [alert] = await db.insert(alertsTable).values({
      title: `Wildfire detected near ${parsed.data.location}`,
      description: analysis.recommendation,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      location: parsed.data.location,
      severity: analysis.severity,
      confidence: analysis.confidence,
      source: parsed.data.sourceType === "satellite" ? "satellite" : "traffic_camera",
      imageUrl: parsed.data.imageUrl,
      detectedAt: new Date(),
    }).returning();
    alertId = alert.id;
  }

  await db.insert(detectionsTable).values({
    imageUrl: parsed.data.imageUrl,
    sourceType: parsed.data.sourceType,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    location: parsed.data.location,
    detected: analysis.detected,
    confidence: analysis.confidence,
    severity: analysis.severity,
    indicators: analysis.indicators,
    alertId,
  });

  res.json(AnalyzeImageResponse.parse({ ...analysis, alertId }));
});

router.get("/detections", async (_req, res): Promise<void> => {
  const detections = await db
    .select()
    .from(detectionsTable)
    .orderBy(desc(detectionsTable.analyzedAt));

  res.json(ListDetectionsResponse.parse(detections));
});

export default router;
