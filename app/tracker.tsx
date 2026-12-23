"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { importFiles } from "@/lib/ocr";
import { amountOf, mergeOrders, needsCheck, parseAmount, parseOrders, toCsv, type Order } from "@/lib/orders";
import { getOrders, getServerOrders, saveOrders, subscribe } from "@/lib/store";

const inr = (n: number, digits = 0) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const total = (orders: Order[]) => orders.reduce((s, o) => s + (o.cancelled ? 0 : (amountOf(o) ?? 0)), 0);
const day = (o: Order) =>
  new Date(`${o.date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
  (o.time ? `, ${o.time}` : "");

function groupTotals(orders: Order[], key: (o: Order) => string): [string, number, number][] {
  const m = new Map<string, Order[]>();
  for (const o of orders) if (!o.cancelled && amountOf(o) !== null) m.set(key(o), [...(m.get(key(o)) ?? []), o]);
  return [...m].map(([k, v]) => [k, total(v), v.length]);
}

const button = "min-h-11 rounded-lg border border-line px-4 font-medium disabled:opacity-50";
const primary = "min-h-12 w-full rounded-lg bg-accent px-4 font-semibold text-on-accent disabled:opacity-50";
const field = "min-h-11 w-full rounded-lg border border-line bg-bg px-3 text-base";

export default function Tracker() {
  const orders = useSyncExternalStore(subscribe, getOrders, getServerOrders);
  const [year, setYear] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [paste, setPaste] = useState("");
  const abort = useRef<AbortController | null>(null);

  const years = [...new Set(orders.map((o) => o.date.slice(0, 4)))].sort().reverse();
  const activeYear = years.includes(year) ? year : "";
  const shown = orders.filter((o) => o.date.startsWith(activeYear));
  const counted = shown.filter((o) => !o.cancelled && amountOf(o) !== null);
  const toCheck = shown.filter(needsCheck);
  const settled = shown.filter((o) => !needsCheck(o));
  const sum = total(shown);

  function save(next: Order[]) {
    if (!saveOrders(next)) setMessage("Your phone would not save this. Export a CSV before closing the page.");
  }

  async function onFiles(files: File[]) {
    if (!files.length) return;
    const before = getOrders().length;
    abort.current = new AbortController();
    setMessage("");
    setProgress(0);
    try {
      const r = await importFiles(files, {
        onProgress: setProgress,
        onOrders: (o) => save(mergeOrders(getOrders(), o)),
        signal: abort.current.signal,
      });
      const parts = [`Added ${plural(getOrders().length - before, "new order")}.`];
      if (r.undated.length) parts.push(`Some orders were missed because the date was unreadable. Retake: ${r.undated.join(", ")}.`);
      if (r.empty.length) parts.push(`No orders found in ${plural(r.empty.length, "file")}: ${r.empty.join(", ")}.`);
      if (r.failed.length) parts.push(`Could not open ${plural(r.failed.length, "file")}: ${r.failed.join(", ")}.`);
      setMessage(parts.join(" "));
    } catch {
      setMessage("The text reader did not load. Check your connection and try again.");
    } finally {
      setProgress(null);
    }
  }

  function onPaste() {
    const found = parseOrders(paste);
    if (!found.length) {
      setMessage("No orders found in that text. It needs the date and the ₹ amount of each order.");
      return;
    }
    const before = getOrders().length;
    save(mergeOrders(getOrders(), found));
    setPaste("");
    setMessage(`Added ${plural(getOrders().length - before, "new order")}.`);
  }

  function update(next: Order) {
    save(getOrders().map((o) => (o.id === next.id ? next : o)));
  }

  function remove(id: string) {
    save(getOrders().filter((o) => o.id !== id));
  }

  function exportCsv() {
    const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(shown)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `zomato-orders${activeYear && `-${activeYear}`}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  const months = groupTotals(shown, (o) => o.date.slice(0, 7)).sort((a, b) => b[0].localeCompare(a[0]));
  const places = groupTotals(shown, (o) => o.restaurant || "Name not read").sort((a, b) => b[1] - a[1]);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-8 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <header>
        <h1 className="text-lg font-semibold">Zomato spending</h1>
        {orders.length > 0 && (
          <>
            <p className="mt-4 text-5xl font-bold tracking-tight tabular-nums" data-testid="total">{inr(sum)}</p>
            <p className="mt-2 text-muted">
              {plural(counted.length, "order")}
              {counted.length > 0 && `, ${inr(sum / counted.length)} on average`}
            </p>
            {toCheck.length > 0 && (
              <p className="mt-1 text-warn">
                <a href="#check" className="underline">{plural(toCheck.length, "order")} to check</a> before you trust this total
              </p>
            )}
            {years.length > 1 && (
              <select aria-label="Year" className={`${field} mt-4`} value={activeYear} onChange={(e) => setYear(e.target.value)}>
                <option value="">All years</option>
                {years.map((y) => <option key={y}>{y}</option>)}
              </select>
            )}
          </>
        )}
      </header>

      <section className="flex flex-col gap-3">
        {orders.length === 0 && (
          <ol className="list-decimal space-y-2 pl-5">
            <li>Open your order history in the Zomato app.</li>
            <li>Start an iPhone screen recording and scroll down slowly to your oldest order. Screenshots also work if each one overlaps the last.</li>
            <li>Come back here and add the recording or screenshots.</li>
          </ol>
        )}
        {progress === null ? (
          <label className={`${primary} flex cursor-pointer items-center justify-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent`}>
            Add recording or screenshots
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                void onFiles(files);
              }}
            />
          </label>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor="progress">Reading orders. Keep this page open.</label>
            <progress id="progress" className="w-full accent-accent" value={progress} max={1} />
            <button className={button} onClick={() => abort.current?.abort()}>Stop</button>
          </div>
        )}
        <p role="status" className="empty:hidden">{message}</p>
        <p className="text-sm text-muted">Everything is read and saved on this phone. Nothing is uploaded.</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-medium">Paste text instead</summary>
          <p className="mb-2 text-sm text-muted">In Photos, press and hold the text in a screenshot, choose Select All, copy, and paste it here.</p>
          <textarea aria-label="Order history text" className={`${field} py-2`} rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} />
          <button className={`${button} mt-2`} disabled={!paste.trim()} onClick={onPaste}>Add orders</button>
        </details>
      </section>

      {toCheck.length > 0 && (
        <section id="check">
          <h2 className="text-lg font-semibold">Check these amounts</h2>
          <p className="mt-1 text-sm text-muted">These were hard to read. Compare each one with the Zomato app, then save it.</p>
          <ul className="mt-2 divide-y divide-line">
            {toCheck.map((o) => <Row key={o.id} order={o} startOpen onSave={update} onRemove={remove} />)}
          </ul>
        </section>
      )}

      {months.length > 0 && (
        <Totals title="By month" rows={months.map(([m, t, n]) => [new Date(`${m}-01T00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" }), t, n])} />
      )}
      {places.length > 0 && <Totals title="By restaurant" rows={places} />}

      {settled.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Orders</h2>
          <ul className="mt-2 divide-y divide-line">
            {settled.map((o) => <Row key={o.id} order={o} onSave={update} onRemove={remove} />)}
          </ul>
        </section>
      )}

      {orders.length > 0 && (
        <section className="flex flex-wrap gap-3">
          <button className={button} onClick={exportCsv}>Export CSV</button>
          <button
            className={button}
            disabled={progress !== null}
            onClick={() => {
              if (confirm(`Delete all ${orders.length} saved orders from this phone?`)) {
                save([]);
                setMessage("");
              }
            }}
          >
            Delete all
          </button>
        </section>
      )}
    </main>
  );
}

function Totals({ title, rows }: { title: string; rows: [string, number, number][] }) {
  const [all, setAll] = useState(false);
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <table className="mt-2 w-full">
        <thead className="sr-only"><tr><th>Name</th><th>Orders</th><th>Spent</th></tr></thead>
        <tbody className="divide-y divide-line">
          {(all ? rows : rows.slice(0, 6)).map(([name, sum, n]) => (
            <tr key={name}>
              <td className="py-2.5 pr-3 break-words">{name}</td>
              <td className="py-2.5 pr-3 text-right text-sm whitespace-nowrap text-muted">{plural(n, "order")}</td>
              <td className="py-2.5 text-right font-medium tabular-nums">{inr(sum)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 6 && (
        <button className="min-h-11 font-medium text-accent" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      )}
    </section>
  );
}

function Row({ order, startOpen = false, onSave, onRemove }: {
  order: Order;
  startOpen?: boolean;
  onSave: (o: Order) => void;
  onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState(startOpen);
  const [name, setName] = useState(order.restaurant);
  const [text, setText] = useState(String(amountOf(order) ?? ""));
  const [cancelled, setCancelled] = useState(order.cancelled);
  const amount = amountOf(order);
  const typed = parseAmount(text);

  return (
    <li className="py-3">
      <button
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
        aria-expanded={open}
        onClick={() => {
          setName(order.restaurant);
          setText(String(amount ?? ""));
          setCancelled(order.cancelled);
          setOpen(!open);
        }}
      >
        <span className="min-w-0">
          <span className="block break-words">{order.restaurant || "Name not read"}</span>
          <span className="block text-sm text-muted">{day(order)}{order.cancelled && ", cancelled, not counted"}</span>
        </span>
        <span className={`font-medium tabular-nums ${order.cancelled ? "text-muted line-through" : ""}`}>
          {amount === null ? "No amount" : inr(amount, amount % 1 ? 2 : 0)}
        </span>
      </button>
      {open && (
        <form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed === null) return;
            onSave({ ...order, restaurant: name.trim(), cancelled, confirmed: { amount: typed } });
            setOpen(false);
          }}
        >
          <label className="text-sm">Restaurant<input className={field} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="text-sm">
            Amount in ₹
            <input className={field} inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="size-5 accent-accent" checked={cancelled} onChange={(e) => setCancelled(e.target.checked)} />
            Cancelled or refunded
          </label>
          <div className="flex gap-3">
            <button className={button} disabled={typed === null}>Save</button>
            <button type="button" className={button} onClick={() => onRemove(order.id)}>Delete</button>
          </div>
        </form>
      )}
    </li>
  );
}
