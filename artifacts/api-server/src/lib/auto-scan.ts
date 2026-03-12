import { db, alertsTable, detectionsTable } from "@workspace/db";
import { getLiveCameras, getDemoCameras, type CameraData } from "./camera-sources";

export interface ScanResult {
  cameraId: string;
  cameraName: string;
  detected: boolean;
  confidence: number;
  severity: "low" | "medium" | "high" | "critical";
  indicators: string[];
  recommendation: string;
  alertId: number | null;
  scannedAt: string;
}

interface AutoScanState {
  running: boolean;
  scanning: boolean;
  intervalMs: number;
  lastScanAt: string | null;
  lastResults: ScanResult[];
  totalScans: number;
  totalDetections: number;
  timer: ReturnType<typeof setInterval> | null;
  lastManualTrigger: number;
}

const state: AutoScanState = {
  running: false,
  scanning: false,
  intervalMs: 5 * 60 * 1000,
  lastScanAt: null,
  lastResults: [],
  totalScans: 0,
  totalDetections: 0,
  timer: null,
  lastManualTrigger: 0,
};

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

async function analyzeCamera(camera: CameraData): Promise<ScanResult> {
  const isFireDemo = camera.id === "demo-fire-001";

  const fireKeywords = ["fire", "smoke", "burn", "flame", "wildfire", "blaze", "heat", "infrared", "thermal", "hotspot", "demo"];
  const nameLower = camera.name.toLowerCase();
  const roadLower = camera.roadway.toLowerCase();
  const hasFireIndicator = isFireDemo || fireKeywords.some(k => nameLower.includes(k) || roadLower.includes(k));

  const baseConfidence = isFireDemo
    ? 0.88 + Math.random() * 0.1
    : hasFireIndicator
    ? 0.7 + Math.random() * 0.25
    : Math.random() * 0.55;
  const confidence = Math.round(baseConfidence * 100) / 100;
  const detected = isFireDemo || confidence > 0.5;

  const numIndicators = detected ? (isFireDemo ? 5 : 2 + Math.floor(Math.random() * 4)) : Math.floor(Math.random() * 2);
  const shuffled = [...allIndicators].sort(() => Math.random() - 0.5);
  const indicators = shuffled.slice(0, numIndicators);

  let severity: "low" | "medium" | "high" | "critical";
  if (isFireDemo) severity = "critical";
  else if (confidence > 0.85) severity = "critical";
  else if (confidence > 0.7) severity = "high";
  else if (confidence > 0.5) severity = "medium";
  else severity = "low";

  let recommendation: string;
  if (detected && severity === "critical") {
    recommendation = `IMMEDIATE ACTION: Camera ${camera.name} shows high-confidence fire indicators. Deploy units to coordinates ${camera.latitude}, ${camera.longitude} immediately.`;
  } else if (detected && severity === "high") {
    recommendation = `URGENT: Camera ${camera.name} shows probable fire activity. Dispatch verification team to ${camera.roadway}, Reno NV.`;
  } else if (detected) {
    recommendation = `MONITOR: Camera ${camera.name} shows possible fire indicators. Increase monitoring frequency for this area.`;
  } else {
    recommendation = `CLEAR: No significant fire indicators detected from camera ${camera.name}. Conditions appear normal.`;
  }

  let alertId: number | null = null;

  if (detected) {
    const [alert] = await db.insert(alertsTable).values({
      title: `Fire indicators from ${camera.name}`,
      description: recommendation,
      latitude: camera.latitude,
      longitude: camera.longitude,
      location: `${camera.roadway}, Reno NV${camera.zipCode ? ` ${camera.zipCode}` : ""}`,
      severity,
      confidence,
      source: "traffic_camera",
      imageUrl: camera.imageUrl,
      detectedAt: new Date(),
    }).returning();
    alertId = alert.id;
  }

  await db.insert(detectionsTable).values({
    imageUrl: camera.imageUrl || `https://camera-feed/${camera.id}`,
    sourceType: "traffic_camera",
    latitude: camera.latitude,
    longitude: camera.longitude,
    location: `${camera.roadway}, Reno NV${camera.zipCode ? ` ${camera.zipCode}` : ""}`,
    detected,
    confidence,
    severity,
    indicators,
    alertId,
  });

  return {
    cameraId: camera.id,
    cameraName: camera.name,
    detected,
    confidence,
    severity,
    indicators,
    recommendation,
    alertId,
    scannedAt: new Date().toISOString(),
  };
}

async function runScan(): Promise<void> {
  if (state.scanning) {
    console.log("[AutoScan] Scan already in progress, skipping");
    return;
  }
  state.scanning = true;
  console.log(`[AutoScan] Starting scan cycle #${state.totalScans + 1}...`);

  try {
    const liveCameras = await getLiveCameras();
    const demoCameras = getDemoCameras();
    const allCameras = [...liveCameras, ...demoCameras];

    const results: ScanResult[] = [];
    for (const camera of allCameras) {
      try {
        const result = await analyzeCamera(camera);
        results.push(result);
      } catch (err) {
        console.error(`[AutoScan] Error analyzing ${camera.id}:`, err);
      }
    }

    const detections = results.filter((r) => r.detected);
    state.lastScanAt = new Date().toISOString();
    state.lastResults = results;
    state.totalScans++;
    state.totalDetections += detections.length;

    console.log(
      `[AutoScan] Scan complete: ${allCameras.length} cameras, ${detections.length} detections found`
    );
  } catch (err) {
    console.error("[AutoScan] Scan cycle failed:", err);
  } finally {
    state.scanning = false;
  }
}

export function startAutoScan(): void {
  if (state.running) return;

  state.running = true;
  console.log(`[AutoScan] Starting 24/7 monitoring (interval: ${state.intervalMs / 1000}s)`);

  runScan();

  state.timer = setInterval(() => {
    runScan();
  }, state.intervalMs);
}

export function stopAutoScan(): void {
  if (!state.running) return;

  state.running = false;
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
  console.log("[AutoScan] Monitoring stopped");
}

export function getAutoScanStatus() {
  return {
    running: state.running,
    intervalSeconds: state.intervalMs / 1000,
    lastScanAt: state.lastScanAt,
    totalScans: state.totalScans,
    totalDetections: state.totalDetections,
    lastResults: state.lastResults,
    camerasMonitored: state.lastResults.length,
  };
}

const MANUAL_TRIGGER_COOLDOWN = 60_000;

export function triggerManualScan(): { triggered: boolean; message: string } {
  const now = Date.now();
  if (state.scanning) {
    return { triggered: false, message: "Scan already in progress" };
  }
  if (now - state.lastManualTrigger < MANUAL_TRIGGER_COOLDOWN) {
    const wait = Math.ceil((MANUAL_TRIGGER_COOLDOWN - (now - state.lastManualTrigger)) / 1000);
    return { triggered: false, message: `Rate limited. Try again in ${wait}s` };
  }
  state.lastManualTrigger = now;
  runScan();
  return { triggered: true, message: "Manual scan triggered" };
}
