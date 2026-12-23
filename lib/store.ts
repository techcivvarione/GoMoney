import type { Order } from "./orders";

const KEY = "gomoney.zomato.v1";
const EMPTY: Order[] = [];
let cache: Order[] | null = null;
const listeners = new Set<() => void>();

export function getOrders(): Order[] {
  if (cache) return cache;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(saved) ? (saved as Order[]) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

export const getServerOrders = () => EMPTY;

/** Returns false when the phone refused to save, e.g. storage is full or blocked. */
export function saveOrders(next: Order[]): boolean {
  cache = next;
  let ok = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
