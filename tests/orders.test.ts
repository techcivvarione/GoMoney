import assert from "node:assert/strict";
import { test } from "node:test";
import { amountOf, countUndated, distrustOneOffs, findDate, mergeOrders, needsCheck, parseAmount, parseOrders, reconcile, toCsv } from "../lib/orders.ts";

const now = new Date(2026, 11, 23);
const card = (name: string, date: string, amount: string, status = "Delivered") =>
  `${name}\nMadhapur, Hyderabad\nView menu\n1 x Combo\nOrder placed on ${date} ${amount}\n${status}\nRate ***** Reorder`;

test("reads cards and skips cancelled ones in the flag", () => {
  const o = parseOrders([card("KFC", "28 Nov, 1:10PM", "₹345.60"), card("Truffles", "02 Jan 2024, 12:05AM", "₹1,289", "Cancelled")].join("\n"), now);
  assert.deepEqual(o.map((x) => [x.id, x.restaurant, amountOf(x), x.cancelled]), [
    ["2026-11-28T13:10", "KFC", 345.6, false],
    ["2024-01-02T00:05", "Truffles", 1289, true],
  ]);
});

test("cards without a Reorder button do not leak into each other", () => {
  const o = parseOrders("KFC\nAddr\nView menu\n3 Nov, 1:10PM\n₹100\nCancelled\nTruffles\nAddr\nView menu\n2 Nov, 1:10PM\n₹200\nDelivered", now);
  assert.deepEqual(o.map((x) => [x.restaurant, amountOf(x), x.cancelled]), [["KFC", 100, true], ["Truffles", 200, false]]);
});

test("a date with no year is never in the future", () => {
  assert.equal(findDate("24 Dec, 8:00PM", now)?.date, "2025-12-24");
  assert.equal(findDate("23 Dec, 8:00PM", now)?.date, "2026-12-23");
  assert.equal(findDate("December 12, 2025 at 8:45 PM", now)?.time, "20:45");
  assert.equal(findDate("31 Feb, 8:00PM", now), null);
});

test("common OCR slips in dates still parse", () => {
  for (const s of ["10ct 2025 at 1:00 PM", "1 0ct 2025 at 1:00 PM", "1Oct 2025, 1:00PM"])
    assert.deepEqual(findDate(s, now), { date: "2025-10-01", time: "13:00" }, s);
});

test("a card whose date is unreadable is reported", () => {
  const good = card("KFC", "28 Nov, 1:10PM", "₹345");
  assert.equal(countUndated([good, card("KFC", "2# N@v", "₹99"), good].join("\n"), now), 1);
  assert.equal(countUndated([good, good, good].join("\n"), now), 0);
});

test("malformed amounts are rejected", () => {
  assert.equal(parseAmount("1,23,456.50"), 123456.5);
  for (const bad of ["1.289", "345,60", "", "0", "12.345"]) assert.equal(parseAmount(bad), null, bad);
});

test("overlapping screenshots count once", () => {
  const a = parseOrders(card("KFC", "28 Nov, 1:10PM", "₹345.60"), now);
  assert.equal(mergeOrders(a, a).length, 1);
});

test("unverified, missing and conflicting amounts need checking", () => {
  const read = (amt: string) => parseOrders(card("KFC", "28 Nov, 1:10PM", amt), now);
  assert.equal(needsCheck(read("₹345")[0]), false);
  assert.equal(needsCheck(read("₹?345")[0]), true);
  assert.equal(needsCheck(read("")[0]), true);
  assert.equal(needsCheck(mergeOrders(read("₹345"), read("₹845"))[0]), true);
  const fixed = mergeOrders(read("₹?3345"), read("₹345"))[0];
  assert.equal(amountOf(fixed), 345);
  assert.equal(needsCheck(fixed), false);
  assert.equal(needsCheck(distrustOneOffs(read("₹345"))[0]), true);
});

test("a confirmed order survives a later import", () => {
  const [o] = parseOrders(card("KFC", "28 Nov, 1:10PM", "₹?345"), now);
  const merged = mergeOrders([{ ...o, confirmed: { amount: 99 } }], parseOrders(card("KFC", "28 Nov, 1:10PM", "₹345"), now));
  assert.equal(amountOf(merged[0]), 99);
});

test("CSV neutralises formulas", () => {
  const o = parseOrders(card("KFC", "28 Nov, 1:10PM", "₹345"), now)[0];
  assert.match(toCsv([{ ...o, restaurant: '=HYPERLINK("x")' }]), /"'=HYPERLINK\(""x""\)"/);
});

test("a status beside the next name does not attach to the previous card", () => {
  const o = parseOrders("Cafe A Delivered\n1 x Dosa\n₹100\n3 Oct 2025 at 1:00 PM\nCafe B Cancelled\n1 x Dosa\n₹200\n2 Oct 2025 at 1:00 PM", now);
  assert.deepEqual(o.map((x) => [x.restaurant, amountOf(x), x.cancelled]), [["", 100, false], ["Cafe B", 200, true]]);
});

test("OCR readings are verified only when both agree", () => {
  assert.equal(reconcile("378", "₹78"), "₹78");
  assert.equal(reconcile("1,289", "₹1,289"), "₹1,289");
  assert.equal(reconcile("3456.30", "₹466.30"), "₹?466.30");
  assert.equal(reconcile("3460", "4460"), "₹?460");
  assert.equal(reconcile("1,845", "41,845"), "₹?1,845");
  assert.equal(reconcile("500081", "500081"), "");
});
