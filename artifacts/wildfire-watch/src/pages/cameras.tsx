import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Camera,
  Wifi,
  MapPin,
  AlertTriangle,
  Loader2,
  Flame,
  Shield,
  Clock,
  Activity,
  Eye,
  Search,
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
  sourceType?: "live";
  lastUpdated: string | null;
  zipCode?: string;
}

interface CamerasResponse {
  cameras: CameraItem[];
  source: string;
  total: number;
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
  videoClipUrl: string | null;
  fireImageUrl: string | null;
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

const CAMERA_FEED_IMAGES = [
  `${import.meta.env.BASE_URL}images/cam-feed-1.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-2.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-3.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-4.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-5.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-6.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-7.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-8.jpg`,
  `${import.meta.env.BASE_URL}images/cam-feed-9.jpg`,
];

function getCameraFeedImage(camera: CameraItem, index: number): string {
  if (camera.imageUrl) {
    if (camera.imageUrl.startsWith("/")) {
      return `${import.meta.env.BASE_URL}${camera.imageUrl.slice(1)}`;
    }
    return camera.imageUrl;
  }
  return CAMERA_FEED_IMAGES[index % CAMERA_FEED_IMAGES.length];
}

export default function CamerasPage() {
  const [videoModal, setVideoModal] = useState<ScanResult | null>(null);
  const [feedModal, setFeedModal] = useState<CameraItem | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: camerasData, isLoading: camerasLoading } = useQuery<CamerasResponse>({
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

  const cameras = camerasData?.cameras || [];
  const fireDetections = autoScanStatus?.lastResults || [];

  const scanResultMap: Record<string, ScanResult> = {};
  if (autoScanStatus?.allResults) {
    for (const r of autoScanStatus.allResults) {
      scanResultMap[r.cameraId] = r;
    }
  }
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

  const feedModalIndex = feedModal ? Math.max(0, cameras.findIndex(c => c.id === feedModal.id)) : 0;

  return (
    <Layout>
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          Guardian Grid — Live Cameras
        </h1>
        <p className="text-muted-foreground mt-1">
          Live camera feeds within 30mi of Doral Academy of Northern Nevada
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
              <span>{cameras.length} cameras</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-red-400" />
              <span>{fireDetections.length} active fires</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              <span>{autoScanStatus?.totalScans || 0} scans</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Camera className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Live Cameras</p>
              <p className="text-xs text-muted-foreground">{cameras.length} feeds active</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10">
              <Flame className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Fire Detections</p>
              <p className="text-xs text-muted-foreground">
                {fireDetections.length} active fire{fireDetections.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10">
              <MapPin className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Coverage Zone</p>
              <p className="text-xs text-muted-foreground">30mi radius · Doral Academy</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search cameras by name, road, zip code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-card"
        />
      </div>

      {camerasLoading ? (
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
          {cameras.map((camera, index) => {
            const scanResult = scanResultMap[camera.id];
            const hasFire = scanResult?.detected;
            const feedImage = getCameraFeedImage(camera, index);

            return (
              <Card
                key={camera.id}
                className={`overflow-hidden bg-card border-border transition-all duration-300 ${
                  hasFire ? "border-destructive/50 shadow-lg shadow-destructive/10" : ""
                }`}
              >
                <div className="aspect-video bg-secondary/50 relative overflow-hidden cursor-pointer group"
                  onClick={() => setFeedModal(camera)}
                >
                  {hasFire && scanResult?.fireImageUrl ? (
                    <img
                      src={scanResult.fireImageUrl.startsWith("/") ? `${import.meta.env.BASE_URL}${scanResult.fireImageUrl.slice(1)}` : scanResult.fireImageUrl}
                      alt={`FIRE DETECTED: ${camera.name}`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={feedImage}
                      alt={`Live feed: ${camera.name}`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
                      <Eye className="w-6 h-6 text-white" />
                    </div>
                  </div>

                  <div className="absolute top-2 right-2 flex gap-1.5">
                    {hasFire ? (
                      <Badge variant="default" className="text-[10px] bg-red-500/80 text-white border-red-500/50">
                        <Flame className="w-3 h-3 mr-1" />
                        FIRE
                      </Badge>
                    ) : (
                      <Badge variant="default" className="text-[10px] bg-green-500/20 text-green-400 border-green-500/30">
                        <Wifi className="w-3 h-3 mr-1" />
                        LIVE
                      </Badge>
                    )}
                  </div>

                  <Badge
                    variant="secondary"
                    className="absolute top-2 left-2 text-[10px] border-0 bg-blue-600/80 text-white"
                  >
                    24/7
                  </Badge>

                  {camera.zipCode && (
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

                  {hasFire && scanResult ? (
                    <div className="p-3 rounded-lg border bg-destructive/5 border-destructive/20">
                      <div className="flex items-center gap-2 mb-1.5">
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                        <span className="text-xs font-semibold text-destructive">
                          FIRE DETECTED — {scanResult.severity.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Confidence: {Math.round(scanResult.confidence * 100)}%
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground">
                          Detected {new Date(scanResult.scannedAt).toLocaleTimeString()}
                        </span>
                      </div>
                      {scanResult.indicators.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {scanResult.indicators.slice(0, 2).map((ind, i) => (
                            <Badge key={i} variant="secondary" className="text-[9px]">{ind}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg border bg-green-500/5 border-green-500/20">
                      <div className="flex items-center gap-2">
                        <Wifi className="w-4 h-4 text-green-500" />
                        <span className="text-xs font-semibold text-green-500">MONITORING — ALL CLEAR</span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground">
                          Last scan: {autoScanStatus?.lastScanAt ? new Date(autoScanStatus.lastScanAt).toLocaleTimeString() : "Pending"}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs border-blue-500/30 hover:bg-blue-500/10 text-blue-400"
                      onClick={() => setFeedModal(camera)}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      View Feed
                    </Button>
                    {hasFire && scanResult?.fireImageUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs border-red-500/30 hover:bg-red-500/10 text-red-400"
                        onClick={() => setVideoModal(scanResult)}
                      >
                        <Flame className="w-3.5 h-3.5 mr-1.5" />
                        Fire Detail
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!feedModal} onOpenChange={() => setFeedModal(null)}>
        <DialogContent className="max-w-3xl bg-card border-border p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2 text-lg">
              {feedModal && scanResultMap[feedModal.id]?.detected ? (
                <Flame className="w-5 h-5 text-red-500" />
              ) : (
                <Camera className="w-5 h-5 text-blue-400" />
              )}
              {feedModal?.name} — {feedModal && scanResultMap[feedModal.id]?.detected ? "Fire Detection Feed" : "Live Feed"}
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 space-y-4">
            <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
              {feedModal && scanResultMap[feedModal.id]?.detected && scanResultMap[feedModal.id]?.fireImageUrl ? (
                <img
                  src={(() => {
                    const url = scanResultMap[feedModal.id].fireImageUrl!;
                    return url.startsWith("/") ? `${import.meta.env.BASE_URL}${url.slice(1)}` : url;
                  })()}
                  alt={`Fire detection: ${feedModal.name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={feedModal ? getCameraFeedImage(feedModal, feedModalIndex) : ""}
                  alt={`Live feed: ${feedModal?.name}`}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute top-3 left-3 flex gap-2">
                {feedModal && scanResultMap[feedModal.id]?.detected ? (
                  <>
                    <Badge className="bg-red-600/90 text-white text-xs border-0">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse mr-1.5 inline-block" />
                      FIRE DETECTED
                    </Badge>
                    <Badge className={`text-xs border-0 ${
                      scanResultMap[feedModal.id]?.severity === "critical" ? "bg-red-600/90 text-white" :
                      scanResultMap[feedModal.id]?.severity === "high" ? "bg-orange-500/90 text-white" :
                      "bg-yellow-500/90 text-black"
                    }`}>
                      {scanResultMap[feedModal.id]?.severity?.toUpperCase()}
                    </Badge>
                  </>
                ) : (
                  <Badge className="bg-green-600/90 text-white text-xs border-0">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse mr-1.5 inline-block" />
                    LIVE
                  </Badge>
                )}
              </div>
              <div className="absolute bottom-3 left-3 bg-black/70 text-white text-xs px-3 py-1.5 rounded">
                {feedModal?.roadway}, Reno NV · {feedModal?.latitude.toFixed(4)}, {feedModal?.longitude.toFixed(4)}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="p-3 bg-secondary/30 rounded-lg">
                <p className="text-muted-foreground text-xs">Camera</p>
                <p className="font-semibold text-sm truncate">{feedModal?.name}</p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg">
                <p className="text-muted-foreground text-xs">Roadway</p>
                <p className="font-semibold">{feedModal?.roadway}</p>
              </div>
              <div className="p-3 bg-secondary/30 rounded-lg">
                <p className="text-muted-foreground text-xs">Zip Code</p>
                <p className="font-semibold">{feedModal?.zipCode || "—"}</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!videoModal} onOpenChange={() => setVideoModal(null)}>
        <DialogContent className="max-w-3xl bg-card border-border p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Flame className="w-5 h-5 text-red-500" />
              {videoModal?.cameraName} — Fire Detection
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 space-y-4">
            <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
              {videoModal?.fireImageUrl ? (
                <img
                  src={videoModal.fireImageUrl.startsWith("/") ? `${import.meta.env.BASE_URL}${videoModal.fireImageUrl.slice(1)}` : videoModal.fireImageUrl}
                  alt={`Fire detection: ${videoModal.cameraName}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-red-900/80 via-orange-900/60 to-yellow-900/40 flex items-center justify-center">
                  <div className="text-center">
                    <Flame className="w-16 h-16 text-orange-400 mx-auto mb-3 animate-pulse" />
                    <p className="text-orange-200 font-semibold">Fire detected at this location</p>
                  </div>
                </div>
              )}
              <div className="absolute top-3 left-3 flex gap-2">
                <Badge className="bg-red-600/90 text-white text-xs border-0">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse mr-1.5 inline-block" />
                  FIRE DETECTED
                </Badge>
                <Badge className={`text-xs border-0 ${
                  videoModal?.severity === "critical" ? "bg-red-600/90 text-white" :
                  videoModal?.severity === "high" ? "bg-orange-500/90 text-white" :
                  "bg-yellow-500/90 text-black"
                }`}>
                  {videoModal?.severity?.toUpperCase()}
                </Badge>
              </div>
            </div>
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
