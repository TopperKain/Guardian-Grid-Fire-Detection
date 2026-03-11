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
  sourceType: "live" | "demo";
  lastUpdated: string | null;
}

const LIVE_CALTRANS_CAMERAS: CameraData[] = [
  {
    id: "ct-d4-001",
    name: "I-580 West of SR-24",
    roadway: "I-580",
    latitude: 37.82539,
    longitude: -122.27291,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d4/cctv/image/tv102i580westofsr24/tv102i580westofsr24.jpg",
    videoUrl: "https://wzmedia.dot.ca.gov/D4/W580_JWO_24_IC.stream/playlist.m3u8",
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ct-d3-001",
    name: "Hwy 5 at Pocket",
    roadway: "I-5",
    latitude: 38.481128,
    longitude: -121.510528,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d3/cctv/image/hwy5atpocket/hwy5atpocket.jpg",
    videoUrl: null,
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ct-d3-002",
    name: "Hwy 5 at Florin",
    roadway: "I-5",
    latitude: 38.495353,
    longitude: -121.51647,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d3/cctv/image/hwy5atflorin/hwy5atflorin.jpg",
    videoUrl: null,
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ct-d6-001",
    name: "I-5 at Grapevine (Truck Ramp)",
    roadway: "I-5",
    latitude: 34.912901,
    longitude: -118.92301,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d6/cctv/image/ker5attruckescaperampshoulder/ker5attruckescaperampshoulder.jpg",
    videoUrl: null,
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ct-d6-002",
    name: "I-5 at Grapevine UC",
    roadway: "I-5",
    latitude: 34.939257,
    longitude: -118.930646,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d6/cctv/image/ker5atgrapevineuc/ker5atgrapevineuc.jpg",
    videoUrl: null,
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "ct-d3-003",
    name: "Hwy 5 at Gloria",
    roadway: "I-5",
    latitude: 38.509961,
    longitude: -121.522427,
    imageUrl: "https://cwwp2.dot.ca.gov/data/d3/cctv/image/hwy5atgloria/hwy5atgloria.jpg",
    videoUrl: null,
    status: "online",
    source: "caltrans",
    sourceType: "live",
    lastUpdated: new Date().toISOString(),
  },
];

const DEMO_FIRE_CAMERA: CameraData = {
  id: "demo-fire-001",
  name: "SR-2 Angeles Crest — FIRE DEMO",
  roadway: "SR-2 Angeles Crest",
  latitude: 34.3342,
  longitude: -118.0190,
  imageUrl: null,
  videoUrl: null,
  status: "online",
  source: "demo",
  sourceType: "demo",
  lastUpdated: new Date().toISOString(),
};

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
        sourceType: "live" as const,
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

export function getLiveCameras(): CameraData[] {
  return LIVE_CALTRANS_CAMERAS;
}

export function getDemoCameras(): CameraData[] {
  return [DEMO_FIRE_CAMERA];
}

export function isNevada511Configured(): boolean {
  return !!process.env.NEVADA_511_API_KEY;
}
