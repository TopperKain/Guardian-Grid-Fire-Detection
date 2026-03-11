import React from "react";
import { useListNotifications } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function NotificationsPage() {
  const { data: notifications, isLoading } = useListNotifications();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white flex items-center gap-3">
          <Bell className="text-primary" />
          Dispatch Log
        </h1>
        <p className="text-muted-foreground mt-2">Audit trail of all emergency communications.</p>
      </div>

      <Card className="glass-card overflow-hidden">
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading logs...</div>
            ) : notifications?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No dispatches sent yet.</div>
            ) : (
              notifications?.map(notif => (
                <div key={notif.id} className="p-4 sm:p-6 hover:bg-secondary/30 transition-colors flex flex-col sm:flex-row gap-4 sm:items-center">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-white text-lg">{notif.responderName}</span>
                      <PriorityBadge priority={notif.priority} />
                      <StatusIcon status={notif.status} />
                    </div>
                    <p className="text-slate-300 text-sm">"{notif.message}"</p>
                    <p className="text-xs text-muted-foreground">Linked to Alert #{notif.alertId}</p>
                  </div>
                  
                  <div className="text-xs text-muted-foreground flex items-center shrink-0">
                    <Clock className="w-3 h-3 mr-1" />
                    {format(new Date(notif.sentAt), "MMM d, yyyy HH:mm:ss")}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </Layout>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    emergency: "bg-red-500/10 text-red-500 border-red-500/20 pulse-ring",
    urgent: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    normal: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  };

  return (
    <Badge variant="outline" className={`uppercase text-[10px] tracking-widest font-bold ${styles[priority] || styles.normal}`}>
      {priority}
    </Badge>
  );
}

function StatusIcon({ status }: { status: string }) {
  switch(status) {
    case 'read': return <CheckCircle2 className="w-4 h-4 text-emerald-500" title="Read" />;
    case 'delivered': return <CheckCircle2 className="w-4 h-4 text-blue-500" title="Delivered" />;
    default: return <AlertTriangle className="w-4 h-4 text-slate-500" title="Sent" />;
  }
}
