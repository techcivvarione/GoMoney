"use client";

import { useMemo, useRef, useState } from "react";
import Compare from "./compare";
import {
  DEFAULT_RATIO,
  FLAGSHIPS,
  MAX_W,
  PICTURE_RATIOS,
  SCREEN_COUNT,
  THEATRES,
  TRAILERS,
  parseYouTubeId,
  type Ref,
  type Screen,
  type Trailer,
} from "./data";

const FRAME = 16 / 9;
const PERSON_FT = 5.7;
const ROW_PITCH_FT = 3.7;

type Fit = "fit" | "fill";
type Seat = { row: number; col: number };

/** Geometry of the 16:9 player inside a screen, as fractions of the screen. */
function layout(screenRatio: number, picture: number, fit: Fit) {
  // Units: screen width = 1, screen height = 1 / screenRatio.
  const sh = 1 / screenRatio;
  const k = picture / screenRatio;
  const aw = fit === "fit" ? Math.min(1, k) : Math.max(1, k); // active picture width
  const ah = aw / picture;
  // The 16:9 frame that carries that active picture.
  const iw = picture >= FRAME ? aw : ah * FRAME;
  const ih = iw / FRAME;
  const vw = Math.min(aw, 1);
  const vh = Math.min(ah, sh);
  return {
    widthPct: iw * 100,
    heightPct: (ih / sh) * 100,
    lit: (vw * vh) / sh,
    shown: (vw * vh) / (aw * ah),
    vw,
    vh,
  };
}

const rowLabel = (i: number): string =>
  i < 26 ? String.fromCharCode(65 + i) : rowLabel(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26));

/** Schematic seating: published seat total spread over the published row count. */
function seating(sc: Screen) {
  if (!sc.s) return null;
  const rows = sc.rw ?? Math.max(4, Math.round(Math.sqrt(sc.s / 2.2)));
  const base = Math.floor(sc.s / rows);
  const extra = sc.s - base * rows;
  // Any remainder goes to the back rows, which are usually the longest.
  const counts = Array.from({ length: rows }, (_, i) => base + (i >= rows - extra ? 1 : 0));
  return { rows, counts, widest: Math.max(...counts), estimatedRows: !sc.rw };
}

const widest = (ti: number) =>
  THEATRES[ti].s.reduce((best, x, i, all) => ((x.w ?? 0) > (all[best].w ?? 0) ? i : best), 0);

export default function Cinema() {
  const [ti, setTi] = useState(0);
  const [si, setSi] = useState(() => widest(0));
  const [query, setQuery] = useState("");
  const [trailer, setTrailer] = useState<Trailer>(TRAILERS[0]);
  const [picture, setPicture] = useState(FRAME);
  const [fit, setFit] = useState<Fit>("fill");
  const [playing, setPlaying] = useState(false);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState(false);
  const [compare, setCompare] = useState<Ref[]>(FLAGSHIPS);
  const stageRef = useRef<HTMLDivElement>(null);

  const theatre = THEATRES[ti];
  const sc = theatre.s[si] ?? theatre.s[0];
  const ratio = sc.r ?? (sc.w && sc.h ? sc.w / sc.h : DEFAULT_RATIO);
  const height = sc.w ? (sc.h ?? sc.w / ratio) : undefined;
  const geo = useMemo(() => layout(ratio, picture, fit), [ratio, picture, fit]);
  const seats = useMemo(() => seating(sc), [sc]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return THEATRES.map((t, i) => ({ t, i })).filter(
      ({ t }) => !q || t.n.toLowerCase().includes(q) || t.a.toLowerCase().includes(q),
    );
  }, [query]);

  // View from the chosen seat: the screen shrinks with distance and skews off-centre.
  const view = useMemo(() => {
    if (!seat || !seats) return null;
    const w = sc.w ?? 50;
    const front = w * 0.5;
    const dist = front + seat.row * ROW_PITCH_FT;
    const n = seats.counts[seat.row];
    const side = seats.widest > 1 ? (seat.col - (n - 1) / 2) / ((seats.widest - 1) / 2) : 0;
    return {
      scale: front / dist,
      side,
      dist,
      angle: (2 * Math.atan(w / 2 / dist) * 180) / Math.PI,
      label: `${rowLabel(seat.row)}${seat.col + 1}`,
    };
  }, [seat, seats, sc.w]);

  function pickTheatre(i: number) {
    setTi(i);
    setSi(widest(i));
    setSeat(null);
  }

  function loadCustom(e: React.FormEvent) {
    e.preventDefault();
    const id = parseYouTubeId(custom);
    setCustomError(!id);
    if (!id) return;
    setTrailer({ id: `custom-${id}`, title: "Your trailer", by: "YouTube link", yt: id });
    setPlaying(true);
  }

  function goFullscreen() {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }

  const poster = `https://i.ytimg.com/vi/${trailer.yt}/maxresdefault.jpg`;
  const tech = [sc.p, sc.q, sc.a].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-amber-300/80">
            Hyderabad · {THEATRES.length} theatres · {SCREEN_COUNT} screens
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            First Day <span className="text-amber-300">First Screen</span>
          </h1>
        </div>
        <div className="flex max-w-md flex-col items-start gap-2 sm:items-end">
          <p className="text-sm text-zinc-400 sm:text-right">
            Pick any screen in Hyderabad and a trailer. The hall reshapes to that screen’s real ratio —
            then pick a seat to see it from there.
          </p>
          <a href="#compare" className="btn btn-gold">
            Compare the flagship screens ↓
          </a>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Theatres */}
        <nav aria-label="Theatres" className="order-2 min-w-0 lg:order-1">
          <h2 className="label mb-2">Theatre</h2>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search theatre or area"
            aria-label="Search theatres"
            type="search"
            className="field mb-2 w-full"
          />
          <ul className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto pr-1 lg:max-h-[calc(100vh-14rem)]">
            {matches.map(({ t, i }) => {
              const on = i === ti;
              return (
                <li key={t.n}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickTheatre(i)}
                    className={`card w-full text-left ${on ? "card-on" : ""}`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-medium">{t.n}</span>
                      {t.max > 0 && (
                        <span className="shrink-0 font-mono text-xs text-amber-300">{Math.round(t.max)} ft</span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-zinc-400">
                      {t.a} · {t.s.length} {t.s.length === 1 ? "screen" : "screens"}
                    </span>
                  </button>
                </li>
              );
            })}
            {matches.length === 0 && <li className="px-1 py-3 text-sm text-zinc-500">No theatre matches.</li>}
          </ul>
        </nav>

        <main className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          {/* Screens of the selected theatre */}
          <div>
            <h2 className="label mb-2">
              {theatre.n} · {theatre.a}
            </h2>
            <ul className="flex gap-2 overflow-x-auto pb-1">
              {theatre.s.map((x, i) => (
                <li key={x.n + i} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={i === si}
                    onClick={() => {
                      setSi(i);
                      setSeat(null);
                    }}
                    className={`card px-3 py-2 text-left ${i === si ? "card-on" : ""}`}
                  >
                    <span className="block text-sm font-medium">{x.n}</span>
                    <span className="block font-mono text-[11px] text-zinc-400">
                      {x.w ? `${x.w} ft` : "size n/a"} · {x.r ? `${x.r.toFixed(2)}:1` : "ratio n/a"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Hall: takes the shape of the selected screen */}
          <div
            ref={stageRef}
            className="hall relative mx-auto w-full overflow-hidden rounded-2xl"
            style={{ maxWidth: `max(300px, calc((100vh - 17rem) * ${ratio}))` }}
          >
            <div className="relative mx-[3.5%] mt-[3%]" style={{ aspectRatio: ratio }}>
              <div
                className="screen absolute inset-0 overflow-hidden bg-black"
                style={
                  view
                    ? {
                        transform: `perspective(1400px) rotateY(${(view.side * 22).toFixed(1)}deg) scale(${view.scale.toFixed(3)})`,
                      }
                    : undefined
                }
              >
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ width: `${geo.widthPct}%`, height: `${geo.heightPct}%` }}
                >
                  {playing ? (
                    <iframe
                      key={trailer.yt}
                      className="h-full w-full border-0"
                      src={`https://www.youtube-nocookie.com/embed/${trailer.yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
                      title={`${trailer.title} trailer`}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlaying(true)}
                      aria-label={`Play ${trailer.title} trailer`}
                      className="group relative h-full w-full cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        key={trailer.yt}
                        src={poster}
                        alt=""
                        decoding="async"
                        fetchPriority="high"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (!img.src.includes("hqdefault")) img.src = poster.replace("maxresdefault", "hqdefault");
                        }}
                        className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100"
                      />
                      <span className="absolute left-1/2 top-1/2 grid aspect-square h-[18%] min-h-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-amber-300 text-black shadow-[0_0_60px_rgba(252,211,77,.6)] transition group-hover:scale-110">
                        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2 translate-x-[6%]" fill="currentColor" aria-hidden>
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Person for scale (only when the screen size is published and we are not at a seat) */}
              {height && !view && (
                <svg
                  viewBox="0 0 20 60"
                  aria-hidden
                  className="pointer-events-none absolute bottom-0 left-[0.6%] text-white/70 drop-shadow-[0_0_4px_rgba(0,0,0,.9)]"
                  style={{ height: `${(PERSON_FT / height) * 100}%` }}
                  fill="currentColor"
                >
                  <circle cx="10" cy="5.5" r="5" />
                  <path d="M3 14h14a2 2 0 0 1 2 2v17h-4v27h-4V38H9v22H5V33H1V16a2 2 0 0 1 2-2z" />
                </svg>
              )}
            </div>

            <div className="seats" aria-hidden />

            <div className="pointer-events-none absolute left-3 top-3 hidden rounded-md bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-zinc-300 backdrop-blur sm:block">
              {view ? `View from seat ${view.label}` : `${theatre.n} · ${sc.n}`}
            </div>
            <div className="absolute right-3 top-3 flex gap-2">
              {view && (
                <button type="button" onClick={() => setSeat(null)} className="chip">
                  Leave seat
                </button>
              )}
              <button type="button" onClick={goFullscreen} className="chip">
                Fullscreen
              </button>
            </div>
          </div>

          {/* Readout */}
          <dl className="grid grid-cols-2 gap-2 xl:grid-cols-4">
            <Stat
              k="Screen"
              v={sc.w ? `${sc.w} × ${height!.toFixed(1)} ft` : "Size not published"}
              sub={`${ratio.toFixed(2)}:1${sc.r ? "" : " assumed"}${sc.w ? ` · ${Math.round((sc.w / MAX_W) * 100)}% of the city’s widest` : ""}`}
            />
            <Stat
              k="Picture on screen"
              v={sc.w ? `${(geo.vw * sc.w).toFixed(1)} × ${(geo.vh * sc.w).toFixed(1)} ft` : `${Math.round(geo.lit * 100)}% of screen`}
              sub={`${Math.round(geo.lit * 100)}% lit · ${geo.shown < 0.995 ? `${Math.round((1 - geo.shown) * 100)}% cropped` : "nothing cropped"}`}
            />
            <Stat
              k="Seating"
              v={sc.s ? `${sc.s.toLocaleString("en-IN")} seats` : "Not published"}
              sub={[sc.rw && `${sc.rw} rows`, sc.b && `best rows ${sc.b[0]}–${sc.b[1]}`].filter(Boolean).join(" · ") || "—"}
            />
            <Stat
              k={view ? `From seat ${view.label}` : "Projection & sound"}
              v={view ? `${Math.round(view.angle)}° wide view` : tech || "Not published"}
              sub={view ? `about ${Math.round(view.dist)} ft from the screen` : undefined}
            />
          </dl>

          {/* Display controls */}
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Segment label="Trailer picture shape" value={picture} onChange={setPicture} options={PICTURE_RATIOS} />
            <Segment
              label="Projection"
              value={fit}
              onChange={setFit}
              options={[
                { label: "Fill the screen", value: "fill" },
                { label: "Show whole frame", value: "fit" },
              ]}
            />
          </div>

          {/* Trailers */}
          <section aria-label="Trailers">
            <h2 className="label mb-2">Trailer</h2>
            <ul className="flex gap-3 overflow-x-auto pb-2">
              {TRAILERS.map((t) => {
                const on = t.yt === trailer.yt;
                return (
                  <li key={t.id} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setTrailer(t);
                        setPlaying(true);
                      }}
                      className={`card w-40 overflow-hidden p-0 text-left ${on ? "card-on" : ""}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${t.yt}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={320}
                        height={180}
                        className="aspect-video w-full object-cover"
                      />
                      <span className="block px-3 py-2">
                        <span className="block truncate text-sm font-medium">{t.title}</span>
                        <span className="block truncate text-xs text-zinc-400">{t.by}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <form onSubmit={loadCustom} className="mt-2 flex max-w-xl gap-2">
              <input
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setCustomError(false);
                }}
                placeholder="Or paste any YouTube link"
                aria-label="YouTube link"
                aria-invalid={customError}
                inputMode="url"
                maxLength={200}
                className={`field min-w-0 flex-1 ${customError ? "border-red-400/70" : ""}`}
              />
              <button type="submit" className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-200">
                Screen it
              </button>
            </form>
            {customError && (
              <p role="alert" className="mt-1 text-xs text-red-300">
                That doesn’t look like a YouTube link.
              </p>
            )}
          </section>

          {/* Seating */}
          <section aria-label="Seating">
            <h2 className="label mb-2">Seating · tap a seat to watch from there</h2>
            {seats ? (
              <SeatMap
                sc={sc}
                seats={seats}
                seat={seat}
                onPick={(x) => {
                  setSeat(x);
                  stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              />
            ) : (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-sm text-zinc-400">
                Seat count isn’t published for this screen yet.
              </p>
            )}
          </section>
        </main>
      </div>

      <Compare
        items={compare}
        current={{ ti, si }}
        onOpen={(r) => {
          setTi(r.ti);
          setSi(r.si);
          setSeat(null);
          stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }}
        onRemove={(i) => setCompare((c) => c.filter((_, j) => j !== i))}
        onAddCurrent={() => setCompare((c) => [...c, { ti, si }])}
        onReset={() => setCompare(FLAGSHIPS)}
      />

      <footer className="text-xs text-zinc-500">
        Screen and seat data compiled from{" "}
        <a className="underline hover:text-zinc-300" href="https://www.hyderabadtheatres.com/specs/" rel="noreferrer" target="_blank">
          hyderabadtheatres.com
        </a>{" "}
        and may differ from the venue’s own figures. Seat maps are schematic. Trailers are embedded from their official
        YouTube uploads.
      </footer>
    </div>
  );
}

function SeatMap({
  sc,
  seats,
  seat,
  onPick,
}: {
  sc: Screen;
  seats: NonNullable<ReturnType<typeof seating>>;
  seat: Seat | null;
  onPick: (s: Seat | null) => void;
}) {
  const U = 10; // one seat cell
  const aisle = seats.widest >= 14 ? 2 : 0; // centre aisle, in cells
  const cols = seats.widest + aisle;
  const W = cols * U + 30;
  const top = 26;
  const H = top + seats.rows * U + 6;
  const bestFrom = sc.b ? sc.b[0] : null;
  const bestTo = sc.b ? sc.b[1] : null;
  const labels = Array.from({ length: seats.rows }, (_, i) => rowLabel(i));
  const b0 = bestFrom ? labels.indexOf(bestFrom) : -1;
  const b1 = bestTo ? labels.indexOf(bestTo) : -1;

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto block w-full"
        style={{ maxWidth: Math.max(320, W * 2.2), maxHeight: "60vh" }}
        role="group"
        aria-label={`Seat map, ${sc.s} seats in ${seats.rows} rows`}
        onClick={(e) => {
          const d = (e.target as SVGElement).dataset;
          if (d.r) onPick({ row: Number(d.r), col: Number(d.c) });
        }}
      >
        <path d={`M${W * 0.14} 12 Q${W / 2} 2 ${W * 0.86} 12`} fill="none" stroke="#fcd34d" strokeWidth="2" strokeLinecap="round" />
        <text x={W / 2} y={20} textAnchor="middle" className="fill-zinc-500 font-mono" fontSize="5">
          SCREEN
        </text>
        {seats.counts.map((n, r) => {
          const best = b0 >= 0 && b1 >= 0 && r >= Math.min(b0, b1) && r <= Math.max(b0, b1);
          const half = Math.ceil(n / 2);
          const x0 = 15 + ((seats.widest - n) / 2) * U;
          return (
            <g key={r}>
              <text x={6} y={top + r * U + 7} textAnchor="middle" className="fill-zinc-500 font-mono" fontSize="5">
                {labels[r]}
              </text>
              {Array.from({ length: n }, (_, c) => {
                const on = seat?.row === r && seat.col === c;
                return (
                  <rect
                    key={c}
                    data-r={r}
                    data-c={c}
                    x={x0 + (c + (aisle && c >= half ? aisle : 0)) * U + 1}
                    y={top + r * U + 1}
                    width={U - 2}
                    height={U - 2}
                    rx={2}
                    className={`cursor-pointer transition-colors hover:fill-white ${
                      on ? "fill-white" : best ? "fill-amber-300/80" : "fill-rose-900/80"
                    }`}
                  >
                    <title>{`${labels[r]}${c + 1}`}</title>
                  </rect>
                );
              })}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
        {b0 >= 0 && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-300/80" /> best-rated rows
          </span>
        )}
        <span>
          Schematic: {sc.s?.toLocaleString("en-IN")} seats over {seats.rows} rows
          {seats.estimatedRows ? " (row count estimated)" : ""}, row A nearest the screen. Not the venue’s exact map.
        </span>
      </p>
    </div>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <dt className="label truncate">{k}</dt>
      <dd className="mt-1 truncate font-mono text-sm text-zinc-100" title={v}>
        {v}
      </dd>
      {sub ? (
        <dd className="truncate text-xs text-zinc-500" title={sub}>
          {sub}
        </dd>
      ) : null}
    </div>
  );
}

function Segment<T extends string | number>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { label: string; value: T }[];
}) {
  return (
    <div role="group" aria-label={label}>
      <div className="label mb-1.5">{label}</div>
      <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs transition ${
              o.value === value ? "bg-amber-300 text-black" : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
