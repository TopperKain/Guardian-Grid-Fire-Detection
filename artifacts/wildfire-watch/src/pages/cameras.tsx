import { useState } from "react";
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
          location: `${camera.roadway}, ${camera.source === "nevada_511" ? "Nevada" : "California"}`,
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

  const cameras = camerasData?.cameras || [];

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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${connectionStatus?.nevada511?.connected ? "bg-green-500/10" : "bg-yellow-500/10"}`}>
                {connectionStatus?.nevada511?.connected ? (
                  <Wifi className="w-5 h-5 text-green-500" />
                ) : (
                  <Settings className="w-5 h-5 text-yellow-500" />
                )}
              </div>
              <div>
                <p className="font-semibold text-sm">Nevada 511</p>
                <p className="text-xs text-muted-foreground">
                  {connectionStatus?.nevada511?.apiKeyConfigured
                    ? `Connected - ${connectionStatus.nevada511.cameraCount} cameras`
                    : "API key not configured"}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-card border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Radio className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-sm">Demo Cameras</p>
              <p className="text-xs text-muted-foreground">
                {connectionStatus?.demo?.cameraCount || 0} simulated cameras active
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
        <Card className="p-4 bg-yellow-500/5 border-yellow-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-sm text-yellow-500">Connect to Nevada 511</p>
              <p className="text-xs text-muted-foreground mt-1">
                To view live traffic cameras from Nevada's highway system, add your free API key.
                Register at{" "}
                <a
                  href="https://www.nvroads.com/developers/doc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  nvroads.com/developers
                </a>{" "}
                and set the <code className="bg-secondary px-1.5 py-0.5 rounded text-xs">NEVADA_511_API_KEY</code> environment variable. Demo cameras are available in the meantime.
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

            return (
              <Card
                key={camera.id}
                className={`overflow-hidden bg-card border-border transition-all duration-300 ${
                  result?.detected ? "border-destructive/50 shadow-lg shadow-destructive/10" : ""
                }`}
              >
                <div className="aspect-video bg-secondary/50 relative flex items-center justify-center">
                  {camera.videoUrl ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                      <Video className="w-10 h-10 text-muted-foreground" />
                      <span className="absolute bottom-2 left-2 text-xs text-muted-foreground bg-black/60 px-2 py-1 rounded">
                        HLS Stream Available
                      </span>
                    </div>
                  ) : (
                    <>
                      <Camera className="w-10 h-10 text-muted-foreground/30" />
                      <span className="absolute bottom-2 left-2 text-xs text-muted-foreground bg-black/60 px-2 py-1 rounded">
                        Camera Feed
                      </span>
                    </>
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
                    className="absolute top-2 left-2 text-[10px] bg-black/60 text-white border-0"
                  >
                    {camera.source === "nevada_511" ? "NV 511" : "DEMO"}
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
                    variant={result?.detected ? "destructive" : "default"}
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
                        {result ? "Re-analyze Feed" : "Analyze for Wildfire"}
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
