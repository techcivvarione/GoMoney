"use client";

import { useMemo, useRef, useState } from "react";
import {
  MAX_H,
  MAX_W,
  PICTURE_RATIOS,
  THEATRES,
  TRAILERS,
  parseYouTubeId,
  type Trailer,
} from "./data";

const FRAME = 16 / 9;
const PERSON_FT = 5.7;

type Fit = "fit" | "fill";
type Scale = "true" | "max";

/** Geometry of the 16:9 player inside a screen, as fractions of the screen. */
function layout(screenRatio: number, picture: number, fit: Fit) {
  // Work in units where screen width = 1, screen height = 1 / screenRatio.
  const sh = 1 / screenRatio;
  const k = picture / screenRatio;
  const aw = fit === "fit" ? Math.min(1, k) : Math.max(1, k); // active picture width
  const ah = aw / picture;
  // The 16:9 frame that carries that active picture.
  const iw = picture >= FRAME ? aw : ah * FRAME;
  const ih = iw / FRAME;
  const lit = (Math.min(aw, 1) * Math.min(ah, sh)) / sh;
  const shown = (Math.min(aw, 1) * Math.min(ah, sh)) / (aw * ah);
  return { widthPct: iw * 100, heightPct: (ih / sh) * 100, lit, shown, aw: Math.min(aw, 1), ah: Math.min(ah, sh) };
}

export default function Cinema() {
  const [theatreId, setTheatreId] = useState(THEATRES[0].id);
  const [trailer, setTrailer] = useState<Trailer>(TRAILERS[0]);
  const [picture, setPicture] = useState(FRAME);
  const [fit, setFit] = useState<Fit>("fit");
  const [scale, setScale] = useState<Scale>("true");
  const [playing, setPlaying] = useState(false);
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const theatre = THEATRES.find((t) => t.id === theatreId) ?? THEATRES[0];
  const ratio = theatre.w / theatre.h;
  const geo = useMemo(() => layout(ratio, picture, fit), [ratio, picture, fit]);

  // Stage is sized to the largest screen so every theatre is drawn to one scale.
  const stageRatio = MAX_W / MAX_H;
  const fill = Math.min(1, ratio / stageRatio); // widest the screen can be drawn
  const screenWidthPct = scale === "true" ? (theatre.w / MAX_W) * 100 : fill * 100;
  const ftPerStage = scale === "true" ? MAX_W : theatre.w / fill;
  const personHeightPct = (PERSON_FT / (ftPerStage / stageRatio)) * 100;

  const pictureFt = { w: geo.aw * theatre.w, h: geo.ah * theatre.w };
  const poster = `https://i.ytimg.com/vi/${trailer.yt}/maxresdefault.jpg`;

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

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-amber-300/80">
            Hyderabad · Big screen simulator
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            First Day <span className="text-amber-300">First Screen</span>
          </h1>
        </div>
        <p className="max-w-md text-sm text-zinc-400">
          Pick a theatre, pick a trailer, and see exactly how the picture lands on that
          screen — drawn to scale, in feet.
        </p>
      </header>

      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Theatres */}
        <nav aria-label="Theatres" className="order-2 min-w-0 lg:order-1">
          <h2 className="label mb-2">Theatre</h2>
          <ul className="flex gap-2 overflow-x-auto pb-2 lg:max-h-[calc(100vh-11rem)] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-1">
            {THEATRES.map((t) => {
              const on = t.id === theatre.id;
              return (
                <li key={t.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTheatreId(t.id)}
                    className={`card w-56 text-left lg:w-full ${on ? "card-on" : ""}`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-medium">{t.name}</span>
                      <span className="font-mono text-xs text-amber-300">{Math.round(t.w)} ft</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-zinc-400">
                      {t.screen} · {t.area}
                    </span>
                    <span className="mt-2 block h-1 rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full bg-amber-300/80"
                        style={{ width: `${(t.w / MAX_W) * 100}%` }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Stage + controls */}
        <main className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <div
            ref={stageRef}
            className="hall relative mx-auto w-full overflow-hidden rounded-2xl"
            style={{ maxWidth: `calc((100vh - 21rem) * ${stageRatio})`, minWidth: "min(100%, 320px)" }}
          >
            <div className="relative mx-[4%] mt-[3%]" style={{ aspectRatio: stageRatio }}>
              {/* Screen */}
              <div
                className="screen absolute bottom-0 left-1/2 -translate-x-1/2 overflow-hidden bg-black"
                style={{ width: `${screenWidthPct}%`, aspectRatio: ratio }}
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
                      <span className="absolute left-1/2 top-1/2 grid h-[18%] min-h-10 aspect-square -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-amber-300 text-black shadow-[0_0_60px_rgba(252,211,77,.6)] transition group-hover:scale-110">
                        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2 translate-x-[6%]" fill="currentColor" aria-hidden>
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Person for scale */}
              <svg
                viewBox="0 0 20 60"
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-[1%] text-zinc-300/80"
                style={{ height: `${personHeightPct}%` }}
                fill="currentColor"
              >
                <circle cx="10" cy="5.5" r="5" />
                <path d="M3 14h14a2 2 0 0 1 2 2v17h-4v27h-4V38H9v22H5V33H1V16a2 2 0 0 1 2-2z" />
              </svg>
            </div>

            <div className="seats" aria-hidden />

            <div className="pointer-events-none absolute left-3 top-3 hidden rounded-md sm:block bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-zinc-300 backdrop-blur">
              {theatre.name} · {theatre.w} × {theatre.h} ft
            </div>
            <button type="button" onClick={goFullscreen} className="chip absolute right-3 top-3">
              Fullscreen
            </button>
          </div>

          {/* Readout */}
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat k="Screen" v={`${theatre.w} × ${theatre.h} ft`} sub={theatre.derived ? "height derived from ratio" : theatre.format} />
            <Stat k="Picture on screen" v={`${pictureFt.w.toFixed(1)} × ${pictureFt.h.toFixed(1)} ft`} sub={`${Math.round(pictureFt.w * pictureFt.h).toLocaleString("en-IN")} sq ft`} />
            <Stat k="Screen lit" v={`${Math.round(geo.lit * 100)}%`} sub={geo.shown < 0.995 ? `${Math.round((1 - geo.shown) * 100)}% of picture cropped` : "nothing cropped"} />
            <Stat k="Hall" v={theatre.projection} sub={[theatre.sound, theatre.seats && `${theatre.seats.toLocaleString("en-IN")} seats`].filter(Boolean).join(" · ")} />
          </dl>

          {/* Display controls */}
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Segment label="Picture ratio" value={picture} onChange={setPicture} options={PICTURE_RATIOS} />
            <Segment
              label="Projection"
              value={fit}
              onChange={setFit}
              options={[
                { label: "Fit", value: "fit" },
                { label: "Fill", value: "fill" },
              ]}
            />
            <Segment
              label="Scale"
              value={scale}
              onChange={setScale}
              options={[
                { label: "True size", value: "true" },
                { label: "Zoom in", value: "max" },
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
                      className={`card w-44 overflow-hidden p-0 text-left ${on ? "card-on" : ""}`}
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
                className={`min-w-0 flex-1 rounded-lg border bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-zinc-500 focus:border-amber-300/70 ${customError ? "border-red-400/70" : "border-white/10"}`}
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
        </main>
      </div>

      <footer className="text-xs text-zinc-500">
        Screen sizes are from public reporting and may differ from the venue’s own figures. Trailers are
        embedded from their official YouTube uploads.
      </footer>
    </div>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <dt className="label">{k}</dt>
      <dd className="mt-1 truncate font-mono text-sm text-zinc-100">{v}</dd>
      {sub ? <dd className="truncate text-xs text-zinc-500">{sub}</dd> : null}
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
