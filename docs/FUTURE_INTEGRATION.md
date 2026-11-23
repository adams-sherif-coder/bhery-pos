# Future service boundaries

A shared server would replace the local workspace transaction layer. The website and POS would then read the same catalog and reservation service.

1. Authenticate each staff member and authorize every operation and query on the server. Return role-scoped data. Keep approval secrets out of employee/customer payloads, hash secrets at rest, limit attempts and audit issuance, revocation and execution.
2. Give sale, fulfillment, stock receipt and return commands stable server idempotency keys. Use database transactions with conditional availability checks, immutable sale snapshots, revision checks and an append-only inventory ledger.
3. Reserve website stock at order placement. Convert or release each reservation once. Reconcile the store and website using explicit events, acknowledgments and inventory versions.
4. Verify transfers and online payments through a trusted payment provider before changing real payment status. Store attachments under appropriate access controls. Refunds and cash movements would need separate authorization and reconciliation.
5. Run Cairo-period financial aggregation, export authorization, audit logging, retention and schema migrations on the server. Add operational monitoring, backups and accounting review before production use.

The current app records demo tenders and shows fictional proof. It has no real authentication, money movement, live website connection or production offline synchronization. Browser printing uses the normal system print dialog.
