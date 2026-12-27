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

export type Theatre = {
  n: string;
  a: string;
  s: Screen[];
  slug: string;
  chain: string;
  /** Widest published screen, in feet (0 when none is published). */
  max: number;
};

export type Ref = { ti: number; si: number };

export const CHAINS = ["PVR", "INOX", "Asian", "AMB", "Cinepolis", "Miraj", "Mythri", "Independent"] as const;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function chainOf(name: string): string {
  if (/^PVR/i.test(name)) return "PVR";
  if (/^INOX/i.test(name)) return "INOX";
  if (/^Asian/i.test(name)) return "Asian";
  if (/^AMB/i.test(name)) return "AMB";
  if (/^Cinepolis/i.test(name)) return "Cinepolis";
  if (/^Miraj/i.test(name)) return "Miraj";
  if (/^Mythri/i.test(name)) return "Mythri";
  return "Independent";
}

// Screen data compiled from hyderabadtheatres.com. Treat as approximate.
export const THEATRES: Theatre[] = (raw as Pick<Theatre, "n" | "a" | "s">[])
  .map((t) => ({
    ...t,
    slug: slugify(t.n),
    chain: chainOf(t.n),
    max: Math.max(0, ...t.s.map((x) => x.w ?? 0)),
  }))
  .sort((x, y) => x.n.localeCompare(y.n));

export const SCREEN_COUNT = THEATRES.reduce((n, t) => n + t.s.length, 0);

/** Ratio used when a screen's own ratio is not published. */
export const DEFAULT_RATIO = 2.39;

export const ratioOf = (s: Screen) => s.r ?? (s.w && s.h ? s.w / s.h : DEFAULT_RATIO);
export const heightOf = (s: Screen) => (s.w ? (s.h ?? s.w / ratioOf(s)) : undefined);

/** Premium format a screen belongs to, if any. */
export const FORMATS = ["IMAX", "Dolby Cinema", "P[XL]", "EPIQ", "4DX", "LED", "PCX"] as const;
export function formatOf(s: Screen): (typeof FORMATS)[number] | undefined {
  const hay = `${s.n} ${s.p ?? ""} ${s.d?.Picture ?? ""}`;
  if (/imax/i.test(hay)) return "IMAX";
  if (/dolby cinema|dolby vision/i.test(hay)) return "Dolby Cinema";
  if (/p\[xl\]|pxl/i.test(hay)) return "P[XL]";
  if (/epiq/i.test(s.n)) return "EPIQ";
  if (/4dx/i.test(hay)) return "4DX";
  if (/\bled\b/i.test(hay)) return "LED";
  if (/pcx/i.test(s.n)) return "PCX";
  return undefined;
}

export const widestScreen = (t: Theatre) =>
  t.s.reduce((best, x, i, all) => ((x.w ?? 0) > (all[best].w ?? 0) ? i : best), 0);

export const findTheatre = (slug: string | null) => {
  const i = slug ? THEATRES.findIndex((t) => t.slug === slug) : -1;
  return i >= 0 ? i : THEATRES.findIndex((t) => /^Prasads/.test(t.n));
};

export const hallHref = (t: Theatre, si: number, film?: string) =>
  `/hall?t=${t.slug}&s=${si}${film ? `&v=${film}` : ""}`;

export const ALL_SCREENS = THEATRES.flatMap((t, ti) => t.s.map((s, si) => ({ t, s, ti, si })));

/** Largest screens by published width. */
export const BIGGEST = [...ALL_SCREENS].filter((x) => x.s.w).sort((a, b) => b.s.w! - a.s.w!);

/** Best-rated screens: member rating with at least 10 ratings, ties broken by width. */
export const TOP_RATED = [...ALL_SCREENS]
  .filter((x) => x.s.t && x.s.t[1] >= 10)
  .sort((a, b) => b.s.t![0] - a.s.t![0] || (b.s.w ?? 0) - (a.s.w ?? 0));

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
  add(/^PVR Lakeshore/i, /p\[xl\]/i);
  return out;
})();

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
