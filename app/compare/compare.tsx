"use client";

import Link from "next/link";
import { useState } from "react";
import { CHAINS, FLAGSHIPS, THEATRES, hallHref, type Ref, type Screen } from "../data";

type Row = {
  label: string;
  get: (s: Screen) => string | undefined;
  /** Numeric value used to mark the best column, when the row is rankable. */
  rank?: (s: Screen) => number | undefined;
};

const det = (k: string) => (s: Screen) => s.d?.[k];
const stars = (i: number) => (s: Screen) => (s.t ? s.t[i].toFixed(1) : undefined);
const star = (i: number) => (s: Screen) => s.t?.[i];

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Screen",
    rows: [
      { label: "Size", get: (s) => (s.w ? `${s.w}${s.h ? ` × ${s.h}` : ""} ft` : undefined), rank: (s) => s.w },
      { label: "Aspect ratio", get: (s) => (s.r ? `${s.r.toFixed(2)}:1` : undefined) },
      { label: "Screen gain", get: det("Screen gain") },
      { label: "Certified", get: det("Certified") },
    ],
  },
  {
    title: "Picture",
    rows: [
      { label: "Projection", get: (s) => s.d?.Picture ?? s.p },
      { label: "Projector", get: det("Projector") },
      { label: "Resolution", get: (s) => s.d?.Resolution ?? s.q },
      { label: "Brightness", get: det("Brightness") },
      { label: "Contrast", get: det("Contrast") },
      { label: "Frame rate", get: det("Frame rate") },
      { label: "3D", get: det("3D") },
      { label: "Picture rating", get: stars(2), rank: star(2) },
    ],
  },
  {
    title: "Sound",
    rows: [
      { label: "Format", get: (s) => s.d?.Sound ?? s.a },
      { label: "Processor", get: det("Processor") },
      { label: "Speakers", get: det("Speakers") },
      { label: "Subwoofers", get: det("Subwoofers") },
      { label: "Amplifiers", get: det("Amplifiers") },
      { label: "Sound rating", get: stars(3), rank: star(3) },
    ],
  },
  {
    title: "Seating",
    rows: [
      { label: "Seats", get: (s) => s.s?.toLocaleString("en-IN") },
      { label: "Rows", get: (s) => s.rw?.toString() },
      { label: "Best rows", get: (s) => (s.b ? `${s.b[0]}–${s.b[1]}` : undefined) },
      { label: "Seat type", get: det("Seat type") },
      { label: "Seat rating", get: stars(4), rank: star(4) },
    ],
  },
  {
    title: "Overall",
    rows: [
      {
        label: "Moviegoer rating",
        get: (s) => (s.t ? `${s.t[0].toFixed(1)} from ${s.t[1]}` : undefined),
        rank: star(0),
      },
    ],
  },
];

export default function Compare() {
  const [items, setItems] = useState<Ref[]>(FLAGSHIPS);
  const [ti, setTi] = useState(0);
  const [si, setSi] = useState(0);
  const cols = items.map((r) => ({ ref: r, t: THEATRES[r.ti], s: THEATRES[r.ti].s[r.si] }));
  const already = items.some((r) => r.ti === ti && r.si === si);

  return (
    <main className="wrap py-10">
      <p className="eyebrow">Head to head</p>
      <h1 className="display mt-3 text-[clamp(2.6rem,6vw,4.5rem)]">The flagship screens, spec by spec</h1>
      <p className="mt-4 max-w-[62ch] text-mute">
        Brass marks the best figure in a row. Add any screen in the city, or open one in the hall to sit in it.
      </p>

      <form
        className="mt-8 grid gap-3 border-t border-paper pt-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!already) setItems((c) => [...c, { ti, si }]);
        }}
      >
        <label>
          <span className="eyebrow mb-1.5 block">Theatre</span>
          <select
            id="cmp-theatre"
            className="field"
            value={ti}
            onChange={(e) => {
              setTi(Number(e.target.value));
              setSi(0);
            }}
          >
            {CHAINS.map((c) => (
              <optgroup key={c} label={c}>
                {THEATRES.map((t, i) => (t.chain === c ? <option key={t.slug} value={i}>{`${t.n} — ${t.a}`}</option> : null))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          <span className="eyebrow mb-1.5 block">Screen</span>
          <select id="cmp-screen" className="field" value={si} onChange={(e) => setSi(Number(e.target.value))}>
            {THEATRES[ti].s.map((x, i) => (
              <option key={i} value={i}>
                {x.n}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-primary" disabled={already}>
          Add to comparison
        </button>
        <button type="button" className="btn" onClick={() => setItems(FLAGSHIPS)}>
          Reset
        </button>
      </form>

      {cols.length === 0 ? (
        <p className="mt-10 text-mute">Nothing to compare yet. Add a screen above, or reset to the flagship line-up.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="cmp-key border-t-0" scope="col">
                  <span className="sr-only">Spec</span>
                </th>
                {cols.map((c, i) => (
                  <th key={`${c.ref.ti}-${c.ref.si}`} scope="col" className="cmp-cell border-t-0 pb-4 font-normal">
                    <span className="display block text-xl leading-tight">{c.t.n}</span>
                    <span className="mt-1 block text-xs text-mute">
                      {c.s.n} · {c.t.a}
                    </span>
                    <span className="mt-2 flex gap-3 text-xs">
                      <Link href={hallHref(c.t, c.ref.si)} className="link">
                        Sit here
                      </Link>
                      <button
                        type="button"
                        className="link text-mute"
                        onClick={() => setItems((all) => all.filter((_, j) => j !== i))}
                        aria-label={`Remove ${c.t.n} ${c.s.n}`}
                      >
                        Remove
                      </button>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            {GROUPS.map((g) => {
              const rows = g.rows.filter((r) => cols.some((c) => r.get(c.s)));
              if (!rows.length) return null;
              return (
                <tbody key={g.title}>
                  <tr>
                    <th colSpan={cols.length + 1} scope="colgroup" className="cmp-group">
                      <span className="display sticky left-0 text-2xl">{g.title}</span>
                    </th>
                  </tr>
                  {rows.map((r) => {
                    const ranks = cols.map((c) => r.rank?.(c.s));
                    const known = ranks.filter((x): x is number => x !== undefined);
                    const best = known.length > 1 ? Math.max(...known) : undefined;
                    return (
                      <tr key={r.label}>
                        <th scope="row" className="cmp-key">
                          {r.label}
                        </th>
                        {cols.map((c, i) => {
                          const v = r.get(c.s);
                          const win = best !== undefined && ranks[i] === best;
                          return (
                            <td
                              key={`${c.ref.ti}-${c.ref.si}`}
                              className={`cmp-cell ${win ? "font-medium text-brass" : ""} ${v ? "" : "text-faint"}`}
                            >
                              {v ?? "—"}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
          </table>
        </div>
      )}
      <p className="mt-6 text-sm text-mute">Ratings are out of 5. A dash means the figure isn’t published.</p>
    </main>
  );
}
