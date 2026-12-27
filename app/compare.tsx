"use client";

import { THEATRES, type Ref, type Screen } from "./data";

type Row = {
  label: string;
  get: (s: Screen) => string | undefined;
  /** Numeric value used to crown the best column, when the row is rankable. */
  rank?: (s: Screen) => number | undefined;
};

const det = (k: string) => (s: Screen) => s.d?.[k];
const stars = (i: number) => (s: Screen) => (s.t ? `${s.t[i].toFixed(1)} ★` : undefined);
const star = (i: number) => (s: Screen) => s.t?.[i];

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Screen",
    rows: [
      {
        label: "Size",
        get: (s) => (s.w ? `${s.w}${s.h ? ` × ${s.h}` : ""} ft` : undefined),
        rank: (s) => s.w,
      },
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
        label: "Member rating",
        get: (s) => (s.t ? `${s.t[0].toFixed(1)} ★ (${s.t[1]})` : undefined),
        rank: star(0),
      },
    ],
  },
];

export default function Compare({
  items,
  current,
  onOpen,
  onRemove,
  onAddCurrent,
  onReset,
}: {
  items: Ref[];
  current: Ref;
  onOpen: (r: Ref) => void;
  onRemove: (i: number) => void;
  onAddCurrent: () => void;
  onReset: () => void;
}) {
  const cols = items.map((r) => ({ ref: r, t: THEATRES[r.ti], s: THEATRES[r.ti].s[r.si] }));
  const hasCurrent = items.some((r) => r.ti === current.ti && r.si === current.si);

  return (
    <section id="compare" aria-label="Head to head" className="compare rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-amber-300">Head to head</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Hyderabad’s flagship screens, spec by spec</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Gold marks the best figure in a row. Tap a screen’s name to load it in the hall above.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onAddCurrent} disabled={hasCurrent} className="btn">
            + Add current screen
          </button>
          <button type="button" onClick={onReset} className="btn">
            Reset
          </button>
        </div>
      </div>

      {cols.length === 0 ? (
        <p className="py-6 text-sm text-zinc-400">Nothing to compare — add the current screen or reset.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="cmp-key cmp-head" scope="col">
                  <span className="sr-only">Spec</span>
                </th>
                {cols.map((c, i) => {
                  const on = c.ref.ti === current.ti && c.ref.si === current.si;
                  return (
                    <th key={`${c.ref.ti}-${c.ref.si}`} scope="col" className={`cmp-head cmp-cell ${on ? "cmp-on" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <button type="button" onClick={() => onOpen(c.ref)} className="text-left hover:text-amber-300">
                          <span className="block font-semibold leading-tight">{c.t.n}</span>
                          <span className="block text-xs font-normal text-zinc-400">
                            {c.s.n} · {c.t.a}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(i)}
                          aria-label={`Remove ${c.t.n} ${c.s.n}`}
                          className="text-zinc-500 hover:text-white"
                        >
                          ×
                        </button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            {GROUPS.map((g) => {
              const rows = g.rows.filter((r) => cols.some((c) => r.get(c.s)));
              if (!rows.length) return null;
              return (
                <tbody key={g.title}>
                  <tr>
                    <th colSpan={cols.length + 1} scope="colgroup" className="cmp-group">
                      {g.title}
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
                              className={`cmp-cell ${win ? "font-semibold text-amber-300" : ""} ${v ? "" : "text-zinc-600"}`}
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
      <p className="mt-3 text-xs text-zinc-500">
        Specs and member ratings are from hyderabadtheatres.com; “—” means the figure isn’t published.
      </p>
    </section>
  );
}
