# Verification

## Repeatable checks

```powershell
pnpm lint
pnpm test
pnpm build
```

The Node test suite exercises the calculation and transaction modules with deterministic fixtures and fake IndexedDB. It covers:

- Shared barcode uniqueness, quantity validation, category reassignment, reservations, wholesale thresholds, fixed and percentage discounts, equality at cost and profit snapshots.
- Split payment, change, one stock deduction per stable sale ID and original weighted-average receiving.
- The EGP 300 / 400 / 600 return sequence, missing or mismatched line codes, exact quantities, expiry, revocation, stale approvals, reuse, original-price refunds after repricing and rounding residuals.
- Damaged inventory, write-off expense, restored cost, reconciled reporting, restricted financial queries, cash variance and Cairo cross-midnight shift behavior.
- Transfer review, fulfillment, cancellation, failed-write rollback and concurrent serialized inventory writes.

## Browser checks

With Microsoft Edge installed on Windows:

```powershell
$env:ELBHERY_BROWSER = 'msedge'
pnpm test:browser
```

For bundled Playwright Chromium, run `pnpm exec playwright install chromium`, leave `ELBHERY_BROWSER` unset, then run `pnpm test:browser`. The configuration starts a local Vite server or reuses the one on port 5174. Tests use isolated browser contexts.

Eight browser scenarios cover the following workflows:

1. Scan a perfume three times, block a wallet for Adam, refresh, switch language without losing the draft, discount the line and print a customer receipt.
2. Issue a partial authorization as manager, execute it as employee with both codes, and reject reuse.
3. Open the Arabic dashboard, navigate the tablet sidebar, export filtered details and print a full-year report.
4. Open the owner screens and verify direct restricted URLs for manager and employee.
5. Add Wallets to Adam, scan a wallet, reject a watch, hold the draft, remove Wallets, reload, resume the restricted draft and block completion until the line is removed.
6. Combine searchable report filters, inspect original invoice details and verify the full PDF scope.
7. Approve a website transfer and move it through preparation, readiness and fulfillment to its receipt.
8. Check the major Arabic and English pages at a 390-pixel viewport.

Headless Edge rendered the 1366×768 desktop and the 820-pixel tablet layout. A 390-pixel checkout width check found no horizontal document overflow. Print emulation generated an Arabic thermal receipt at 80 mm width and a full-year A4 financial report with all matching detail sections for the verification seed. The receipt and an interior report page were rasterized and visually inspected. Test PDFs are written into the ignored Playwright results directory.

## Unperformed checks

Physical keyboard-wedge scanners, thermal printers, USB drivers, printer margins on paper and other browser engines remain unverified. The demo uses focused text input, Code 128 SVG and the browser print dialog. Production authorization, payment-provider verification and synchronization with the public website are outside this frontend's scope.

## Interface redesign regression coverage

- Searchable combined report filters update KPI values and the PDF scope; invoice details retain the complete original transaction.
- Calendar month/year boundaries, empty chart buckets and expense-only dates reconcile to the report totals.
- Website payment approval through fulfillment produces one receipt in the detail workspace.
- Arabic and English routes fit a 390px viewport; desktop/tablet layouts and full PDF pagination were also visually reviewed.
