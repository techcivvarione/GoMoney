// Self-hosts the OCR engine so the app never talks to a third-party CDN.
import { cp, mkdir } from "node:fs/promises";

const out = new URL("../public/ocr/", import.meta.url);
const modules = new URL("../node_modules/", import.meta.url);
await mkdir(out, { recursive: true });

const files = [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "@tesseract.js-data/tam/4.0.0_best_int/tam.traineddata.gz",
];
await Promise.all(
  files.map((f) => cp(new URL(f, modules), new URL(f.split("/").pop(), out))),
);
