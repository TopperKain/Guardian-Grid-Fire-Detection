import React, { useState } from "react";
import { 
  useAnalyzeImage, 
  useListDetections, 
  AnalyzeImageBodySourceType,
  getListDetectionsQueryKey,
  getGetDashboardStatsQueryKey,
  getListAlertsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Camera, Search, Sparkles, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { SeverityBadge } from "@/components/badges";

export default function DetectionsPage() {
  const { data: detections, isLoading: listLoading } = useListDetections();
  const analyzeMutation = useAnalyzeImage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [imageUrl, setImageUrl] = useState(`${import.meta.env.BASE_URL}images/satellite-placeholder.png`);
  const [sourceType, setSourceType] = useState<AnalyzeImageBodySourceType>(AnalyzeImageBodySourceType.satellite);
  
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return;

    try {
      const res = await analyzeMutation.mutateAsync({
        data: {
          imageUrl,
          sourceType,
          latitude: 39.0968 + (Math.random() * 2 - 1),
          longitude: -120.0324 + (Math.random() * 2 - 1),
          location: "Tahoe National Forest Region"
        }
      });

      queryClient.invalidateQueries({ queryKey: getListDetectionsQueryKey() });
      if (res.detected) {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        toast({ 
          title: "Fire Detected!", 
          description: `Confidence: ${(res.confidence * 100).toFixed(1)}%. Alert created automatically.`,
          variant: "destructive"
        });
      } else {
        toast({ 
          title: "Analysis Complete", 
          description: "No fire indicators detected in this image."
        });
      }
    } catch (err) {
      toast({ title: "Analysis Failed", description: "Could not process the image.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white flex items-center gap-3">
          <Camera className="text-primary" />
          Image Analysis Engine
        </h1>
        <p className="text-muted-foreground mt-2">Run AI-powered detection on satellite and camera feeds.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Analysis Form */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Submit Imagery</CardTitle>
            <CardDescription>Input a feed URL to analyze for thermal and smoke signatures.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAnalyze} className="space-y-6">
              <div className="space-y-2">
                <Label>Image / Feed URL</Label>
                <div className="flex gap-2">
                  <Input 
                    value={imageUrl} 
                    onChange={(e) => setImageUrl(e.target.value)} 
                    placeholder="https://..." 
                    className="bg-background border-border"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Source Type</Label>
                <Select value={sourceType} onValueChange={(v) => setSourceType(v as any)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={AnalyzeImageBodySourceType.satellite}>Satellite (MODIS/VIIRS)</SelectItem>
                    <SelectItem value={AnalyzeImageBodySourceType.traffic_camera}>Traffic Camera</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {imageUrl && (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-border">
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  {analyzeMutation.isPending && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-primary">
                      <Sparkles className="w-8 h-8 animate-pulse mb-2" />
                      <span className="font-semibold tracking-widest uppercase text-sm">Analyzing Signatures...</span>
                    </div>
                  )}
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary/90 text-white glow-red"
                disabled={analyzeMutation.isPending || !imageUrl}
              >
                {analyzeMutation.isPending ? "Processing..." : "Run Analysis"}
                {!analyzeMutation.isPending && <Search className="w-4 h-4 ml-2" />}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Recent Detections */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Analysis History</CardTitle>
            <CardDescription>Recent imagery processed by the engine.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {listLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading history...</div>
            ) : detections?.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No past detections</div>
            ) : (
              detections?.map((det) => (
                <div key={det.id} className="flex gap-4 p-4 rounded-xl bg-secondary/30 border border-border">
                  <div className="w-20 h-20 shrink-0 rounded-lg overflow-hidden border border-border bg-background">
                    <img src={det.imageUrl} alt="thumbnail" className="w-full h-full object-cover opacity-80" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold text-sm text-white flex items-center gap-2">
                        {det.detected ? (
                          <><AlertCircle className="w-4 h-4 text-red-500" /> Fire Detected</>
                        ) : (
                          <><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Clear</>
                        )}
                      </h4>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(det.analyzedAt), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{det.location}</p>
                    <div className="flex items-center gap-2 pt-1">
                      {det.detected && <SeverityBadge severity={det.severity} />}
                      <span className="text-xs px-2 py-0.5 rounded bg-background/50 text-muted-foreground">
                        Conf: {(det.confidence * 100).toFixed(0)}%
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-background/50 text-muted-foreground capitalize">
                        {det.sourceType.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// Needed for rendering icons above
import { CheckCircle2 } from "lucide-react";
