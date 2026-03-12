import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
} from "lucide-react";

function isPlaceholderImage(img: HTMLImageElement): boolean {
  try {
    const canvas = document.createElement("canvas");
    const size = 16;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const pixelCount = size * size;

    let totalBrightness = 0;
    for (let i = 0; i < data.length; i += 4) {
      totalBrightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    const avgBrightness = totalBrightness / pixelCount;
    return avgBrightness > 200;
  } catch {
    return false;
  }
}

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

interface AnalysisResult {
  detected: boolean;
  confidence: number;
  severity: string;
  indicators: string[];
  recommendation: string;
  alertId: number | null;
}

export default function CamerasPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<Record<string, AnalysisResult>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [unavailable, setUnavailable] = useState<Record<string, boolean>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>, cameraId: string) => {
    const img = e.currentTarget;
    if (isPlaceholderImage(img)) {
      setUnavailable((prev) => ({ ...prev, [cameraId]: true }));
    }
  }, []);

  const { data: camerasData, isLoading } = useQuery<CamerasResponse>({
    queryKey: ["cameras", searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.set("search", searchTerm);
      const res = await fetch(`${BASE}/api/cameras?${params.toString()}`);
      return res.json() as Promise<CamerasResponse>;
    },
  });

  const { data: connectionStatus } = useQuery<ConnectionStatus>({
    queryKey: ["cameras-status"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/cameras/status`);
      return res.json() as Promise<ConnectionStatus>;
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: async (camera: CameraItem) => {
      const res = await fetch(`${BASE}/api/cameras/${camera.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: camera.imageUrl || `https://camera-feed/${camera.id}`,
          cameraName: camera.name,
          latitude: camera.latitude,
          longitude: camera.longitude,
          location: `${camera.roadway}, California`,
        }),
      });
      return res.json() as Promise<AnalysisResult>;
    },
    onSuccess: (data, camera) => {
      setAnalysisResults((prev) => ({ ...prev, [camera.id]: data }));
      setAnalyzingId(null);
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["detections"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });

      if (data.detected) {
        toast({
          title: `Fire indicators detected!`,
          description: `${camera.name} - ${data.severity.toUpperCase()} severity (${Math.round(data.confidence * 100)}% confidence)`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "All clear",
          description: `No fire indicators found from ${camera.name}`,
        });
      }
    },
    onError: () => {
      setAnalyzingId(null);
      toast({
        title: "Analysis failed",
        description: "Could not analyze camera feed. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAnalyze = (camera: CameraItem) => {
    setAnalyzingId(camera.id);
    analyzeMutation.mutate(camera);
  };

  const allCameras = camerasData?.cameras || [];
  const cameras = allCameras.filter(c => !unavailable[c.id]);
  const liveCount = cameras.filter(c => c.sourceType === "live").length;
  const demoCount = cameras.filter(c => c.sourceType === "demo").length;

  return (
    <Layout>
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Live Cameras</h1>
        <p className="text-muted-foreground mt-1">
          Monitor traffic and highway cameras for wildfire indicators
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10">
              <Wifi className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Caltrans Live</p>
              <p className="text-xs text-muted-foreground">
                {connectionStatus?.caltrans?.cameraCount || liveCount} live camera feeds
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
                {demoCount} simulated fire scenario
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <ScanEye className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm">Total Cameras</p>
              <p className="text-xs text-muted-foreground">
                {camerasData?.total || 0} cameras available
              </p>
            </div>
          </div>
        </Card>
      </div>

      {!connectionStatus?.nevada511?.apiKeyConfigured && (
        <Card className="p-4 bg-blue-500/5 border-blue-500/20">
          <div className="flex items-start gap-3">
            <Settings className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-sm text-blue-400">Nevada 511 Available</p>
              <p className="text-xs text-muted-foreground mt-1">
                Add more cameras by connecting to Nevada's highway system.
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
          placeholder="Search cameras by name, road, or ID..."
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
            const result = analysisResults[camera.id];
            const isAnalyzing = analyzingId === camera.id;
            const isDemo = camera.sourceType === "demo";
            const hasImage = camera.imageUrl && !imgErrors[camera.id];

            return (
              <Card
                key={camera.id}
                className={`overflow-hidden bg-card border-border transition-all duration-300 ${
                  result?.detected ? "border-destructive/50 shadow-lg shadow-destructive/10" : ""
                } ${isDemo ? "border-orange-500/30" : ""}`}
              >
                <div className="aspect-video bg-secondary/50 relative overflow-hidden">
                  {isDemo ? (
                    <div className="absolute inset-0 bg-gradient-to-br from-red-900/80 via-orange-900/60 to-yellow-900/40 flex items-center justify-center">
                      <div className="text-center">
                        <Flame className="w-12 h-12 text-orange-400 mx-auto mb-2 animate-pulse" />
                        <p className="text-xs text-orange-200 font-semibold">FIRE SIMULATION</p>
                        <p className="text-[10px] text-orange-300/70 mt-0.5">Demo scenario — click Analyze</p>
                      </div>
                    </div>
                  ) : hasImage ? (
                    <img
                      src={camera.imageUrl!}
                      alt={`Live feed: ${camera.name}`}
                      crossOrigin="anonymous"
                      className="absolute inset-0 w-full h-full object-cover"
                      onLoad={(e) => handleImageLoad(e, camera.id)}
                      onError={() => setImgErrors((prev) => ({ ...prev, [camera.id]: true }))}
                    />
                  ) : camera.videoUrl ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                      <Video className="w-10 h-10 text-muted-foreground" />
                      <span className="absolute bottom-2 left-2 text-xs text-muted-foreground bg-black/60 px-2 py-1 rounded">
                        HLS Stream Available
                      </span>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Camera className="w-10 h-10 text-muted-foreground/30" />
                    </div>
                  )}

                  {hasImage && !isDemo && (
                    <span className="absolute bottom-2 left-2 text-[10px] text-white bg-black/70 px-2 py-1 rounded flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" />
                      Updates every 5 min
                    </span>
                  )}

                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <Badge
                      variant={camera.status === "online" ? "default" : "secondary"}
                      className={`text-[10px] ${
                        camera.status === "online"
                          ? "bg-green-500/20 text-green-400 border-green-500/30"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {camera.status === "online" ? (
                        <Wifi className="w-3 h-3 mr-1" />
                      ) : (
                        <WifiOff className="w-3 h-3 mr-1" />
                      )}
                      {camera.status}
                    </Badge>
                  </div>

                  <Badge
                    variant="secondary"
                    className={`absolute top-2 left-2 text-[10px] border-0 ${
                      isDemo
                        ? "bg-orange-500/80 text-white"
                        : camera.source === "nevada_511"
                        ? "bg-blue-500/80 text-white"
                        : "bg-green-600/80 text-white"
                    }`}
                  >
                    {isDemo ? "DEMO" : camera.source === "nevada_511" ? "NV 511" : "LIVE"}
                  </Badge>

                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                      <div className="text-center">
                        <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-2" />
                        <p className="text-xs text-white">Analyzing feed...</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm text-foreground truncate">{camera.name}</h3>
                    <div className="flex items-center gap-1.5 mt-1">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{camera.roadway}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {camera.latitude.toFixed(4)}, {camera.longitude.toFixed(4)}
                    </p>
                  </div>

                  {result && (
                    <div
                      className={`p-3 rounded-lg border ${
                        result.detected
                          ? "bg-destructive/5 border-destructive/20"
                          : "bg-green-500/5 border-green-500/20"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        {result.detected ? (
                          <AlertTriangle className="w-4 h-4 text-destructive" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        )}
                        <span
                          className={`text-xs font-semibold ${
                            result.detected ? "text-destructive" : "text-green-500"
                          }`}
                        >
                          {result.detected ? `FIRE DETECTED - ${result.severity.toUpperCase()}` : "ALL CLEAR"}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Confidence: {Math.round(result.confidence * 100)}%
                      </p>
                      {result.indicators.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {result.indicators.slice(0, 3).map((ind, i) => (
                            <Badge key={i} variant="secondary" className="text-[9px]">
                              {ind}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <Button
                    size="sm"
                    className="w-full"
                    variant={result?.detected ? "destructive" : isDemo ? "outline" : "default"}
                    onClick={() => handleAnalyze(camera)}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <ScanEye className="w-4 h-4 mr-2" />
                        {result ? "Re-analyze Feed" : isDemo ? "Run Fire Demo" : "Analyze for Wildfire"}
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
