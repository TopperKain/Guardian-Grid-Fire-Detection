export interface CameraData {
  id: string;
  name: string;
  roadway: string;
  latitude: number;
  longitude: number;
  imageUrl: string | null;
  videoUrl: string | null;
  status: "online" | "offline" | "unknown";
  source: string;
  lastUpdated: string | null;
}

const DEMO_CAMERAS: CameraData[] = [
  {
    id: "nv-demo-001",
    name: "US-395 & I-580 Interchange",
    roadway: "US-395 / I-580",
    latitude: 39.5296,
    longitude: -119.8138,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-002",
    name: "I-80 at Reno Spaghetti Bowl",
    roadway: "I-80",
    latitude: 39.5347,
    longitude: -119.7961,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-003",
    name: "I-15 at Tropicana Ave",
    roadway: "I-15",
    latitude: 36.0994,
    longitude: -115.1728,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-004",
    name: "US-93 at Hoover Dam Access",
    roadway: "US-93",
    latitude: 36.0161,
    longitude: -114.7377,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-005",
    name: "SR-431 Mt Rose Highway",
    roadway: "SR-431",
    latitude: 39.3498,
    longitude: -119.8971,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-006",
    name: "I-80 at Verdi",
    roadway: "I-80",
    latitude: 39.5180,
    longitude: -119.9882,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-007",
    name: "US-50 at Stateline",
    roadway: "US-50",
    latitude: 38.9576,
    longitude: -119.9407,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "nv-demo-008",
    name: "I-15 at Las Vegas Blvd",
    roadway: "I-15",
    latitude: 36.1699,
    longitude: -115.1398,
    imageUrl: "https://www.nvroads.com/images/cameras/placeholder.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ca-demo-001",
    name: "I-5 at Grapevine",
    roadway: "I-5",
    latitude: 34.9350,
    longitude: -118.7728,
    imageUrl: "https://cwwp2.dot.ca.gov/tools/cctvimages/I5-Grapevine.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ca-demo-002",
    name: "SR-2 Angeles Crest Highway",
    roadway: "SR-2",
    latitude: 34.3342,
    longitude: -118.0190,
    imageUrl: "https://cwwp2.dot.ca.gov/tools/cctvimages/SR2-Angeles-Crest.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ca-demo-003",
    name: "US-101 near Redwood NP",
    roadway: "US-101",
    latitude: 41.2132,
    longitude: -124.0046,
    imageUrl: "https://cwwp2.dot.ca.gov/tools/cctvimages/US101-Redwood.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ca-demo-004",
    name: "SR-120 Yosemite Gateway",
    roadway: "SR-120",
    latitude: 37.8651,
    longitude: -119.5383,
    imageUrl: "https://cwwp2.dot.ca.gov/tools/cctvimages/SR120-Yosemite.jpg",
    videoUrl: null,
    status: "online",
    source: "demo",
    lastUpdated: new Date().toISOString(),
  },
];

let nevada511Cache: { cameras: CameraData[]; lastFetched: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000;

export async function fetchNevada511Cameras(): Promise<CameraData[]> {
  const apiKey = process.env.NEVADA_511_API_KEY;
  if (!apiKey) {
    return [];
  }

  if (nevada511Cache && Date.now() - nevada511Cache.lastFetched < CACHE_TTL) {
    return nevada511Cache.cameras;
  }

  try {
    const response = await fetch(
      `https://www.nvroads.com/api/v2/get/cameras?key=${apiKey}`
    );

    if (!response.ok) {
      console.error(`Nevada 511 API error: ${response.status} ${response.statusText}`);
      return nevada511Cache?.cameras ?? [];
    }

    const data = await response.json() as any[];

    const cameras: CameraData[] = data.map((cam: any) => {
      const view = cam.Views?.[0];
      return {
        id: `nv511-${cam.Id}`,
        name: cam.Roadway || `Camera ${cam.Id}`,
        roadway: cam.Roadway || "Unknown",
        latitude: cam.Latitude,
        longitude: cam.Longitude,
        imageUrl: view?.Url || null,
        videoUrl: view?.VideoUrl || null,
        status: view?.Status === "Enabled" ? "online" as const : "offline" as const,
        source: "nevada_511",
        lastUpdated: new Date().toISOString(),
      };
    });

    nevada511Cache = { cameras, lastFetched: Date.now() };
    return cameras;
  } catch (err) {
    console.error("Failed to fetch Nevada 511 cameras:", err);
    return nevada511Cache?.cameras ?? [];
  }
}

export function getDemoCameras(): CameraData[] {
  return DEMO_CAMERAS;
}

export function isNevada511Configured(): boolean {
  return !!process.env.NEVADA_511_API_KEY;
}
