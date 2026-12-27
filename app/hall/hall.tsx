"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CHAINS,
  THEATRES,
  findTheatre,
  formatOf,
  heightOf,
  parseYouTubeId,
  ratioOf,
  widestScreen,
  type Screen,
} from "../data";
import { FILMS, findFilm, thumb, type Film } from "../films";

const FRAME = 16 / 9;
const YT_ORIGIN = "https://www.youtube-nocookie.com";

// Hall model, in feet. Published figures are used where they exist; the rest are typical values.
const SEAT_W = 1.85;
const ROW_PITCH = 3.6;
const ROW_RISE = 0.85;
const EYE = 3.7;
const SCREEN_BOTTOM = 4.5;
const ASSUMED_WIDTH = 45;

type Fit = "fill" | "fit";
type Seat = { row: number; col: number };

const rowLabel = (i: number): string =>
  i < 26
    ? String.fromCharCode(65 + i)
    : rowLabel(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26));

/** Seat plan from the published seat and row counts (or a generic hall when neither is published). */
function seating(sc: Screen) {
  if (!sc.s)
    return {
      rows: 12,
      counts: Array<number>(12).fill(18),
      widest: 18,
      published: false,
      estimatedRows: true,
    };
  const rows = sc.rw ?? Math.max(4, Math.round(Math.sqrt(sc.s / 2.2)));
  const base = Math.floor(sc.s / rows);
  const extra = sc.s - base * rows;
  const counts = Array.from(
    { length: rows },
    (_, i) => base + (i >= rows - extra ? 1 : 0),
  );
  return {
    rows,
    counts,
    widest: Math.max(...counts),
    published: true,
    estimatedRows: !sc.rw,
  };
}
type Seating = ReturnType<typeof seating>;

const aisleOf = (widest: number) => (widest >= 14 ? 2 : 0);

/** The seat a regular would pick: centre of the best-rated rows, or two-thirds back. */
function bestSeat(sc: Screen, st: Seating): Seat {
  const labels = Array.from({ length: st.rows }, (_, i) => rowLabel(i));
  const a = sc.b ? labels.indexOf(sc.b[0]) : -1;
  const b = sc.b ? labels.indexOf(sc.b[1]) : -1;
  const row =
    a >= 0 && b >= 0
      ? Math.round((a + b) / 2)
      : Math.min(st.rows - 1, Math.round(st.rows * 0.62));
  return { row, col: Math.floor(st.counts[row] / 2) };
}

/** Geometry of the 16:9 player inside a screen, as fractions of the screen. */
function fitFrame(screenRatio: number, fit: Fit) {
  const sh = 1 / screenRatio;
  const k = FRAME / screenRatio;
  const w = fit === "fit" ? Math.min(1, k) : Math.max(1, k);
  const h = w / FRAME;
  return {
    widthPct: w * 100,
    heightPct: (h / sh) * 100,
    lit: (Math.min(w, 1) * Math.min(h, sh)) / sh,
  };
}

export default function Hall() {
  const params = useSearchParams();
  const [ti, setTi] = useState(() => findTheatre(params.get("t")));
  const [si, setSi] = useState(() => {
    const t = THEATRES[findTheatre(params.get("t"))];
    const s = Number(params.get("s"));
    return params.get("s") !== null &&
      Number.isInteger(s) &&
      s >= 0 &&
      s < t.s.length
      ? s
      : widestScreen(t);
  });
  const [film, setFilm] = useState<Film>(() => {
    const v = params.get("v");
    const custom = v ? parseYouTubeId(v) : null;
    return (
      findFilm(v) ??
      (custom
        ? {
            id: custom,
            title: "Your video",
            by: "YouTube link",
            kind: "Link",
            date: "",
            yt: custom,
          }
        : FILMS[0])
    );
  });
  const [seat, setSeat] = useState<Seat | null>(null);
  const [flat, setFlat] = useState(false);
  const [fit, setFit] = useState<Fit>("fill");
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const theatre = THEATRES[ti];
  const sc = theatre.s[si] ?? theatre.s[0];
  const ratio = ratioOf(sc);
  const st = useMemo(() => seating(sc), [sc]);
  const at =
    seat && seat.row < st.rows && seat.col < st.counts[seat.row]
      ? seat
      : bestSeat(sc, st);
  const frame = useMemo(() => fitFrame(ratio, fit), [ratio, fit]);

  // Keep the address shareable.
  useEffect(() => {
    const q = new URLSearchParams({
      t: theatre.slug,
      s: String(si),
      v: film.id,
    });
    window.history.replaceState(null, "", `/hall?${q}`);
  }, [theatre.slug, si, film.id]);

  // World geometry, in feet.
  const sw = sc.w ?? ASSUMED_WIDTH;
  const sh = sw / ratio;
  const first = Math.max(16, sw * 0.45);
  const aisle = aisleOf(st.widest) * SEAT_W;
  const hallW = Math.max(sw + 14, st.widest * SEAT_W + aisle + 10);
  const depth = first + st.rows * ROW_PITCH + 8;
  const wallTop = SCREEN_BOTTOM + sh + 12;

  const n = st.counts[at.row];
  const half = Math.ceil(n / 2);
  // The default best seat sits dead centre; a chosen seat sits where it is on the plan.
  const cx = seat
    ? (at.col - (n - 1) / 2) * SEAT_W +
      (aisle ? (at.col >= half ? aisle / 2 : -aisle / 2) : 0)
    : 0;
  const cz = first + at.row * ROW_PITCH;
  const cy = at.row * ROW_RISE + EYE;
  const ground = Math.hypot(cx, cz);
  const yaw = (-Math.atan2(cx, cz) * 180) / Math.PI;
  // Look most of the way up to the screen centre, as a seated viewer does.
  const pitch =
    (0.75 * Math.atan2(SCREEN_BOTTOM + sh / 2 - cy, ground) * 180) / Math.PI;
  const viewAngle = (2 * Math.atan(sw / 2 / ground) * 180) / Math.PI;
  const u = (ft: number) => `${ft.toFixed(2)}cqw`;

  function command(func: string) {
    frameRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args: [] }),
      YT_ORIGIN,
    );
  }
  function togglePlay() {
    if (!started) {
      setStarted(true);
      setPaused(false);
      return;
    }
    command(paused ? "playVideo" : "pauseVideo");
    setPaused(!paused);
  }
  function toggleMute() {
    command(muted ? "unMute" : "mute");
    setMuted(!muted);
  }
  function restart() {
    frameRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: "seekTo", args: [0, true] }),
      YT_ORIGIN,
    );
    command("playVideo");
    setPaused(false);
  }
  function show(f: Film) {
    setFilm(f);
    setStarted(true);
    setPaused(false);
    setMuted(false);
  }
  function pickTheatre(i: number) {
    setTi(i);
    setSi(widestScreen(THEATRES[i]));
    setSeat(null);
  }
  function submitLink(e: React.FormEvent) {
    e.preventDefault();
    const id = parseYouTubeId(link);
    setLinkError(!id);
    if (id)
      show({
        id,
        title: "Your video",
        by: "YouTube link",
        kind: "Link",
        date: "",
        yt: id,
      });
  }
  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stageRef.current?.requestFullscreen?.();
  }

  // The picture: an oversized player cropped to the 16:9 frame, under a shield, so YouTube's
  // title bar and hover controls never show. Our own controls sit below the hall.
  const picture = (
    <div
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
      style={{ width: `${frame.widthPct}%`, height: `${frame.heightPct}%` }}
    >
      {started && (
        <iframe
          key={film.yt}
          ref={frameRef}
          className="pointer-events-none absolute left-0 top-[-50%] h-[200%] w-full border-0"
          src={`${YT_ORIGIN}/embed/${film.yt}?autoplay=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&playsinline=1&loop=1&playlist=${film.yt}&enablejsapi=1`}
          title={`${film.title} — ${film.kind}`}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          tabIndex={-1}
        />
      )}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={started && !paused ? "Pause" : `Play ${film.title}`}
        className="absolute inset-0 block h-full w-full cursor-pointer"
      >
        {(!started || paused) && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={film.yt}
              src={thumb(film.yt, "maxres")}
              alt=""
              decoding="async"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.src.includes("hqdefault"))
                  img.src = thumb(film.yt, "hq");
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute inset-0 bg-black/35" />
            <span className="absolute left-1/2 top-1/2 grid aspect-square w-[9%] min-w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-paper text-ink">
              <svg
                viewBox="0 0 24 24"
                className="w-[42%] translate-x-[8%]"
                fill="currentColor"
                aria-hidden
              >
                <path d="M7 4v16l13-8z" />
              </svg>
            </span>
          </>
        )}
      </button>
    </div>
  );

  const height = heightOf(sc);
  const fmt = formatOf(sc);
  const specs: [string, string | undefined][] = [
    ["Screen", sc.w ? `${sc.w} × ${height!.toFixed(1)} ft` : undefined],
    ["Aspect ratio", sc.r ? `${sc.r.toFixed(2)}:1` : undefined],
    [
      "Seats",
      sc.s
        ? `${sc.s.toLocaleString("en-IN")}${sc.rw ? ` in ${sc.rw} rows` : ""}`
        : undefined,
    ],
    ["Best rows", sc.b ? `${sc.b[0]}–${sc.b[1]}` : undefined],
    ["Projection", sc.d?.Picture ?? sc.p],
    ["Projector", sc.d?.Projector],
    ["Resolution", sc.d?.Resolution ?? sc.q],
    ["Brightness", sc.d?.Brightness],
    ["Contrast", sc.d?.Contrast],
    ["Frame rate", sc.d?.["Frame rate"]],
    ["3D", sc.d?.["3D"]],
    ["Sound", sc.d?.Sound ?? sc.a],
    ["Processor", sc.d?.Processor],
    ["Speakers", sc.d?.Speakers],
    ["Subwoofers", sc.d?.Subwoofers],
    ["Seat type", sc.d?.["Seat type"]],
    [
      "Member rating",
      sc.t ? `${sc.t[0].toFixed(1)} of 5 from ${sc.t[1]} ratings` : undefined,
    ],
  ];

  return (
    <main className="wrap flex flex-col gap-8 py-8">
      {/* Where you are */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end">
        <div className="min-w-0">
          <p className="eyebrow">
            {theatre.a}
            {fmt ? ` · ${fmt}` : ""}
          </p>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.6rem)]">
            {theatre.n}
            {sc.n !== theatre.n && <em className="text-mute"> {sc.n}</em>}
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 sm:col-span-1 lg:col-span-2">
            <span className="eyebrow mb-1.5 block">Theatre</span>
            <select
              id="theatre"
              className="field"
              value={ti}
              onChange={(e) => pickTheatre(Number(e.target.value))}
            >
              {CHAINS.map((c) => (
                <optgroup key={c} label={c}>
                  {THEATRES.map((t, i) =>
                    t.chain === c ? (
                      <option
                        key={t.slug}
                        value={i}
                      >{`${t.n} — ${t.a}`}</option>
                    ) : null,
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="col-span-2 sm:col-span-1 lg:col-span-2">
            <span className="eyebrow mb-1.5 block">Screen</span>
            <select
              id="screen"
              className="field"
              value={si}
              onChange={(e) => {
                setSi(Number(e.target.value));
                setSeat(null);
              }}
            >
              {theatre.s.map((x, i) => (
                <option key={i} value={i}>
                  {[x.n, x.w && `${x.w} ft`, x.r && `${x.r.toFixed(2)}:1`]
                    .filter(Boolean)
                    .join(" · ")}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* The hall */}
      <section aria-label="Hall view">
        {flat ? (
          <div
            ref={stageRef}
            className="stage mx-auto"
            style={{ aspectRatio: ratio, maxWidth: `calc(78vh * ${ratio})` }}
          >
            <div className="screen-flat">{picture}</div>
          </div>
        ) : (
          <div ref={stageRef} className="stage stage-3d">
            <div className="scene">
              <div
                className="world"
                style={{
                  transform: `translateZ(58cqw) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) translate3d(${u(-cx)}, ${u(cy)}, ${u(-cz)})`,
                }}
              >
                <div
                  className="wall-front"
                  style={{
                    left: u(-hallW / 2),
                    top: u(-wallTop),
                    width: u(hallW),
                    height: u(wallTop + 4),
                    transform: "translateZ(-0.3cqw)",
                  }}
                />
                {[-1, 1].map((side) => (
                  <div
                    key={side}
                    className="wall-side"
                    style={{
                      width: u(depth),
                      height: u(wallTop + 4),
                      transform: `translate3d(${u((side * hallW) / 2)}, ${u(-wallTop)}, 0) rotateY(-90deg)`,
                    }}
                  />
                ))}
                <div
                  className="floor"
                  style={{
                    left: u(-hallW / 2),
                    top: 0,
                    width: u(hallW),
                    height: u(first),
                    transform: "rotateX(90deg)",
                  }}
                />
                <div
                  className="screen-surface"
                  style={{
                    left: u(-sw / 2),
                    top: u(-(SCREEN_BOTTOM + sh)),
                    width: u(sw),
                    height: u(sh),
                  }}
                >
                  {picture}
                </div>
                {st.counts.slice(0, Math.max(0, at.row)).map((count, r) => {
                  const w = count * SEAT_W + aisle;
                  return (
                    <div
                      key={r}
                      className="seatrow"
                      style={
                        {
                          "--seat": `hsl(228 9% ${15 - (r / st.rows) * 8}%)`,
                          left: u(-w / 2),
                          top: u(-(r * ROW_RISE + 2.9)),
                          width: u(w),
                          height: u(7),
                          transform: `translateZ(${u(first + r * ROW_PITCH)})`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Our own transport and view controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={togglePlay}
            >
              {started && !paused ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={restart}
              disabled={!started}
            >
              Restart
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={toggleMute}
              disabled={!started}
            >
              {muted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className="btn btn-sm" onClick={fullscreen}>
              Full screen
            </button>
          </div>
          <p className="num text-sm text-mute" aria-live="polite">
            {flat
              ? `Screen only · ${Math.round(frame.lit * 100)}% of the screen lit`
              : `Seat ${rowLabel(at.row)}${at.col + 1} · ${Math.round(viewAngle)}° wide · ${Math.round(ground)} ft away`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={!flat}
              onClick={() => setFlat(false)}
            >
              From my seat
            </button>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={flat}
              onClick={() => setFlat(true)}
            >
              Screen only
            </button>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={fit === "fill"}
              onClick={() => setFit("fill")}
            >
              Fill screen
            </button>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={fit === "fit"}
              onClick={() => setFit("fit")}
            >
              Whole frame
            </button>
          </div>
        </div>
      </section>

      {/* Films */}
      <section aria-label="On screen">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-paper pt-5">
          <h2 className="display text-3xl">On screen</h2>
          <form onSubmit={submitLink} className="flex w-full max-w-md gap-2">
            <input
              id="yt-link"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError(false);
              }}
              placeholder="Or paste any YouTube link"
              aria-label="YouTube link"
              aria-invalid={linkError}
              inputMode="url"
              maxLength={200}
              className="field"
            />
            <button type="submit" className="btn">
              Screen it
            </button>
          </form>
        </div>
        {linkError && (
          <p role="alert" className="mt-2 text-sm text-accent">
            That isn’t a YouTube link. Paste the address of a YouTube video.
          </p>
        )}
        <ul className="rail mt-5">
          {FILMS.map((f) => {
            const on = f.yt === film.yt;
            return (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => show(f)}
                  aria-pressed={on}
                  className="group block w-full text-left"
                >
                  <span
                    className={`poster block ${on ? "ring-2 ring-accent ring-offset-2 ring-offset-ink" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(f.yt)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={320}
                      height={180}
                    />
                  </span>
                  <span className="mt-2 flex items-baseline justify-between gap-2">
                    <span
                      className={`truncate font-medium ${on ? "text-accent" : ""}`}
                    >
                      {f.title}
                    </span>
                    <span className="shrink-0 text-xs text-faint">
                      {f.kind}
                    </span>
                  </span>
                  <span className="block truncate text-sm text-mute">
                    {f.by}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Seats */}
      <section aria-label="Choose your seat" className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-t border-paper pt-5">
          <h2 className="display text-3xl">Choose your seat</h2>
          <button
            type="button"
            className="link text-sm text-mute"
            onClick={() => setSeat(null)}
          >
            Take the best seat
          </button>
        </div>
        <p className="mt-2 max-w-[70ch] text-sm text-mute">
          Tap any seat and the hall above moves you there.
          {st.published
            ? ` Drawn from ${sc.s!.toLocaleString("en-IN")} seats over ${st.rows} rows${st.estimatedRows ? " (row count estimated)" : ""}; the venue’s real aisles and row lengths will differ.`
            : " This screen’s seat count isn’t published, so this is a generic 216-seat hall."}
        </p>
        <SeatMap
          sc={sc}
          st={st}
          at={at}
          onPick={(x) => {
            setSeat(x);
            setFlat(false);
            stageRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }}
        />
      </section>

      {/* Specs */}
      <section aria-label="Screen details">
        <h2 className="display border-t border-paper pt-5 text-3xl">
          This screen
        </h2>
        <dl className="mt-4 grid gap-x-14 md:grid-cols-2">
          {specs.map(([k, v]) =>
            v ? (
              <div
                key={k}
                className="rule grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 py-2.5 text-sm"
              >
                <dt className="text-mute">{k}</dt>
                <dd>{v}</dd>
              </div>
            ) : null,
          )}
        </dl>
        {!sc.w && (
          <p className="mt-3 text-sm text-mute">
            This screen’s size isn’t published; the hall assumes a{" "}
            {ASSUMED_WIDTH} ft screen.
          </p>
        )}
      </section>
    </main>
  );
}

function SeatMap({
  sc,
  st,
  at,
  onPick,
}: {
  sc: Screen;
  st: Seating;
  at: Seat;
  onPick: (s: Seat) => void;
}) {
  const U = 10;
  const aisle = aisleOf(st.widest);
  const W = (st.widest + aisle) * U + 34;
  const top = 30;
  const H = top + st.rows * U + 4;
  const labels = Array.from({ length: st.rows }, (_, i) => rowLabel(i));
  const b0 = sc.b ? labels.indexOf(sc.b[0]) : -1;
  const b1 = sc.b ? labels.indexOf(sc.b[1]) : -1;

  return (
    <div className="mt-5">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto block w-full"
        style={{ maxWidth: Math.max(340, W * 2.1) }}
        role="group"
        aria-label={`Seat plan, ${st.rows} rows`}
        onClick={(e) => {
          const d = (e.target as SVGElement).dataset;
          if (d.r) onPick({ row: Number(d.r), col: Number(d.c) });
        }}
      >
        <path
          d={`M${W * 0.16} 12 Q${W / 2} 4 ${W * 0.84} 12`}
          fill="none"
          stroke="#ece8e0"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <text
          x={W / 2}
          y={22}
          textAnchor="middle"
          fontSize="4.6"
          letterSpacing="1.2"
          fill="#6a6d77"
        >
          SCREEN
        </text>
        {st.counts.map((n, r) => {
          const best =
            b0 >= 0 &&
            b1 >= 0 &&
            r >= Math.min(b0, b1) &&
            r <= Math.max(b0, b1);
          const half = Math.ceil(n / 2);
          const x0 = 17 + ((st.widest - n) / 2) * U;
          return (
            <g key={r}>
              <text
                x={7}
                y={top + r * U + 7}
                textAnchor="middle"
                fontSize="4.6"
                fill="#6a6d77"
              >
                {labels[r]}
              </text>
              {Array.from({ length: n }, (_, c) => (
                <rect
                  key={c}
                  data-r={r}
                  data-c={c}
                  x={x0 + (c + (aisle && c >= half ? aisle : 0)) * U + 1.2}
                  y={top + r * U + 1.2}
                  width={U - 2.4}
                  height={U - 2.4}
                  rx={1.6}
                  className={`seat ${at.row === r && at.col === c ? "seat-on" : best ? "seat-best" : ""}`}
                >
                  <title>{`${labels[r]}${c + 1}`}</title>
                </rect>
              ))}
            </g>
          );
        })}
      </svg>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-mute">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-accent" />{" "}
          your seat
        </span>
        {b0 >= 0 && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#7d6a45]" />{" "}
            best-rated rows
          </span>
        )}
        <span>Row A is nearest the screen.</span>
      </p>
    </div>
  );
}
