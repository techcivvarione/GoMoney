"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CHAINS, FORMATS, SCREEN_COUNT, THEATRES, formatOf, hallHref } from "../data";

export default function Directory() {
  const [q, setQ] = useState("");
  const [chain, setChain] = useState<string | null>(null);
  const [format, setFormat] = useState<string | null>(null);
  const [sort, setSort] = useState<"name" | "size">("name");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = THEATRES.filter(
      (t) =>
        (!chain || t.chain === chain) &&
        (!format || t.s.some((s) => formatOf(s) === format)) &&
        (!needle || t.n.toLowerCase().includes(needle) || t.a.toLowerCase().includes(needle)),
    );
    return sort === "size" ? [...out].sort((a, b) => b.max - a.max || a.n.localeCompare(b.n)) : out;
  }, [q, chain, format, sort]);

  return (
    <main className="wrap py-10">
      <p className="eyebrow">
        {THEATRES.length} theatres · {SCREEN_COUNT} screens
      </p>
      <h1 className="display mt-3 text-[clamp(2.6rem,6vw,4.5rem)]">Every screen in Hyderabad</h1>

      <div className="mt-8 grid gap-5 border-t border-paper pt-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <label>
          <span className="eyebrow mb-1.5 block">Search</span>
          <input
            id="theatre-search"
            type="search"
            className="field"
            placeholder="Theatre or area"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="flex flex-col gap-3">
          <Filter label="Chain" options={CHAINS} value={chain} onChange={setChain} />
          <Filter label="Format" options={FORMATS} value={format} onChange={setFormat} />
        </div>
      </div>

      <div className="mt-8 flex items-baseline justify-between gap-4">
        <p className="text-sm text-mute" aria-live="polite">
          {list.length} {list.length === 1 ? "theatre" : "theatres"}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn btn-sm" aria-pressed={sort === "name"} onClick={() => setSort("name")}>
            A–Z
          </button>
          <button type="button" className="btn btn-sm" aria-pressed={sort === "size"} onClick={() => setSort("size")}>
            Biggest screen
          </button>
        </div>
      </div>

      <ul className="mt-4 border-b border-line">
        {list.map((t) => (
          <li key={t.slug} className="grid gap-x-10 gap-y-3 border-t border-line py-5 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
            <div>
              <h2 className="display text-2xl">{t.n}</h2>
              <p className="mt-1 text-sm text-mute">
                {t.a} · {t.s.length} {t.s.length === 1 ? "screen" : "screens"}
              </p>
            </div>
            <ul className="flex flex-wrap gap-2">
              {t.s.map((s, si) => {
                const fmt = formatOf(s);
                return (
                  <li key={si}>
                    <Link
                      href={hallHref(t, si)}
                      className="block rounded-md border border-line px-3 py-2 transition-colors hover:border-paper"
                    >
                      <span className="flex items-center gap-2 text-sm font-medium">
                        {s.n}
                        {fmt && <span className="tag tag-brass">{fmt}</span>}
                      </span>
                      <span className="num block text-xs text-mute">
                        {[s.w ? `${s.w} ft` : null, s.r ? `${s.r.toFixed(2)}:1` : null, s.s ? `${s.s} seats` : null]
                          .filter(Boolean)
                          .join(" · ") || "details not published"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
        {list.length === 0 && (
          <li className="border-t border-line py-10 text-mute">No theatre matches. Clear a filter or change the search.</li>
        )}
      </ul>
    </main>
  );
}

function Filter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="eyebrow w-14">{label}</span>
      <button type="button" className="btn btn-sm" aria-pressed={value === null} onClick={() => onChange(null)}>
        All
      </button>
      {options.map((o) => (
        <button key={o} type="button" className="btn btn-sm" aria-pressed={value === o} onClick={() => onChange(value === o ? null : o)}>
          {o}
        </button>
      ))}
    </div>
  );
}
