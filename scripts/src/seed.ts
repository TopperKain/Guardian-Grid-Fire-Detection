import { db, alertsTable, respondersTable, detectionsTable, notificationsTable } from "@workspace/db";

async function seed() {
  console.log("Seeding database...");

  const alerts = await db.insert(alertsTable).values([
    {
      title: "Wildfire detected near Yosemite National Park",
      description: "Satellite imagery shows thermal anomaly and smoke plume near the eastern boundary of Yosemite. Wind conditions may accelerate spread.",
      latitude: 37.8651,
      longitude: -119.5383,
      location: "Yosemite National Park, CA",
      severity: "critical",
      status: "active",
      confidence: 0.94,
      source: "satellite",
      detectedAt: new Date(),
    },
    {
      title: "Smoke detected on Highway 101 camera",
      description: "Traffic camera on Highway 101 near Redwood National Park captured smoke rising from dense forest area. Ground verification needed.",
      latitude: 41.2132,
      longitude: -124.0046,
      location: "Redwood National Park, CA",
      severity: "high",
      status: "active",
      confidence: 0.78,
      source: "traffic_camera",
      detectedAt: new Date(Date.now() - 3600000),
    },
    {
      title: "Thermal hotspot in Angeles National Forest",
      description: "Satellite thermal scan detected elevated temperatures consistent with early-stage wildfire. Area has been under dry conditions for 3 weeks.",
      latitude: 34.2579,
      longitude: -117.9298,
      location: "Angeles National Forest, CA",
      severity: "medium",
      status: "acknowledged",
      confidence: 0.65,
      source: "satellite",
      detectedAt: new Date(Date.now() - 7200000),
    },
    {
      title: "Controlled burn near Lake Tahoe",
      description: "Previously flagged area confirmed as authorized controlled burn by forest service. No emergency response needed.",
      latitude: 39.0968,
      longitude: -120.0324,
      location: "Lake Tahoe, CA",
      severity: "low",
      status: "resolved",
      confidence: 0.45,
      source: "satellite",
      detectedAt: new Date(Date.now() - 86400000),
    },
    {
      title: "Brush fire along I-5 corridor",
      description: "Multiple traffic cameras detected smoke and visible flames along the I-5 corridor near Coalinga. Fire department dispatched.",
      latitude: 36.1395,
      longitude: -120.3601,
      location: "Coalinga, CA (I-5 Corridor)",
      severity: "high",
      status: "active",
      confidence: 0.88,
      source: "traffic_camera",
      detectedAt: new Date(Date.now() - 1800000),
    },
  ]).returning();

  const responders = await db.insert(respondersTable).values([
    {
      name: "CalFire Station 42",
      unitType: "fire_department",
      contactPhone: "(559) 555-0142",
      contactEmail: "station42@calfire.ca.gov",
      latitude: 37.7749,
      longitude: -119.4194,
      region: "Central Sierra",
      available: true,
    },
    {
      name: "Redwood Emergency Services",
      unitType: "emergency_services",
      contactPhone: "(707) 555-0188",
      contactEmail: "dispatch@redwood-ems.gov",
      latitude: 41.2099,
      longitude: -124.0057,
      region: "North Coast",
      available: true,
    },
    {
      name: "US Forest Service - Angeles District",
      unitType: "forest_service",
      contactPhone: "(626) 555-0199",
      contactEmail: "angeles.district@fs.fed.us",
      latitude: 34.2000,
      longitude: -117.8816,
      region: "Southern California",
      available: true,
    },
    {
      name: "CHP Air Operations",
      unitType: "police",
      contactPhone: "(916) 555-0177",
      contactEmail: "air.ops@chp.ca.gov",
      latitude: 38.5816,
      longitude: -121.4944,
      region: "Statewide",
      available: false,
    },
    {
      name: "Fresno County Fire Department",
      unitType: "fire_department",
      contactPhone: "(559) 555-0133",
      contactEmail: "dispatch@fresnofire.org",
      latitude: 36.7378,
      longitude: -119.7871,
      region: "Central Valley",
      available: true,
    },
  ]).returning();

  await db.insert(notificationsTable).values([
    {
      alertId: alerts[0].id,
      responderId: responders[0].id,
      responderName: responders[0].name,
      message: "CRITICAL: Wildfire detected near Yosemite. Deploy suppression units to coordinates 37.8651, -119.5383 immediately.",
      priority: "emergency",
      status: "delivered",
    },
    {
      alertId: alerts[1].id,
      responderId: responders[1].id,
      responderName: responders[1].name,
      message: "URGENT: Smoke detected near Redwood NP via traffic camera. Send ground team for visual confirmation.",
      priority: "urgent",
      status: "sent",
    },
    {
      alertId: alerts[4].id,
      responderId: responders[4].id,
      responderName: responders[4].name,
      message: "Brush fire detected along I-5 near Coalinga. Coordinate with CHP for road closures.",
      priority: "urgent",
      status: "delivered",
    },
  ]);

  await db.insert(detectionsTable).values([
    {
      imageUrl: "https://firms.modaps.eosdis.nasa.gov/img/10km/yosemite.jpg",
      sourceType: "satellite",
      latitude: 37.8651,
      longitude: -119.5383,
      location: "Yosemite National Park, CA",
      detected: true,
      confidence: 0.94,
      severity: "critical",
      indicators: ["Thermal anomaly detected", "Smoke plume identified", "Elevated surface temperature", "Dry fuel conditions"],
      alertId: alerts[0].id,
    },
    {
      imageUrl: "https://cameras.dot.ca.gov/101/redwood_np.jpg",
      sourceType: "traffic_camera",
      latitude: 41.2132,
      longitude: -124.0046,
      location: "Redwood National Park, CA",
      detected: true,
      confidence: 0.78,
      severity: "high",
      indicators: ["Smoke plume identified", "Vegetation stress pattern"],
      alertId: alerts[1].id,
    },
    {
      imageUrl: "https://firms.modaps.eosdis.nasa.gov/img/10km/tahoe.jpg",
      sourceType: "satellite",
      latitude: 39.0968,
      longitude: -120.0324,
      location: "Lake Tahoe, CA",
      detected: false,
      confidence: 0.35,
      severity: "low",
      indicators: [],
      alertId: null,
    },
  ]);

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch(console.error);
