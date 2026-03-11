import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { Alert } from "@workspace/api-client-react";
import { SeverityBadge, StatusBadge } from "./badges";

// Fix Leaflet's default icon path issues in React
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// Custom colored icons based on severity
const createCustomIcon = (color: string) => {
  return new L.DivIcon({
    className: "bg-transparent",
    html: `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px ${color};"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
};

const severityColors = {
  low: "#3b82f6",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

function MapBounds({ alerts }: { alerts: Alert[] }) {
  const map = useMap();
  useEffect(() => {
    if (alerts.length > 0) {
      const bounds = L.latLngBounds(alerts.map((a) => [a.latitude, a.longitude]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
    }
  }, [alerts, map]);
  return null;
}

export function MapView({ alerts, height = "400px" }: { alerts: Alert[]; height?: string }) {
  // Default to somewhere in California if no alerts
  const center: [number, number] = alerts.length > 0 
    ? [alerts[0].latitude, alerts[0].longitude] 
    : [36.7783, -119.4179];

  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden border border-border shadow-xl relative z-10">
      <MapContainer center={center} zoom={6} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {alerts.map((alert) => (
          <Marker
            key={alert.id}
            position={[alert.latitude, alert.longitude]}
            icon={createCustomIcon(severityColors[alert.severity])}
          >
            <Popup className="custom-popup">
              <div className="p-1 min-w-[200px]">
                <div className="flex items-center justify-between mb-2">
                  <SeverityBadge severity={alert.severity} />
                  <StatusBadge status={alert.status} />
                </div>
                <h4 className="font-bold text-white mb-1">{alert.title}</h4>
                <p className="text-xs text-slate-400 mb-2">{alert.location}</p>
                <div className="text-xs space-y-1">
                  <p><span className="text-slate-500">Confidence:</span> {(alert.confidence * 100).toFixed(1)}%</p>
                  <p><span className="text-slate-500">Source:</span> {alert.source}</p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        <MapBounds alerts={alerts} />
      </MapContainer>
    </div>
  );
}
