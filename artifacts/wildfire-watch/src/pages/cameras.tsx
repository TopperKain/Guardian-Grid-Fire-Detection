import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Camera,
  Wifi,
  MapPin,
  AlertTriangle,
  Loader2,
  Video,
  Flame,
  Shield,
  Clock,
  Activity,
  Play,
  X,
  Eye,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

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
  videoClipUrl: string | null;
}

interface AutoScanStatus {
  running: boolean;
  intervalSeconds: number;
  lastScanAt: string | null;
  totalScans: number;
  totalDetections: number;
  lastResults: ScanResult[];
  allResults: ScanResult[];
  camerasMonitored: number;
}

export default function CamerasPage() {
  const queryClient = useQueryClient();
  const [videoModal, setVideoModal] = useState<ScanResult | null>(null);

  const { data: autoScanStatus, isLoading } = useQuery<AutoScanStatus>({
    queryKey: ["auto-scan-status"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/cameras/auto-scan`);
      return res.json() as Promise<AutoScanStatus>;
    },
    refetchInterval: 15000,
  });

  const fireDetections = autoScanStatus?.lastResults || [];
  const totalMonitored = autoScanStatus?.camerasMonitored || 0;

  const lastScanTime = autoScanStatus?.lastScanAt
    ? new Date(autoScanStatus.lastScanAt).toLocaleTimeString()
    : "Pending...";

  const nextScanIn = autoScanStatus?.lastScanAt
    ? Math.max(0, Math.ceil(
        (new Date(autoScanStatus.lastScanAt).getTime() + (autoScanStatus.intervalSeconds * 1000) - Date.now()) / 1000
      ))
    : null;

  return (
    <Layout>
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          Guardian Grid — Fire Detections
        </h1>
        <p className="text-muted-foreground mt-1">
          Live fire detections within 30mi of Doral Academy of Northern Nevada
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
              <Camera className="w-3.5 h-3.5" />
              <span>{totalMonitored} cameras monitored</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-red-400" />
              <span>{fireDetections.length} active fires</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              <span>{autoScanStatus?.totalScans || 0} scans total</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10">
              <Flame className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Active Fires</p>
              <p className="text-xs text-muted-foreground">
                {fireDetections.length} fire{fireDetections.length !== 1 ? "s" : ""} detected
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <MapPin className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Coverage Zone</p>
              <p className="text-xs text-muted-foreground">
                30mi radius · Doral Academy
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10">
              <Video className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Video Footage</p>
              <p className="text-xs text-muted-foreground">
                {fireDetections.filter(d => d.videoClipUrl).length} clips available
              </p>
            </div>
          </div>
        </Card>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : fireDetections.length === 0 ? (
        <Card className="p-12 text-center bg-card">
          <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-lg font-semibold text-foreground">No Active Fires</p>
          <p className="text-muted-foreground mt-1">All cameras within range show clear conditions. Monitoring continues.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {fireDetections.map((detection) => (
            <Card
              key={detection.cameraId}
              className="overflow-hidden bg-card border-destructive/50 shadow-lg shadow-destructive/10 transition-all duration-300"
            >
              <div className="aspect-video bg-secondary/50 relative overflow-hidden">
                {detection.videoClipUrl ? (
                  <video
                    src={detection.videoClipUrl}
                    className="absolute inset-0 w-full h-full object-cover"
                    muted
                    autoPlay
                    loop
                    playsInline
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-red-900/80 via-orange-900/60 to-yellow-900/40 flex items-center justify-center">
                    <div className="text-center">
                      <Flame className="w-12 h-12 text-orange-400 mx-auto mb-2 animate-pulse" />
                      <p className="text-xs text-orange-200 font-semibold">FIRE DETECTED</p>
                    </div>
                  </div>
                )}

                <div className="absolute top-2 right-2 flex gap-1.5">
                  <Badge
                    variant="default"
                    className="text-[10px] bg-red-500/80 text-white border-red-500/50"
                  >
                    <Flame className="w-3 h-3 mr-1" />
                    FIRE
                  </Badge>
                  <Badge
                    variant="default"
                    className={`text-[10px] border-0 ${
                      detection.severity === "critical"
                        ? "bg-red-600/90 text-white"
                        : detection.severity === "high"
                        ? "bg-orange-500/90 text-white"
                        : "bg-yellow-500/90 text-black"
                    }`}
                  >
                    {detection.severity.toUpperCase()}
                  </Badge>
                </div>

                <Badge
                  variant="secondary"
                  className="absolute top-2 left-2 text-[10px] border-0 bg-red-600/80 text-white"
                >
                  <Wifi className="w-3 h-3 mr-1" />
                  LIVE
                </Badge>

                {detection.videoClipUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute bottom-2 right-2 bg-black/60 hover:bg-black/80 text-white text-xs px-3 py-1 h-auto"
                    onClick={() => setVideoModal(detection)}
                  >
                    <Play className="w-3 h-3 mr-1" />
                    Watch Footage
                  </Button>
                )}
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold text-sm text-foreground truncate">{detection.cameraName}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Reno, NV</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg border bg-destructive/5 border-destructive/20">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                      <span className="text-xs font-semibold text-destructive">
                        FIRE DETECTED — {detection.severity.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Confidence: {Math.round(detection.confidence * 100)}%
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">
                      Detected {new Date(detection.scannedAt).toLocaleTimeString()}
                    </span>
                  </div>
                  {detection.indicators.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {detection.indicators.slice(0, 3).map((ind, i) => (
                        <Badge key={i} variant="secondary" className="text-[9px]">
                          {ind}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {detection.videoClipUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs border-orange-500/30 hover:bg-orange-500/10 text-orange-400"
                      onClick={() => setVideoModal(detection)}
                    >
                      <Video className="w-3.5 h-3.5 mr-1.5" />
                      View Clip
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs border-red-500/30 hover:bg-red-500/10 text-red-400"
                    onClick={() => setVideoModal(detection)}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1.5" />
                    Live Feed
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!videoModal} onOpenChange={() => setVideoModal(null)}>
        <DialogContent className="max-w-3xl bg-card border-border p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Flame className="w-5 h-5 text-red-500" />
              {videoModal?.cameraName} — Live Fire Footage
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 space-y-4">
            {videoModal?.videoClipUrl ? (
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <video
                  src={videoModal.videoClipUrl}
                  className="w-full h-full object-cover"
                  controls
                  autoPlay
                  loop
                  playsInline
                />
              </div>
            ) : (
              <div className="aspect-video bg-gradient-to-br from-red-900/80 via-orange-900/60 to-yellow-900/40 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <Flame className="w-16 h-16 text-orange-400 mx-auto mb-3 animate-pulse" />
                  <p className="text-orange-200 font-semibold">Live camera feed</p>
                  <p className="text-xs text-orange-300/70 mt-1">Fire detected at this location</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-secondary/30 rounded-lg">
                <p className="text-muted-foreground text-xs">Severity</p>
                <p className="font-semibold text-red-400 uppercase">{videoModal?.severity}</p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg">
                <p className="text-muted-foreground text-xs">Confidence</p>
                <p className="font-semibold">{videoModal ? Math.round(videoModal.confidence * 100) : 0}%</p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg col-span-2">
                <p className="text-muted-foreground text-xs">Recommendation</p>
                <p className="text-sm mt-1">{videoModal?.recommendation}</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
