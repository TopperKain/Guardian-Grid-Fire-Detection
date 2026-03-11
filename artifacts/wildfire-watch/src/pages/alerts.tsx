import React, { useState } from "react";
import { 
  useListAlerts, 
  useUpdateAlert, 
  AlertSeverity, 
  AlertStatus,
  getListAlertsQueryKey,
  getGetDashboardStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { SeverityBadge, StatusBadge } from "@/components/badges";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { ShieldAlert, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AlertsPage() {
  const [statusFilter, setStatusFilter] = useState<AlertStatus | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "all">("all");
  
  const { data: alerts, isLoading } = useListAlerts({
    status: statusFilter === "all" ? undefined : statusFilter,
    severity: severityFilter === "all" ? undefined : severityFilter,
  });

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white flex items-center gap-3">
            <ShieldAlert className="text-primary" />
            Alert Management
          </h1>
          <p className="text-muted-foreground mt-2">Track, update, and resolve active wildfire alerts.</p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-full md:w-[180px] bg-card border-border">
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.values(AlertStatus).map(s => (
                <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as any)}>
            <SelectTrigger className="w-full md:w-[180px] bg-card border-border">
              <SelectValue placeholder="Filter Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              {Object.values(AlertSeverity).map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading alerts...</div>
        ) : alerts?.length === 0 ? (
          <Card className="glass-card border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <CheckCircle2 className="w-16 h-16 text-emerald-500/50 mb-4" />
              <h3 className="text-xl font-semibold text-white">No Alerts Found</h3>
              <p className="text-muted-foreground">There are no alerts matching your current filters.</p>
            </CardContent>
          </Card>
        ) : (
          alerts?.map((alert) => (
            <AlertRow key={alert.id} alert={alert} />
          ))
        )}
      </div>
    </Layout>
  );
}

function AlertRow({ alert }: { alert: any }) {
  const queryClient = useQueryClient();
  const updateMutation = useUpdateAlert();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const handleUpdateStatus = async (newStatus: AlertStatus) => {
    try {
      await updateMutation.mutateAsync({
        id: alert.id,
        data: { status: newStatus }
      });
      toast({ title: "Status Updated", description: `Alert marked as ${newStatus}` });
      setOpen(false);
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    } catch (err) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  return (
    <Card className="glass-card hover:bg-secondary/30 transition-colors">
      <CardContent className="p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <SeverityBadge severity={alert.severity} />
            <StatusBadge status={alert.status} />
            <span className="text-xs text-muted-foreground ml-auto md:ml-0">
              {format(new Date(alert.detectedAt), "MMM d, yyyy HH:mm")}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white">{alert.title}</h3>
          <p className="text-sm text-slate-300 max-w-2xl">{alert.description}</p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
            <span>📍 {alert.location}</span>
            <span>🎯 {(alert.confidence * 100).toFixed(1)}% Confidence</span>
            <span className="capitalize">📡 {alert.source.replace('_', ' ')}</span>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full md:w-auto border-primary/20 hover:bg-primary/10">
              Manage Alert
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-border sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Manage Alert: #{alert.id}</DialogTitle>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="flex flex-col gap-3">
                <Button 
                  variant="outline" 
                  className="justify-start border-blue-500/30 hover:bg-blue-500/10 text-blue-400"
                  onClick={() => handleUpdateStatus(AlertStatus.acknowledged)}
                  disabled={updateMutation.isPending || alert.status === AlertStatus.acknowledged}
                >
                  <AlertTriangle className="mr-2 h-4 w-4" /> Acknowledge Alert
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start border-green-500/30 hover:bg-green-500/10 text-green-400"
                  onClick={() => handleUpdateStatus(AlertStatus.resolved)}
                  disabled={updateMutation.isPending || alert.status === AlertStatus.resolved}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Mark as Resolved
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start border-slate-500/30 hover:bg-slate-500/10 text-slate-400"
                  onClick={() => handleUpdateStatus(AlertStatus.false_alarm)}
                  disabled={updateMutation.isPending || alert.status === AlertStatus.false_alarm}
                >
                  <XCircle className="mr-2 h-4 w-4" /> Mark as False Alarm
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
