import React from "react";
import { Link } from "wouter";
import { useGetDashboardStats, useListAlerts } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { MapView } from "@/components/map-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, ShieldAlert, Users, Target, ArrowRight } from "lucide-react";
import { SeverityBadge, StatusBadge } from "@/components/badges";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activeAlerts, isLoading: alertsLoading } = useListAlerts({ status: "active" });

  const statCards = [
    {
      title: "Active Alerts",
      value: stats?.activeAlerts ?? 0,
      icon: ShieldAlert,
      color: "text-red-500",
      bg: "bg-red-500/10",
      border: "border-red-500/20",
    },
    {
      title: "Critical Threats",
      value: stats?.criticalAlerts ?? 0,
      icon: Activity,
      color: "text-orange-500",
      bg: "bg-orange-500/10",
      border: "border-orange-500/20",
      pulse: true,
    },
    {
      title: "Available Responders",
      value: `${stats?.availableResponders ?? 0}/${stats?.totalResponders ?? 0}`,
      icon: Users,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
    },
    {
      title: "Positive Detections",
      value: stats?.positiveDetections ?? 0,
      icon: Target,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
  ];

  return (
    <Layout>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Guardian Grid — Overview</h1>
          <p className="text-muted-foreground mt-1">24/7 wildfire monitoring and dispatch — 30mi radius, Doral Academy of Northern Nevada</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statsLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl bg-secondary" />
            ))
          : statCards.map((stat, i) => (
              <Card key={i} className={`glass-card border ${stat.border}`}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</p>
                      <h3 className={`text-4xl font-bold font-display ${stat.color}`}>
                        {stat.value}
                      </h3>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bg} ${stat.pulse ? 'pulse-ring' : ''}`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card lg:col-span-2 flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Live Threat Map
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0 px-6 pb-6">
            {alertsLoading ? (
              <Skeleton className="w-full h-[400px] rounded-2xl bg-secondary" />
            ) : (
              <MapView alerts={activeAlerts || []} height="400px" />
            )}
          </CardContent>
        </Card>

        <Card className="glass-card flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Link href="/alerts" className="text-sm text-primary hover:underline flex items-center">
              View all <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto max-h-[400px] pr-2 space-y-4">
            {statsLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full bg-secondary rounded-xl" />
              ))
            ) : stats?.recentAlerts.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No recent alerts</div>
            ) : (
              stats?.recentAlerts.map((alert) => (
                <div key={alert.id} className="p-4 rounded-xl bg-secondary/50 border border-border hover:bg-secondary transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <SeverityBadge severity={alert.severity} />
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(alert.detectedAt), { addSuffix: true })}
                    </span>
                  </div>
                  <h4 className="font-semibold text-white text-sm line-clamp-1">{alert.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{alert.location}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
