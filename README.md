# GoMoney

Adds up your Zomato spending from an iPhone screen recording or screenshots of your order history. No Zomato login.

## Run

```bash
npm install
npm run dev
npm test
npm run build && npm start
```

Deploys to Vercel with default settings. There are no environment variables and no backend.

## How it works

- `lib/ocr.ts` reads each image or video frame in the browser with Tesseract. The English model has no `₹` and reads `₹78` as `378`, so each amount is read again by the Tamil model, which knows the symbol. An amount is verified only when both agree. Everything else goes under "Check these amounts".
- `lib/orders.ts` turns text into orders. An order is identified by the minute it was placed, so overlapping screenshots count once.
- Orders are saved in the browser's `localStorage`. The production Content Security Policy blocks requests to any other server.
- `scripts/copy-ocr-assets.mjs` copies the OCR engine into `public/ocr` before `dev` and `build`.

## Limits

- Refunds that the order history does not label as cancelled must be marked by hand.
- When Zomato shows no year, the most recent matching past date is used.
- Clearing Safari website data deletes saved orders. Export a CSV to keep a copy.
