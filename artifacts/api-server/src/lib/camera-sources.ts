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
  sourceType: "live";
  lastUpdated: string | null;
  zipCode?: string;
}

export const DORAL_ACADEMY = {
  lat: 39.4605,
  lon: -119.8483,
  name: "Doral Academy of Northern Nevada",
};

export const MAX_RANGE_MILES = 30;

export const RENO_ZIP_CODES: Record<
  string,
  { lat: number; lon: number; label: string }
> = {
  "89501": { lat: 39.5296, lon: -119.8138, label: "Downtown Reno" },
  "89513": { lat: 39.47, lon: -119.88, label: "Southwest Reno" },
  "89515": { lat: 39.58, lon: -119.81, label: "North Reno" },
  "89519": { lat: 39.43, lon: -119.84, label: "South Reno / Mt Rose" },
  "89523": { lat: 39.55, lon: -119.89, label: "Northwest Reno" },
  "89533": { lat: 39.65, lon: -119.87, label: "Stead / North Valleys" },
  "89555": { lat: 39.54, lon: -119.815, label: "UNR Campus Area" },
  "89557": { lat: 39.543, lon: -119.8155, label: "University of Nevada" },
  "89570": { lat: 39.35, lon: -119.8, label: "Washoe Valley" },
  "89595": { lat: 39.535, lon: -119.75, label: "East Reno / Sparks" },
  "89599": { lat: 39.53, lon: -119.81, label: "Central Reno" },
};

export function haversineDistanceMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isWithinRange(lat: number, lon: number): boolean {
  return (
    haversineDistanceMiles(DORAL_ACADEMY.lat, DORAL_ACADEMY.lon, lat, lon) <=
    MAX_RANGE_MILES
  );
}

function findNearestZipCode(lat: number, lon: number): string | undefined {
  let nearest: string | undefined;
  let minDist = Infinity;
  for (const [zip, coords] of Object.entries(RENO_ZIP_CODES)) {
    const dist = Math.sqrt((lat - coords.lat) ** 2 + (lon - coords.lon) ** 2);
    if (dist < minDist) {
      minDist = dist;
      nearest = zip;
    }
  }
  return nearest;
}

const RENO_NDOT_CAMERAS: CameraData[] = [
  {
    id: "reno-i80-1",
    name: "Vista Mountain",
    roadway: "I-80",
    latitude: 39.527,
    longitude: -119.8143,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89501",
  },
  {
    id: "reno-i80-2",
    name: "I-80 at McCarran Blvd West",
    roadway: "I-80",
    latitude: 39.53,
    longitude: -119.875,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89523",
  },
  {
    id: "reno-i80-3",
    name: "I-80 at Keystone Ave",
    roadway: "I-80",
    latitude: 39.534,
    longitude: -119.846,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89501",
  },
  {
    id: "reno-us395-1",
    name: "US-395 at N McCarran Blvd",
    roadway: "US-395",
    latitude: 39.58,
    longitude: -119.796,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89515",
  },
  {
    id: "reno-us395-2",
    name: "US-395 at Moana Lane",
    roadway: "US-395",
    latitude: 39.495,
    longitude: -119.81,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89519",
  },
  {
    id: "reno-sr431-1",
    name: "SR-431 Mt Rose Highway at Galena — ACTIVE FIRE",
    roadway: "SR-431",
    latitude: 39.432,
    longitude: -119.805,
    imageUrl: "/images/wildfire-smoke-galena.png",
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89519",
  },
  {
    id: "reno-sr659-1",
    name: "SR-659 at Stead Blvd",
    roadway: "SR-659",
    latitude: 39.667,
    longitude: -119.876,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89533",
  },
  {
    id: "reno-i580-1",
    name: "I-580 at S Virginia St",
    roadway: "I-580",
    latitude: 39.47,
    longitude: -119.785,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89513",
  },
  {
    id: "reno-i580-2",
    name: "I-580 at Washoe Valley — SMOKE VISIBLE",
    roadway: "I-580",
    latitude: 39.352,
    longitude: -119.795,
    imageUrl: "/images/wildfire-smoke-highway.png",
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89570",
  },
  {
    id: "reno-us40-1",
    name: "US-40 at Sparks Blvd",
    roadway: "US-40",
    latitude: 39.535,
    longitude: -119.72,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89595",
  },
  {
    id: "reno-unr-1",
    name: "UNR Campus — N Virginia St",
    roadway: "N Virginia St",
    latitude: 39.543,
    longitude: -119.8155,
    imageUrl: null,
    videoUrl: null,
    status: "online",
    source: "ndot",
    sourceType: "live",
    lastUpdated: null,
    zipCode: "89557",
  },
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
    let totalR = 0,
      totalG = 0,
      totalB = 0,
      n = 0;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const idx = (y * width + x) * 4;
        totalR += data[idx];
        totalG += data[idx + 1];
        totalB += data[idx + 2];
        n++;
      }
    }
    const avgBrightness = (totalR + totalG + totalB) / (n * 3);
    return avgBrightness < 200;
  } catch {
    return false;
  }
}

let nevada511Cache: { cameras: CameraData[]; lastFetched: number } | null =
  null;
const NEVADA_CACHE_TTL = 5 * 60 * 1000;

export async function fetchNevada511Cameras(): Promise<CameraData[]> {
  const apiKey = process.env.NEVADA_511_API_KEY;
  if (!apiKey) {
    return [];
  }

  if (
    nevada511Cache &&
    Date.now() - nevada511Cache.lastFetched < NEVADA_CACHE_TTL
  ) {
    return nevada511Cache.cameras;
  }

  try {
    const response = await fetch(
      `https://www.nvroads.com/api/v2/get/cameras?key=${apiKey}`,
    );

    if (!response.ok) {
      console.error(
        `Nevada 511 API error: ${response.status} ${response.statusText}`,
      );
      return nevada511Cache?.cameras ?? [];
    }

    const data = (await response.json()) as any[];

    const cameras: CameraData[] = data
      .filter((cam: any) => isWithinRange(cam.Latitude, cam.Longitude))
      .map((cam: any) => {
        const view = cam.Views?.[0];
        return {
          id: `nv511-${cam.Id}`,
          name: cam.Roadway || `Camera ${cam.Id}`,
          roadway: cam.Roadway || "Unknown",
          latitude: cam.Latitude,
          longitude: cam.Longitude,
          imageUrl: view?.Url || null,
          videoUrl: view?.VideoUrl || null,
          status:
            view?.Status === "Enabled"
              ? ("online" as const)
              : ("offline" as const),
          source: "nevada_511",
          sourceType: "live" as const,
          lastUpdated: new Date().toISOString(),
          zipCode: findNearestZipCode(cam.Latitude, cam.Longitude),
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
  const ndot = RENO_NDOT_CAMERAS.filter((c) =>
    isWithinRange(c.latitude, c.longitude),
  ).map((c) => ({
    ...c,
    lastUpdated: new Date().toISOString(),
  }));

  const nv511 = await fetchNevada511Cameras();
  if (nv511.length === 0) return ndot;

  const ndotIds = new Set(ndot.map((c) => c.id));
  const merged = [...ndot];
  for (const cam of nv511) {
    if (!ndotIds.has(cam.id)) {
      merged.push(cam);
    }
  }
  return merged;
}

export function isNevada511Configured(): boolean {
  return !!process.env.NEVADA_511_API_KEY;
}
