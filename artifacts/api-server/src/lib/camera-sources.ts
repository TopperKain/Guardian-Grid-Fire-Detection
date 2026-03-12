import * as jpeg from "jpeg-js";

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

interface CaltransApiCamera {
  cctv: {
    index: string;
    inService: string;
    location: {
      district: string;
      locationName: string;
      nearbyPlace: string;
      longitude: string;
      latitude: string;
      route: string;
      county: string;
    };
    imageData: {
      streamingVideoURL?: string;
      static: {
        currentImageURL: string;
        currentImageUpdateFrequency: string;
      };
    };
  };
}

const CALTRANS_DISTRICTS = [
  { id: "3", name: "Sacramento", limit: 3 },
  { id: "4", name: "Bay Area", limit: 3 },
  { id: "6", name: "Fresno/Bakersfield", limit: 2 },
  { id: "7", name: "Los Angeles", limit: 3 },
  { id: "8", name: "San Bernardino", limit: 2 },
];

async function isImageAvailable(imageUrl: string): Promise<boolean> {
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500) return false;
    const decoded = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
    const { data, width, height } = decoded;
    const step = 8;
    let totalR = 0, totalG = 0, totalB = 0, n = 0;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const idx = (y * width + x) * 4;
        totalR += data[idx]; totalG += data[idx + 1]; totalB += data[idx + 2]; n++;
      }
    }
    const avgBrightness = (totalR + totalG + totalB) / (n * 3);
    return avgBrightness < 200;
  } catch {
    return false;
  }
}

let caltransCache: { cameras: CameraData[]; lastFetched: number } | null = null;
const CALTRANS_CACHE_TTL = 10 * 60 * 1000;

async function fetchCaltransDistrict(districtId: string, limit: number): Promise<CameraData[]> {
  const paddedId = districtId.padStart(2, "0");
  const url = `https://cwwp2.dot.ca.gov/data/d${districtId}/cctv/cctvStatusD${paddedId}.json`;

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return [];

    const json = await response.json() as { data: CaltransApiCamera[] };
    const active = json.data.filter((c) => c.cctv.inService === "true");

    const candidateLimit = limit * 4;
    const candidates: { cam: CaltransApiCamera; imgUrl: string }[] = [];
    for (const cam of active) {
      if (candidates.length >= candidateLimit) break;
      const imgUrl = cam.cctv.imageData?.static?.currentImageURL;
      if (!imgUrl) continue;
      candidates.push({ cam, imgUrl });
    }

    const checks = await Promise.allSettled(
      candidates.map(async (c) => ({
        ...c,
        available: await isImageAvailable(c.imgUrl),
      }))
    );

    const cameras: CameraData[] = [];
    for (const result of checks) {
      if (cameras.length >= limit) break;
      if (result.status !== "fulfilled" || !result.value.available) continue;
      const { cam, imgUrl } = result.value;
      const loc = cam.cctv.location;
      cameras.push({
        id: `ct-d${districtId}-${cam.cctv.index}`,
        name: loc.locationName || `Camera ${cam.cctv.index}`,
        roadway: loc.route || "Unknown",
        latitude: parseFloat(loc.latitude),
        longitude: parseFloat(loc.longitude),
        imageUrl: imgUrl,
        videoUrl: cam.cctv.imageData?.streamingVideoURL || null,
        status: "online",
        source: "caltrans",
        sourceType: "live",
        lastUpdated: new Date().toISOString(),
      });
    }

    console.log(`Caltrans D${districtId}: checked ${candidates.length} candidates, ${cameras.length} available`);
    return cameras;
  } catch (err) {
    console.error(`Failed to fetch Caltrans district ${districtId}:`, err);
    return [];
  }
}

export async function fetchCaltransCameras(): Promise<CameraData[]> {
  if (caltransCache && Date.now() - caltransCache.lastFetched < CALTRANS_CACHE_TTL) {
    return caltransCache.cameras;
  }

  try {
    const results = await Promise.allSettled(
      CALTRANS_DISTRICTS.map((d) => fetchCaltransDistrict(d.id, d.limit))
    );

    const cameras: CameraData[] = [];
    for (const result of results) {
      if (result.status === "fulfilled") {
        cameras.push(...result.value);
      }
    }

    if (cameras.length > 0) {
      caltransCache = { cameras, lastFetched: Date.now() };
    }

    return cameras.length > 0 ? cameras : caltransCache?.cameras ?? [];
  } catch (err) {
    console.error("Failed to fetch Caltrans cameras:", err);
    return caltransCache?.cameras ?? [];
  }
}

let nevada511Cache: { cameras: CameraData[]; lastFetched: number } | null = null;
const NEVADA_CACHE_TTL = 5 * 60 * 1000;

export async function fetchNevada511Cameras(): Promise<CameraData[]> {
  const apiKey = process.env.NEVADA_511_API_KEY;
  if (!apiKey) {
    return [];
  }

  if (nevada511Cache && Date.now() - nevada511Cache.lastFetched < NEVADA_CACHE_TTL) {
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

export async function getLiveCameras(): Promise<CameraData[]> {
  return fetchCaltransCameras();
}

export function getDemoCameras(): CameraData[] {
  return [DEMO_FIRE_CAMERA];
}

export function isNevada511Configured(): boolean {
  return !!process.env.NEVADA_511_API_KEY;
}
