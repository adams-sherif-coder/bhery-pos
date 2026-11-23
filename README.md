# Elbhery · البحيري

A bilingual retail and wholesale point of sale with staff operations and owner reporting in one React app. It starts in Arabic on the owner's dashboard. The profile control in the header simulates switching people. Selecting Adam opens a perfume-only checkout.

## Run locally

From this directory with Node.js and pnpm installed:

```powershell
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5174
```

Open [the local demo](http://127.0.0.1:5174/). Keep the same browser and origin to continue a previous demo. To build or check the project:

```powershell
pnpm lint
pnpm test
pnpm build
pnpm preview
```

The production output is `dist/`. Vercel SPA rewrite configuration is included for a future deployment.

## Workspace

- **Checkout** supports scanner input ending in Enter, shared variant barcodes, held drafts, customer lookup, wholesale thresholds, per-unit discounts, cash change, split tender and receipt reprinting.
- **Operations** includes bilingual catalog editing, stock receiving, adjustments, labels, website order reservations, transfer-proof review, return approvals, shifts and expenses.
- **Owner reports** derive totals from individual sales, refunds and expenses. The report includes interval comparisons, product rankings, customers, shifts, tender movements, CSV downloads and printable detailed tables.
- **Data** includes 42 products, 84 sellable variants, five named profiles and more than two years of dated transactions relative to first launch. The worked return invoice is `EL-001000`. Seeded stock represents the current inventory position after imported demo history.
- **Language** switches between Arabic RTL and English LTR on the active route. Receipt preview also has its own language switch. Cairo font files and product images are bundled.

## Storage and scope

IndexedDB database `elbhery.pos.demo` stores a versioned workspace record. Every mutation reads the latest workspace and writes its result in a single read/write transaction. Redux receives the committed snapshot. Same-origin tabs receive a refresh notification after commit. Version 1 is the initial schema. Future incompatible schemas should migrate the record in a versioned upgrade. Unsupported versions currently stop loading rather than overwriting records. Owner Settings can replace supported demo data with a newly dated seed after confirmation. The language and selected profile use two namespaced localStorage keys.

Role switching is a presentation control. Anyone with access to this browser can switch to the owner. All records, payments, approval codes and orders are local demonstrations. The neighboring website contributed fictional catalog content and photographs only. Its orders and browser storage are independent.

## Handoff

- [Five-to-ten-minute demonstration](docs/DEMO_GUIDE.md)
- [Role boundaries and selling assignments](docs/PERMISSIONS.md)
- [Pricing, refunds, cash and reporting definitions](docs/CALCULATIONS.md)
- [Verification and hardware limits](docs/QA.md)
- [Future service boundaries](docs/FUTURE_INTEGRATION.md)
- [Photo sources](docs/ASSET_SOURCES.md)

