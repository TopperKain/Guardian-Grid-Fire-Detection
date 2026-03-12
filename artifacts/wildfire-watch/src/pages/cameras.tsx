import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Camera,
  Search,
  Wifi,
  WifiOff,
  ScanEye,
  MapPin,
  Radio,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Settings,
  Video,
  Flame,
  RefreshCw,
  Shield,
  Clock,
  Activity,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface CameraItem {
  id: string;
  name: string;
  roadway: string;
  latitude: number;
  longitude: number;
  imageUrl: string | null;
  videoUrl: string | null;
  status: string;
  source: string;
  sourceType?: "live" | "demo";
  lastUpdated: string | null;
  zipCode?: string;
}

interface CamerasResponse {
  cameras: CameraItem[];
  source: string;
  total: number;
}

interface ConnectionStatus {
  nevada511: {
    connected: boolean;
    apiKeyConfigured: boolean;
    cameraCount: number;
    lastSync?: string | null;
  };
  demo: {
    available: boolean;
    cameraCount: number;
  };
  caltrans?: {
    available: boolean;
    cameraCount: number;
  };
}

interface ScanResult {
  cameraId: string;
  cameraName: string;
  detected: boolean;
  confidence: number;
  severity: string;
  indicators: string[];
  recommendation: string;
  alertId: number | null;
  scannedAt: string;
}

interface AutoScanStatus {
  running: boolean;
  intervalSeconds: number;
  lastScanAt: string | null;
  totalScans: number;
  totalDetections: number;
  lastResults: ScanResult[];
  camerasMonitored: number;
}

const RENO_ZIP_CODES = [
  "89501", "89513", "89515", "89519", "89523",
  "89533", "89555", "89557", "89570", "89595", "89599",
];

export default function CamerasPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: camerasData, isLoading } = useQuery<CamerasResponse>({
    queryKey: ["cameras", searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.set("search", searchTerm);
      const res = await fetch(`${BASE}/api/cameras?${params.toString()}`);
      return res.json() as Promise<CamerasResponse>;
    },
  });

  const { data: autoScanStatus } = useQuery<AutoScanStatus>({
    queryKey: ["auto-scan-status"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/cameras/auto-scan`);
      return res.json() as Promise<AutoScanStatus>;
    },
    refetchInterval: 15000,
  });

  const { data: connectionStatus } = useQuery<ConnectionStatus>({
    queryKey: ["cameras-status"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/cameras/status`);
      return res.json() as Promise<ConnectionStatus>;
    },
  });

  useEffect(() => {
    if (!autoScanStatus?.lastResults) return;
    const detections = autoScanStatus.lastResults.filter((r) => r.detected);
    if (detections.length > 0 && autoScanStatus.totalScans > 0) {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["detections"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    }
  }, [autoScanStatus?.lastScanAt]);

  const allCameras = camerasData?.cameras || [];
  const cameras = allCameras;
  const liveCount = cameras.filter((c) => c.sourceType === "live").length;
  const demoCount = cameras.filter((c) => c.sourceType === "demo").length;

  const scanResultMap: Record<string, ScanResult> = {};
  if (autoScanStatus?.lastResults) {
    for (const r of autoScanStatus.lastResults) {
      scanResultMap[r.cameraId] = r;
    }
  }

  const lastScanTime = autoScanStatus?.lastScanAt
    ? new Date(autoScanStatus.lastScanAt).toLocaleTimeString()
    : "Pending...";

  const nextScanIn = autoScanStatus?.lastScanAt
    ? Math.max(0, Math.ceil(
        (new Date(autoScanStatus.lastScanAt).getTime() + (autoScanStatus.intervalSeconds * 1000) - Date.now()) / 1000
      ))
    : null;

  const activeDetections = autoScanStatus?.lastResults?.filter((r) => r.detected).length || 0;

  return (
    <Layout>
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          Reno, Nevada — Wildfire Watch
        </h1>
        <p className="text-muted-foreground mt-1">
          24/7 automated monitoring across {RENO_ZIP_CODES.length} zip codes in the Reno area
        </p>
      </div>

      <Card className="p-4 bg-card border-border">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${autoScanStatus?.running ? "bg-green-500/10" : "bg-yellow-500/10"}`}>
              <Shield className={`w-5 h-5 ${autoScanStatus?.running ? "text-green-500" : "text-yellow-500"}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-sm">
                  {autoScanStatus?.running ? "Auto-Scan Active" : "Auto-Scan Starting..."}
                </p>
                {autoScanStatus?.running && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Scanning every {autoScanStatus?.intervalSeconds ? Math.round(autoScanStatus.intervalSeconds / 60) : 5} min
                {" · "}Last scan: {lastScanTime}
                {nextScanIn !== null && nextScanIn > 0 && ` · Next in ${Math.floor(nextScanIn / 60)}m ${nextScanIn % 60}s`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              <span>{autoScanStatus?.totalScans || 0} scans completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
              <span>{autoScanStatus?.totalDetections || 0} total detections</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <MapPin className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Reno Cameras</p>
              <p className="text-xs text-muted-foreground">
                {liveCount} monitoring points
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10">
              <ScanEye className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Zip Codes</p>
              <p className="text-xs text-muted-foreground">
                {RENO_ZIP_CODES.length} zones covered
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${activeDetections > 0 ? "bg-red-500/10" : "bg-green-500/10"}`}>
              {activeDetections > 0 ? (
                <AlertTriangle className="w-5 h-5 text-red-500" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              )}
            </div>
            <div>
              <p className="font-semibold text-sm">
                {activeDetections > 0 ? "Detections Active" : "All Clear"}
              </p>
              <p className="text-xs text-muted-foreground">
                {activeDetections > 0 ? `${activeDetections} active alerts` : "No threats detected"}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10">
              <Flame className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Fire Demo</p>
              <p className="text-xs text-muted-foreground">
                {demoCount} simulated scenario
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {RENO_ZIP_CODES.map((zip) => (
          <Badge key={zip} variant="secondary" className="text-[10px] bg-secondary/50">
            {zip}
          </Badge>
        ))}
      </div>

      {!connectionStatus?.nevada511?.apiKeyConfigured && (
        <Card className="p-4 bg-blue-500/5 border-blue-500/20">
          <div className="flex items-start gap-3">
            <Settings className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-sm text-blue-400">Nevada 511 Integration</p>
              <p className="text-xs text-muted-foreground mt-1">
                Connect to Nevada's live highway camera system for real-time video feeds in the Reno area.
                Register at{" "}
                <a
                  href="https://www.nvroads.com/developers/doc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  nvroads.com/developers
                </a>{" "}
                and set the <code className="bg-secondary px-1.5 py-0.5 rounded text-xs">NEVADA_511_API_KEY</code> environment variable.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search cameras by name, road, zip code, or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-card"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : cameras.length === 0 ? (
        <Card className="p-12 text-center bg-card">
          <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No cameras found</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {cameras.map((camera) => {
            const scanResult = scanResultMap[camera.id];
            const isDemo = camera.sourceType === "demo";

            return (
              <Card
                key={camera.id}
                className={`overflow-hidden bg-card border-border transition-all duration-300 ${
                  scanResult?.detected ? "border-destructive/50 shadow-lg shadow-destructive/10" : ""
                } ${isDemo ? "border-orange-500/30" : ""}`}
              >
                <div className="aspect-video bg-secondary/50 relative overflow-hidden">
                  {isDemo ? (
                    <div className="absolute inset-0 bg-gradient-to-br from-red-900/80 via-orange-900/60 to-yellow-900/40 flex items-center justify-center">
                      <div className="text-center">
                        <Flame className="w-12 h-12 text-orange-400 mx-auto mb-2 animate-pulse" />
                        <p className="text-xs text-orange-200 font-semibold">FIRE SIMULATION</p>
                        <p className="text-[10px] text-orange-300/70 mt-0.5">Auto-analyzed every scan cycle</p>
                      </div>
                    </div>
                  ) : camera.imageUrl ? (
                    <img
                      src={camera.imageUrl}
                      alt={`Live feed: ${camera.name}`}
                      crossOrigin="anonymous"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                      <div className="text-center">
                        <Camera className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
                        <p className="text-[10px] text-muted-foreground/60">Monitoring Point</p>
                        <p className="text-[9px] text-muted-foreground/40 mt-0.5">Connect NV 511 for live feed</p>
                      </div>
                    </div>
                  )}

                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <Badge
                      variant="default"
                      className="text-[10px] bg-green-500/20 text-green-400 border-green-500/30"
                    >
                      <Wifi className="w-3 h-3 mr-1" />
                      monitoring
                    </Badge>
                  </div>

                  <Badge
                    variant="secondary"
                    className={`absolute top-2 left-2 text-[10px] border-0 ${
                      isDemo
                        ? "bg-orange-500/80 text-white"
                        : "bg-blue-600/80 text-white"
                    }`}
                  >
                    {isDemo ? "DEMO" : "24/7"}
                  </Badge>

                  {camera.zipCode && !isDemo && (
                    <span className="absolute bottom-2 left-2 text-[10px] text-white bg-black/70 px-2 py-1 rounded flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      ZIP {camera.zipCode}
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm text-foreground truncate">{camera.name}</h3>
                    <div className="flex items-center gap-1.5 mt-1">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{camera.roadway}, Reno NV</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {camera.latitude.toFixed(4)}, {camera.longitude.toFixed(4)}
                    </p>
                  </div>

                  {scanResult ? (
                    <div
                      className={`p-3 rounded-lg border ${
                        scanResult.detected
                          ? "bg-destructive/5 border-destructive/20"
                          : "bg-green-500/5 border-green-500/20"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          {scanResult.detected ? (
                            <AlertTriangle className="w-4 h-4 text-destructive" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                          )}
                          <span
                            className={`text-xs font-semibold ${
                              scanResult.detected ? "text-destructive" : "text-green-500"
                            }`}
                          >
                            {scanResult.detected ? `FIRE DETECTED — ${scanResult.severity.toUpperCase()}` : "ALL CLEAR"}
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Confidence: {Math.round(scanResult.confidence * 100)}%
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground">
                          Scanned {new Date(scanResult.scannedAt).toLocaleTimeString()}
                        </span>
                      </div>
                      {scanResult.indicators.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {scanResult.indicators.slice(0, 3).map((ind, i) => (
                            <Badge key={i} variant="secondary" className="text-[9px]">
                              {ind}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg border bg-secondary/30 border-border">
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
                        <span className="text-xs text-muted-foreground">Awaiting first scan...</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <RefreshCw className="w-3 h-3" />
                    <span>Auto-analyzed every {autoScanStatus?.intervalSeconds ? Math.round(autoScanStatus.intervalSeconds / 60) : 5} minutes</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
