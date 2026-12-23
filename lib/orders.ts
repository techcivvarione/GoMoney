export type Reading = { n: number; sure: boolean };

export type Order = {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM, or "" when not shown
  restaurant: string;
  /** Every amount read for this order, so repeat sightings can outvote a misread. */
  readings: Record<string, Reading>;
  cancelled: boolean;
  seen: number;
  /** Set once the user has corrected or confirmed the order. Imports never override it. */
  confirmed?: { amount: number };
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON = `(${MONTHS.join("|")})[a-z]*`;
const TAIL = String.raw`(?:[\s,.]+(20\d{2})(?!\d))?(?:[\s,.]*(?:at\s*)?(\d{1,2})[:.](\d{2})\s*([ap]\.?m)?)?`;
const DAY_FIRST = new RegExp(String.raw`(?<!\d)(\d{1,2})(?:st|nd|rd|th)?[\s-]*${MON}\b${TAIL}`, "i");
const MONTH_FIRST = new RegExp(String.raw`\b${MON}[\s.]*(\d{1,2})(?:st|nd|rd|th)?(?!\d)${TAIL}`, "i");

const CARD_END = /\bre-?order\b|\border again\b/i;
const CANCELLED = /\bcancell?ed\b|\brejected\b|\bpayment failed\b|\bnot delivered\b/i;
const FOOTER = /\bdelivered\b|\brate\b|\brating\b/i;
// A status on its own line closes a card. Beside a name, it belongs to the next one.
const STATUS_LINE = /^\W*(order\s+)?(delivered|cancell?ed|rejected|payment failed|not delivered|rate|rating|your rating)\b/i;
const VIEW_MENU = /\bview menu\b/i;

/** Strict on purpose: malformed digits must be reviewed, not guessed. */
export function parseAmount(s: string): number | null {
  const t = s.trim();
  if (!/^(\d+|\d{1,3}(,\d{2,3})*,\d{3})(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t.replace(/,/g, ""));
  return n > 0 && n < 1_000_000 ? n : null;
}

/** Compare both OCR readings of an amount. Only agreement on ₹ and digits is verified. */
export function reconcile(first: string, second: string): string {
  const a = first.replace(/[^\d.,]/g, "");
  const raw = second.replace(/\s/g, "");
  const m = raw.match(/₹(\d[\d,.]*)/);
  if (m) {
    const b = m[1].replace(/[.,]+$/, "");
    const agree = a === b || a.slice(1) === b;
    return `${agree && parseAmount(b) !== null ? "₹" : "₹?"}${b}`;
  }
  // Neither saw a ₹. If they disagree only on the first character, that character
  // is probably the ₹: suggest the rest, but leave it for the user to check.
  const b = raw.replace(/[^\d.,]/g, "").replace(/[.,]+$/, "");
  const guess = b.slice(1) === a ? a : a.slice(1) === b ? b : a !== b && a.slice(1) === b.slice(1) ? a.slice(1) : "";
  return parseAmount(guess) !== null ? `₹?${guess}` : "";
}

type FoundAmount = { value: number; sure: boolean };

/** `₹123` is a verified amount. `₹?123` is one the OCR step could not verify. */
function findAmount(line: string): FoundAmount | null {
  const m = line.match(/(?:₹|\bRs\.?|\bINR)\s*(\??)\s*(\d[\d,.]*)/i);
  if (!m) return null;
  const digits = m[2].replace(/[.,]+$/, "");
  const value = parseAmount(digits);
  if (value !== null) return { value, sure: !m[1] };
  const loose = Number(digits.replace(/[^\d]/g, ""));
  return loose > 0 && loose < 1_000_000 ? { value: loose, sure: false } : null;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function findDate(line: string, now: Date): { date: string; time: string } | null {
  line = line.replace(/(\d{0,2})\s*[0Q]ct\b/i, "$1 Oct"); // a common OCR slip
  let day: number, mon: string, rest: (string | undefined)[];
  const a = line.match(DAY_FIRST);
  if (a) {
    day = +a[1]; mon = a[2]; rest = a.slice(3);
  } else {
    const b = line.match(MONTH_FIRST);
    if (!b) return null;
    mon = b[1]; day = +b[2]; rest = b.slice(3);
  }
  const month = MONTHS.indexOf(mon.toLowerCase());
  const [y, hh, mm, ap] = rest;
  let time = "";
  if (hh && mm) {
    let h = +hh;
    if (ap) h = (h % 12) + (ap.toLowerCase().startsWith("p") ? 12 : 0);
    if (h < 24 && +mm < 60) time = `${pad(h)}:${mm}`;
  }
  // With no year shown, it is the most recent such date that is not in the future.
  let year = y ? +y : now.getFullYear();
  if (!y && new Date(year, month, day) > now) year--;
  const d = new Date(year, month, day);
  if (d.getMonth() !== month || d.getDate() !== day) return null;
  return { date: `${year}-${pad(month + 1)}-${pad(day)}`, time };
}

function cleanName(s: string): string {
  return s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})!]+$/gu, "").trim();
}

function findRestaurant(lines: string[], dateAt: number, firstOnScreen: boolean): string {
  const before = lines.slice(0, dateAt);
  const menu = before.findIndex((l) => VIEW_MENU.test(l));
  // A card cut off at the top of the screen would yield an item name instead.
  if (menu < 0 && firstOnScreen) return "";
  const at = menu < 0 ? 0 : Math.max(0, menu - 2);
  const name = cleanName((before[at] ?? "").replace(/\s+(delivered|cancell?ed|rejected)\W*$/i, ""));
  const plausible = /\p{L}{2}/u.test(name) && !/^\d+\s*x\b/i.test(name) && !VIEW_MENU.test(name) && !FOOTER.test(name);
  return plausible ? name : "";
}

/** Split into one block per order card, each holding at most one date. */
function splitCards(lines: string[], now: Date): string[][] {
  const cards: string[][] = [];
  let cur: string[] = [];
  let dated = false;
  const flush = () => {
    if (cur.length) cards.push(cur);
    cur = [];
    dated = false;
  };
  for (const line of lines) {
    const isFooter = CARD_END.test(line) || STATUS_LINE.test(line) || findAmount(line) !== null;
    const isDate = findDate(line, now) !== null;
    if (dated && (isDate || !isFooter)) flush();
    cur.push(line);
    dated ||= isDate;
    if (CARD_END.test(line)) flush();
  }
  flush();
  return cards;
}

const toLines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** Whole cards with an amount but no readable date. Edge cards are just cut off by the screen. */
export function countUndated(text: string, now = new Date()): number {
  return splitCards(toLines(text), now)
    .slice(1, -1)
    .filter((c) => c.some(findAmount) && !c.some((l) => findDate(l, now))).length;
}

export function parseOrders(text: string, now = new Date()): Order[] {
  const lines = toLines(text);
  const out: Order[] = [];
  splitCards(lines, now).forEach((card, i) => {
    const at = card.findIndex((l) => findDate(l, now));
    if (at < 0) return;
    const when = findDate(card[at], now)!;
    // Prefer the amount beside the date, then below it, then nearest above.
    const amount = [card[at], ...card.slice(at + 1), ...card.slice(0, at).reverse()]
      .map(findAmount)
      .find((a) => a !== null);
    if (!amount && !when.time) return; // a promo or heading, not an order
    const restaurant = findRestaurant(card, at, i === 0);
    out.push({
      id: when.time ? `${when.date}T${when.time}` : `${when.date}|${restaurant.toLowerCase()}|${amount?.value}`,
      ...when,
      restaurant,
      readings: amount ? { [amount.value]: { n: 1, sure: amount.sure } } : {},
      cancelled: card.some((l) => CANCELLED.test(l)),
      seen: 1,
    });
  });
  return out;
}

const ranked = (o: Order) =>
  Object.entries(o.readings).sort(([, a], [, b]) => Number(b.sure) - Number(a.sure) || b.n - a.n);

export function amountOf(o: Order): number | null {
  if (o.confirmed) return o.confirmed.amount;
  const best = ranked(o)[0];
  return best ? Number(best[0]) : null;
}

export function needsCheck(o: Order): boolean {
  if (o.confirmed || o.cancelled) return false;
  const [best, ...others] = ranked(o);
  if (!best || !best[1].sure) return true;
  return others.some(([, r]) => r.sure && r.n * 2 >= best[1].n);
}

/** Orders are identified by the minute they were placed, so overlapping screenshots are safe. */
export function mergeOrders(existing: Order[], incoming: Order[]): Order[] {
  const byId = new Map(existing.map((o) => [o.id, o]));
  for (const o of incoming) {
    const prev = byId.get(o.id);
    if (!prev) {
      byId.set(o.id, o);
      continue;
    }
    if (prev.confirmed) continue;
    const readings = { ...prev.readings };
    for (const [amt, r] of Object.entries(o.readings)) {
      const p = readings[amt];
      readings[amt] = { n: (p?.n ?? 0) + r.n, sure: r.sure || (p?.sure ?? false) };
    }
    byId.set(o.id, {
      ...prev,
      restaurant: prev.restaurant || o.restaurant,
      cancelled: prev.cancelled || o.cancelled,
      seen: prev.seen + o.seen,
      readings,
    });
  }
  return [...byId.values()].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}

/** In a recording a real card spans several frames; a one-off is likely a blurred date. */
export function distrustOneOffs(orders: Order[]): Order[] {
  return orders.map((o) =>
    o.seen > 1
      ? o
      : { ...o, readings: Object.fromEntries(Object.entries(o.readings).map(([k, r]) => [k, { ...r, sure: false }])) },
  );
}

export function toCsv(orders: Order[]): string {
  const cell = (v: string) => {
    // A leading = + - @ would run as a formula in Excel or Numbers.
    const safe = /^[=+\-@\t]/.test(v) ? `'${v}` : v;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = orders.map((o) =>
    [o.date, o.time, cell(o.restaurant), amountOf(o) ?? "", o.cancelled ? "cancelled" : "counted", needsCheck(o) ? "yes" : "no"].join(","),
  );
  return ["date,time,restaurant,amount_inr,status,needs_check", ...rows].join("\r\n");
}
