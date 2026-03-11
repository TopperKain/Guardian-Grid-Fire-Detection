import React from "react";
import { Badge } from "@/components/ui/badge";
import { AlertSeverity, AlertStatus } from "@workspace/api-client-react";

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const styles = {
    [AlertSeverity.critical]: "bg-red-500/10 text-red-500 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.2)]",
    [AlertSeverity.high]: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    [AlertSeverity.medium]: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    [AlertSeverity.low]: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  };

  return (
    <Badge variant="outline" className={`font-semibold uppercase tracking-wider text-[10px] ${styles[severity]}`}>
      {severity}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: AlertStatus }) {
  const styles = {
    [AlertStatus.active]: "bg-red-500 text-white animate-pulse border-none",
    [AlertStatus.acknowledged]: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    [AlertStatus.resolved]: "bg-green-500/20 text-green-400 border-green-500/30",
    [AlertStatus.false_alarm]: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  };

  return (
    <Badge variant="outline" className={`font-semibold ${styles[status]}`}>
      {status.replace('_', ' ')}
    </Badge>
  );
}
