# Transaction and report calculations

## Unit economics

Persist monetary values as integer piastres. EGP 1 equals 100 piastres. Quantities must be positive integers at checkout. A barcode identifies a variant and identical units share it. Available quantity equals on-hand minus website reservations. Held invoices create no reservation.

The variant's wholesale price applies when the quantity of that identical variant reaches its minimum. The intention selector describes the cashier's intent and the quantity rule determines the actual price. The seed's first perfume is EGP 300 retail or EGP 240 for six or more, with an initial unit cost of EGP 100. A fixed discount is per unit. Percentage input uses hundredths of a percent, and the resulting per-unit discount rounds to the nearest piastre. Final unit price must meet or exceed current unit cost. Unit gross profit is final unit price minus cost. Multiply by quantity for line gross profit.

Receiving updates unit cost to the nearest piastre of (old quantity × old cost + received quantity × received cost) / new quantity. A sale snapshots the applicable name, options, barcode, category, costs, tier, discounts, price and line reference. Receiving, archiving and repricing leave existing snapshots intact.

## Returns

A full approval binds all remaining quantities and uses one random invoice code. A selected batch binds exact quantities and requires both its invoice code and every selected line's code. An intervening successful return on that invoice invalidates previously issued approvals. Revoked, used and expired approvals fail before inventory updates. Cancellation closes the form without consuming a batch.

For a line with original paid total T and quantity Q, refund the difference between the rounded cumulative values after and before this return: round(T × cumulative units after / Q) minus round(T × cumulative units before / Q). This assigns rounding residuals once. Original cost reversed is approved units times the original unit cost. A saleable return brings stock back at that cost using weighted-average receiving. A damaged return increases the damaged balance and posts a write-off expense at the reversed cost. Kept units keep their original price.

## Reporting scope

- Net merchandise revenue = completed merchandise sales after discounts posted in the interval minus merchandise refunds posted in the interval.
- Net COGS = cost of completed sale lines posted in the interval minus original cost reversed by refunds posted in the interval.
- Gross profit = net merchandise revenue minus net COGS. Net operating profit = gross profit minus recorded operating expenses. Purchasing inventory is excluded from expenses. Delivery income, delivery cost, taxes, opening floats and customer payment timing are outside this merchandise model.
- Average order value uses qualifying completed revenue before returns divided by qualifying completed order count. Item filters use the matching portion of each order. Unit return rate is units returned in range divided by units originally sold in range. Gross margin is gross profit divided by net merchandise revenue. Empty denominators display zero. A comparison without prior revenue displays the missing-baseline label.
- Ranges include start and end calendar dates in Africa/Cairo. Today selects the current Cairo date; Week selects the trailing seven days; Month and Year select the full current calendar month or year. Custom dates are inclusive. The overview always shows today. Daily and monthly chart buckets include zero-activity dates. Comparisons use the immediately preceding interval of equal length. Seed dates are relative to first initialization or reset.
- Cashier filters use the staff member who posted the event. Channel and category use the original sale record. Product filters select a variant. Tender filters select transactions involving that tender. All participating tenders are shown for those transactions. For a partially matching invoice, split tenders receive proportional amounts with cumulative rounding so the detail reconciles.
- General expenses have no product/category/channel/customer assignment and are excluded from scopes requiring one. The tender filter uses the recorded expense method for general expenses. Damage write-offs follow the matching return line and its tender scope, keeping the cost reversal and write-off together. Customer tables include matching events, with walk-ins grouped separately. Customer zero-activity inclusion is explicit.
- CSV exports every matching record in the active detail tab. PDF includes the profit statement, comparison, chart, category/channel breakdown and all nine detail sections, independent of screen pagination. Global free-text search and searchable category, variant, customer, channel, cashier and payment filters affect KPIs, charts and detail records together. Search matching an invoice selects its lines, then category/variant filters narrow those lines. Expense search matches reference, category, description and staff. Website operational orders are separate from completed revenue.
- A fulfilled website order becomes revenue once. Payment review, reservation, cancellation and readiness each have separate effects.

## Shifts

Expected drawer cash = opening float + cash sales − cash refunds − drawer-paid expenses + signed drawer movements. Noncash tenders and inventory receipts have no effect on this formula. Counted cash minus expected cash is the variance. A drawer-paid expense is deducted exactly once. The shift table selects overlapping shifts and sums matching events. Opening a shift shows its full interval even across Cairo midnight.
