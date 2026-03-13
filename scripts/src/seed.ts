import { db, alertsTable, respondersTable, detectionsTable, notificationsTable } from "@workspace/db";

async function seed() {
  console.log("Seeding Guardian Grid database...");

  const alerts = await db.insert(alertsTable).values([
    {
      title: "Brush fire detected near Mt Rose Highway",
      description: "Traffic camera on SR-431 near Galena Creek captured smoke rising from dry vegetation. Wind conditions may accelerate spread toward residential areas.",
      latitude: 39.4320,
      longitude: -119.8050,
      location: "SR-431 Mt Rose Highway, Reno NV 89519",
      severity: "critical",
      status: "active",
      confidence: 0.94,
      source: "traffic_camera",
      detectedAt: new Date(),
    },
    {
      title: "Smoke plume visible on I-580 corridor",
      description: "Camera at I-580 / S Virginia St detected smoke plume rising from brush along the highway median. Ground verification dispatched.",
      latitude: 39.4700,
      longitude: -119.7850,
      location: "I-580 at S Virginia St, Reno NV 89513",
      severity: "high",
      status: "active",
      confidence: 0.82,
      source: "traffic_camera",
      detectedAt: new Date(Date.now() - 3600000),
    },
    {
      title: "Thermal anomaly near Washoe Valley",
      description: "Elevated temperatures detected along I-580 near Washoe Valley. Area has been under red flag warning for 5 days.",
      latitude: 39.3520,
      longitude: -119.7950,
      location: "I-580 at Washoe Valley, Reno NV 89570",
      severity: "high",
      status: "active",
      confidence: 0.76,
      source: "traffic_camera",
      detectedAt: new Date(Date.now() - 7200000),
    },
    {
      title: "Vegetation fire near Stead",
      description: "Camera on SR-659 captured visible flames in dry grassland near Stead Blvd. Multiple units responding.",
      latitude: 39.6670,
      longitude: -119.8760,
      location: "SR-659 at Stead Blvd, Reno NV 89533",
      severity: "critical",
      status: "active",
      confidence: 0.91,
      source: "traffic_camera",
      detectedAt: new Date(Date.now() - 1800000),
    },
  ]).returning();

  const responders = await db.insert(respondersTable).values([
    {
      name: "Reno Fire Department — Station 11",
      unitType: "fire_department",
      contactPhone: "(775) 555-0111",
      contactEmail: "station11@renofire.gov",
      latitude: 39.4850,
      longitude: -119.8200,
      region: "South Reno / Mt Rose",
      available: true,
    },
    {
      name: "Truckee Meadows Fire — Station 30",
      unitType: "fire_department",
      contactPhone: "(775) 555-0130",
      contactEmail: "station30@tmfpd.us",
      latitude: 39.4400,
      longitude: -119.7900,
      region: "Washoe Valley / South Valleys",
      available: true,
    },
    {
      name: "REMSA Emergency Medical Services",
      unitType: "emergency_services",
      contactPhone: "(775) 555-0199",
      contactEmail: "dispatch@remsa.com",
      latitude: 39.5296,
      longitude: -119.8138,
      region: "Greater Reno Area",
      available: true,
    },
    {
      name: "US Forest Service — Humboldt-Toiyabe NF",
      unitType: "forest_service",
      contactPhone: "(775) 555-0177",
      contactEmail: "reno.district@fs.fed.us",
      latitude: 39.3800,
      longitude: -119.8100,
      region: "Mt Rose Wilderness / Sierra Front",
      available: true,
    },
    {
      name: "Washoe County Sheriff — Search & Rescue",
      unitType: "police",
      contactPhone: "(775) 555-0155",
      contactEmail: "sar@washoecounty.gov",
      latitude: 39.5500,
      longitude: -119.8400,
      region: "Washoe County",
      available: false,
    },
  ]).returning();

  await db.insert(notificationsTable).values([
    {
      alertId: alerts[0].id,
      responderId: responders[0].id,
      responderName: responders[0].name,
      message: "CRITICAL: Brush fire detected on Mt Rose Highway near Galena Creek. Deploy suppression units to coordinates 39.4320, -119.8050 immediately.",
      priority: "emergency",
      status: "delivered",
    },
    {
      alertId: alerts[1].id,
      responderId: responders[1].id,
      responderName: responders[1].name,
      message: "URGENT: Smoke detected on I-580 corridor near S Virginia St. Send ground team for visual confirmation.",
      priority: "urgent",
      status: "sent",
    },
    {
      alertId: alerts[3].id,
      responderId: responders[3].id,
      responderName: responders[3].name,
      message: "Vegetation fire detected near Stead Blvd. Coordinate with Reno FD for containment.",
      priority: "urgent",
      status: "delivered",
    },
  ]);

  await db.insert(detectionsTable).values([
    {
      imageUrl: "https://camera-feed/reno-sr431-1",
      sourceType: "traffic_camera",
      latitude: 39.4320,
      longitude: -119.8050,
      location: "SR-431 Mt Rose Highway, Reno NV 89519",
      detected: true,
      confidence: 0.94,
      severity: "critical",
      indicators: ["Thermal anomaly detected", "Smoke plume identified", "Elevated surface temperature", "Dry fuel conditions"],
      alertId: alerts[0].id,
    },
    {
      imageUrl: "https://camera-feed/reno-i580-1",
      sourceType: "traffic_camera",
      latitude: 39.4700,
      longitude: -119.7850,
      location: "I-580 at S Virginia St, Reno NV 89513",
      detected: true,
      confidence: 0.82,
      severity: "high",
      indicators: ["Smoke plume identified", "Vegetation stress pattern"],
      alertId: alerts[1].id,
    },
    {
      imageUrl: "https://camera-feed/reno-i580-2",
      sourceType: "traffic_camera",
      latitude: 39.3520,
      longitude: -119.7950,
      location: "I-580 at Washoe Valley, Reno NV 89570",
      detected: true,
      confidence: 0.76,
      severity: "high",
      indicators: ["Thermal anomaly detected", "Rapid visibility change"],
      alertId: alerts[2].id,
    },
  ]);

  console.log("Guardian Grid seeding complete!");
  process.exit(0);
}

seed().catch(console.error);
