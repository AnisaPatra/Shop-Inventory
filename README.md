# Shop-Inventory

Offline-first Vite + React + TypeScript shop counter and inventory manager.

Created this project to manage inventory of goods and query easily about the products, this is specifically for local kirana shops. The projects supports offline access while keeping the database within the browser with options to import/export data.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

Open the app once while online to install/cache the PWA. Then test by enabling airplane mode and reloading. Product records are stored in this browser's IndexedDB and do not sync between devices.

## Current v1 scope
- Ask counter: typed product price and quantity/rupee calculations
- Admin: add, edit, soft-delete products
- JSON export/import backup
- PWA app shell caching
- Optional browser Web Speech API input and speech synthesis output

## Notes
- Prices are stored as INR per the product's selected unit.
- Mass and volume units normalize to grams and millilitres for calculations.
- Voice recognition depends on browser/device support and may require internet; typed queries are the reliable offline path.
- For a public deployment, serve over HTTPS.
- Android/Capacitor wrapper is intentionally deferred until the PWA has been tested on target devices.

## Android (later phase)
After PWA validation, add Capacitor and generate the Android project. Web Speech support inside Android WebView must be verified on the target devices before deciding whether a native speech plugin is needed.


## Phase 2 validation notes
- Product names are required; prices and optional stock quantities must be finite and non-negative.
- Alias entries are trimmed and deduplicated.
- Soft-deleted products are excluded from normal search and cannot be edited through the active-product flow.
- Backup imports validate product records and reject duplicate IDs before writing in a single IndexedDB transaction.
- Mass, volume, and count are separate dimensions. For example, a gram-based price cannot be calculated from a piece-based product.
- Export backups regularly. Import merges by product ID; matching IDs are updated, other records are added.

