import raw from "./screens.json";

export type Screen = {
  /** Screen name. */
  n: string;
  /** Width / height in feet, when published. */
  w?: number;
  h?: number;
  /** Aspect ratio (width : 1), when published. */
  r?: number;
  /** Seat count, row count and best rows [from, to], when published. */
  s?: number;
  rw?: number;
  b?: string[];
  /** Extra technical details, keyed by label (Projector, Brightness, Speakers…). */
  d?: Record<string, string>;
  /** Member ratings: [overall, count, picture, sound, seats]. */
  t?: number[];
  /** Projector, audio, resolution. */
  p?: string;
  a?: string;
  q?: string;
};

export type Theatre = { n: string; a: string; s: Screen[] };

// Screen data compiled from hyderabadtheatres.com. Treat as approximate.
export const THEATRES = (raw as Theatre[])
  .map((t) => ({ ...t, max: Math.max(0, ...t.s.map((x) => x.w ?? 0)) }))
  .sort((x, y) => y.max - x.max || x.n.localeCompare(y.n));

export const SCREEN_COUNT = THEATRES.reduce((n, t) => n + t.s.length, 0);
export const MAX_W = Math.max(...THEATRES.map((t) => t.max));

export type Ref = { ti: number; si: number };

/** Default line-up for the head-to-head: the city's flagship screens. */
export const FLAGSHIPS: Ref[] = (() => {
  const out: Ref[] = [];
  const add = (theatre: RegExp, screen?: RegExp) =>
    THEATRES.forEach((t, ti) => {
      if (!theatre.test(t.n)) return;
      t.s.forEach((x, si) => {
        if (!screen || screen.test(x.n)) out.push({ ti, si });
      });
    });
  add(/^Allu Cinemas/i, /dolby/i);
  add(/^Prasads Multiplex/i);
  add(/^Mythri Vimal/i);
  add(/^Mythri Ranga/i);
  add(/^Devi 70MM/i);
  add(/^AMB Cinemas$/i, /screen 1/i);
  return out;
})();

/** Ratio used when a screen's own ratio is not published. */
export const DEFAULT_RATIO = 2.39;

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
