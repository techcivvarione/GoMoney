export type Theatre = {
  id: string;
  name: string;
  screen: string;
  area: string;
  /** Screen width / height in feet. */
  w: number;
  h: number;
  /** True when height is derived from width and the stated aspect ratio. */
  derived?: boolean;
  format: string;
  projection: string;
  sound: string;
  seats?: number;
};

// Dimensions are from public reporting (Telangana Today, Siasat,
// hyderabadtheatres.com). Sources disagree in places; treat as approximate.
export const THEATRES: Theatre[] = [
  {
    id: "pcx",
    name: "Prasads Multiplex",
    screen: "PCX · Screen 6",
    area: "Necklace Road",
    w: 101.6,
    h: 64,
    format: "Giant 1.59:1",
    projection: "Barco dual 4K laser",
    sound: "Dolby Atmos",
    seats: 630,
  },
  {
    id: "devi",
    name: "Devi 70MM",
    screen: "Single screen",
    area: "RTC X Roads",
    w: 83,
    h: 35,
    format: "Scope 2.39:1",
    projection: "Barco 4K RGB laser",
    sound: "Dolby Atmos",
    seats: 1306,
  },
  {
    id: "allu",
    name: "Allu Cinemas",
    screen: "Dolby Cinema",
    area: "Kokapet",
    w: 75,
    h: 40.5,
    format: "Flat 1.85:1",
    projection: "Dual 4K Dolby Vision laser",
    sound: "Dolby Atmos",
    seats: 644,
  },
  {
    id: "vimal",
    name: "Mythri Vimal 70MM",
    screen: "Single screen",
    area: "Balanagar",
    w: 70,
    h: 29.3,
    format: "Scope 2.39:1",
    projection: "Digital cinema",
    sound: "—",
  },
  {
    id: "sandhya",
    name: "Sandhya 70MM",
    screen: "Single screen",
    area: "RTC X Roads",
    w: 68,
    h: 28,
    format: "Scope 2.43:1",
    projection: "4K Xenon",
    sound: "Dolby Atmos",
    seats: 1323,
  },
  {
    id: "aaa",
    name: "AAA Cinemas",
    screen: "Screen 1",
    area: "Ameerpet",
    w: 67,
    h: 28,
    derived: true,
    format: "Scope 2.39:1",
    projection: "Barco 4K laser",
    sound: "Dolby Atmos",
    seats: 422,
  },
  {
    id: "viswanath",
    name: "Viswanath 70MM",
    screen: "Single screen",
    area: "Kukatpally",
    w: 66,
    h: 27,
    format: "Scope 2.44:1",
    projection: "4K laser",
    sound: "Dolby Atmos",
  },
  {
    id: "ranga",
    name: "Mythri Ranga",
    screen: "Dolby Cinema",
    area: "Jeedimetla",
    w: 65,
    h: 31,
    format: "Hybrid 2.1:1",
    projection: "Dolby Vision",
    sound: "Dolby Atmos",
    seats: 728,
  },
  {
    id: "amb",
    name: "AMB Cinemas",
    screen: "Screen 1 · HDR by Barco",
    area: "Gachibowli",
    w: 60.3,
    h: 25.2,
    derived: true,
    format: "Scope 2.39:1",
    projection: "Barco LS4K HDR laser",
    sound: "Dolby Atmos",
    seats: 436,
  },
  {
    id: "pcx-hdr",
    name: "Prasads Multiplex",
    screen: "PCX HDR · Screen 4",
    area: "Necklace Road",
    w: 59,
    h: 31,
    format: "Flat 1.89:1",
    projection: "Barco LS4K-P HDR laser",
    sound: "Dolby Atmos",
    seats: 390,
  },
  {
    id: "art",
    name: "ART Cinemas",
    screen: "EPIQ",
    area: "Vanasthalipuram",
    w: 57,
    h: 30,
    format: "EPIQ 1.9:1",
    projection: "Barco 4K laser",
    sound: "Dolby Atmos",
  },
  {
    id: "sudarshan",
    name: "Sudarshan 35MM",
    screen: "Single screen",
    area: "RTC X Roads",
    w: 55,
    h: 23,
    derived: true,
    format: "Scope 2.39:1",
    projection: "Barco 4K RGB laser",
    sound: "Dolby Atmos",
    seats: 1216,
  },
];

export const MAX_W = Math.max(...THEATRES.map((t) => t.w));
export const MAX_H = Math.max(...THEATRES.map((t) => t.h));

export type Trailer = {
  id: string;
  title: string;
  by: string;
  /** YouTube video id. */
  yt: string;
};

export const TRAILERS: Trailer[] = [
  { id: "varanasi", title: "Varanasi", by: "S. S. Rajamouli", yt: "GFCvD76qwPA" },
  { id: "odyssey", title: "The Odyssey", by: "Christopher Nolan", yt: "f_bKjZeJBBI" },
  { id: "dune3", title: "Dune: Part Three", by: "Denis Villeneuve", yt: "NdvqHc56lE0" },
  { id: "doomsday", title: "Avengers: Doomsday", by: "Russo Brothers", yt: "Wb8Tq_HD4E8" },
  { id: "ramayana", title: "Ramayana", by: "Nitesh Tiwari", yt: "1zip1rNaNYs" },
  { id: "peddi", title: "Peddi", by: "Buchi Babu Sana", yt: "P5gLBHhRkpw" },
  { id: "spiderman", title: "Spider-Man: Brand New Day", by: "Destin Daniel Cretton", yt: "BwntXFBNfOA" },
  { id: "avatar3", title: "Avatar: Fire and Ash", by: "James Cameron · Telugu", yt: "6VmJ_VCjCG0" },
  { id: "baahubali", title: "Baahubali: The Epic", by: "S. S. Rajamouli · Telugu", yt: "dRvmrYh6lZc" },
];

/** Picture shape inside the 16:9 YouTube frame (trailers often bake in black bars). */
export const PICTURE_RATIOS = [
  { label: "16:9", value: 16 / 9 },
  { label: "1.90", value: 1.9 },
  { label: "2.20", value: 2.2 },
  { label: "2.39", value: 2.39 },
];

const YT_ID = /^[\w-]{11}$/;

/** Extracts a YouTube id from a URL or bare id. Returns null for anything else. */
export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (YT_ID.test(s)) return s;
  let url: URL;
  try {
    url = new URL(s.startsWith("http") ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/);
      id = m ? m[1] : null;
    }
  }
  return id && YT_ID.test(id) ? id : null;
}
