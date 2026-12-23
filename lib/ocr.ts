import type { Worker, Bbox, Line } from "tesseract.js";
import { countUndated, distrustOneOffs, mergeOrders, parseOrders, reconcile, type Order } from "./orders";

type Engines = { text: Worker; rupee: Worker };

async function startEngines(): Promise<Engines> {
  const { createWorker, PSM } = await import("tesseract.js");
  const base = `${location.origin}/ocr`;
  const opts = { workerPath: `${base}/worker.min.js`, corePath: base, langPath: base, workerBlobURL: false };
  const [text, rupee] = await Promise.all([
    createWorker("eng", 1, opts),
    // The English model has no ₹ and reads ₹78 as 378. The Tamil model knows ₹,
    // so it re-reads each amount.
    createWorker("tam", 1, opts),
  ]);
  await text.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
  await rupee.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
  return { text, rupee };
}

function canvasOf(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d", { willReadFrequently: true })! };
}

/** Normalise size and turn dark mode into dark-on-light text. */
function prepare(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const scale = 1179 / w;
  const { c, ctx } = canvasOf(1179, Math.round(h * scale));
  ctx.drawImage(src, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i + 1] = d[i + 2] = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    sum += d[i];
  }
  if (sum / (d.length / 4) < 110) {
    for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function crop(src: HTMLCanvasElement, b: Bbox): HTMLCanvasElement {
  const h = b.y1 - b.y0;
  // Reach left in case the first pass dropped the ₹ entirely.
  const x = Math.max(0, b.x0 - h);
  const y = Math.max(0, b.y0 - Math.round(h * 0.3));
  const w = Math.min(src.width, b.x1 + Math.round(h * 0.15)) - x;
  const height = Math.min(src.height, b.y1 + Math.round(h * 0.3)) - y;
  const { c, ctx } = canvasOf(w + 40, height + 20);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, x, y, w, height, 20, 10, w, height);
  return c;
}

const MONTH_WORD = /^[\d\W]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|0ct|nov|dec)/i;

async function readLine(line: Line, page: HTMLCanvasElement, rupee: Worker): Promise<string> {
  const words: string[] = [];
  for (const [i, word] of line.words.entries()) {
    const looksLikeAmount =
      /^\D{0,2}\d[\d,]*(\.\d{1,2})?\D{0,2}$/.test(word.text) &&
      word.text.replace(/\D/g, "").length > 1 &&
      !/([ap]m|0ct)$/i.test(word.text) &&
      // "28 Nov", "Nov 28", "2024," are parts of a date.
      !MONTH_WORD.test(line.words[i + 1]?.text ?? "") &&
      !MONTH_WORD.test(line.words[i - 1]?.text ?? "");
    if (!looksLikeAmount) {
      words.push(word.text);
      continue;
    }
    // Leave out a trailing chevron, which is easily read as another digit.
    const lastDigit = word.symbols.findLastIndex((s) => /\d/.test(s.text));
    const box = { ...word.bbox, x1: word.symbols[lastDigit]?.bbox.x1 ?? word.bbox.x1 };
    const { data } = await rupee.recognize(crop(page, box));
    const digits = word.symbols.slice(0, lastDigit + 1).map((s) => s.text).join("");
    words.push(reconcile(digits, data.text) || word.text);
  }
  return words.join(" ");
}

async function readPage(page: HTMLCanvasElement, e: Engines): Promise<{ orders: Order[]; undated: number }> {
  const { data } = await e.text.recognize(page, {}, { blocks: true, text: false });
  const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
  const out: string[] = [];
  for (const line of lines) out.push(await readLine(line, page, e.rupee));
  const text = out.join("\n");
  return { orders: parseOrders(text), undated: countUndated(text) };
}

function once(el: HTMLMediaElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The video stopped responding")), 20_000);
    const done = (fn: () => void) => () => {
      clearTimeout(timer);
      fn();
    };
    el.addEventListener(event, done(resolve), { once: true });
    el.addEventListener("error", done(() => reject(new Error("This video could not be opened"))), { once: true });
  });
}

function thumb(src: CanvasImageSource): Uint8ClampedArray {
  const { ctx } = canvasOf(48, 96);
  ctx.drawImage(src, 0, 0, 48, 96);
  return ctx.getImageData(0, 0, 48, 96).data;
}

function sameFrame(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) diff += Math.abs(a[i] - b[i]);
  return diff / (a.length / 4) < 1.5;
}

async function readVideo(file: File, e: Engines, onProgress: (f: number) => void, signal: AbortSignal) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  const url = URL.createObjectURL(file);
  try {
    const loaded = once(video, "loadeddata");
    video.src = url;
    video.load();
    await loaded;
    let orders: Order[] = [];
    let last: Uint8ClampedArray | null = null;
    const step = 0.4;
    for (let t = 0; t < video.duration; t += step) {
      if (signal.aborted) break;
      if (t > 0) {
        const seeked = once(video, "seeked");
        video.currentTime = t;
        await seeked;
      }
      const now = thumb(video);
      if (!last || !sameFrame(last, now)) {
        last = now;
        const page = await readPage(prepare(video, video.videoWidth, video.videoHeight), e);
        orders = mergeOrders(orders, page.orders);
      }
      onProgress(Math.min(1, (t + step) / video.duration));
    }
    // Other frames show the same card, so a missed date in one frame is not a lost order.
    return { orders: distrustOneOffs(orders), undated: 0 };
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
  }
}

async function readImage(file: File, e: Engines) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await readPage(prepare(img, img.naturalWidth, img.naturalHeight), e);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type ImportResult = { undated: string[]; empty: string[]; failed: string[] };

export async function importFiles(
  files: File[],
  cb: { onProgress: (fraction: number) => void; onOrders: (o: Order[]) => void; signal: AbortSignal },
): Promise<ImportResult> {
  const result: ImportResult = { undated: [], empty: [], failed: [] };
  // Keep the screen awake: iOS suspends the page when it locks.
  const lock = await navigator.wakeLock?.request("screen").catch(() => null);
  let engines: Engines | null = null;
  try {
    engines = await startEngines();
    for (const [i, file] of files.entries()) {
      if (cb.signal.aborted) break;
      const report = (f: number) => cb.onProgress((i + f) / files.length);
      try {
        const { orders, undated } = file.type.startsWith("video/")
          ? await readVideo(file, engines, report, cb.signal)
          : await readImage(file, engines);
        if (undated) result.undated.push(file.name);
        if (orders.length) cb.onOrders(orders);
        else if (!cb.signal.aborted) result.empty.push(file.name);
      } catch {
        result.failed.push(file.name);
      }
      report(1);
    }
  } finally {
    await Promise.all([engines?.text.terminate(), engines?.rupee.terminate()]);
    await lock?.release().catch(() => {});
  }
  return result;
}
