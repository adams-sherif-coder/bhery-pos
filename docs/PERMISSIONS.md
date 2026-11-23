# Demo permissions

| Area                                          | Owner                                      | Manager                                             | Employee                                        |
| --------------------------------------------- | ------------------------------------------ | --------------------------------------------------- | ----------------------------------------------- |
| Checkout, line cost and gross profit          | All categories                             | Assigned categories                                 | Assigned categories                             |
| Drafts and shifts                             | Own checkout and shift controls            | Own checkout and shift controls                     | Own checkout and shift controls                 |
| Invoices                                      | Today and historical browser               | Current Cairo day                                   | Own current Cairo day                           |
| Stock, prices, catalog and labels             | Manage                                     | Manage                                              | Checkout stock visibility only                  |
| Customers                                     | Directory and checkout                     | Operational directory and checkout                  | Exact phone lookup and creation during checkout |
| Website orders and transfer review            | Manage                                     | Manage                                              | Restricted                                      |
| Returns                                       | Issue, revoke, execute and review          | Same restricted invoice lookup and approval flow    | Execute by supplied codes only                  |
| Expense entry                                 | Enter, browse and correct                  | Enter                                               | Enter                                           |
| Staff                                         | Create, assign role and selling categories | Maintain employee profiles and inspect shift status | Restricted                                      |
| Reports, export, settings and financial audit | Full demo access                           | Restricted                                          | Restricted                                      |

Assignments are saved as explicit category IDs or the literal value `all`. Owners can sell every active category. A manager-created employee starts with zero selling categories until the owner assigns them. The owner must choose a category or All categories when creating or editing non-owner staff. Archive products to preserve historical invoice references.

Routes check the active role even when opened by URL. Switching people remounts the feature area and navigates to the appropriate landing page. Financial reports also check the calling role before computing results. Category, availability, approval, cost-floor and payment checks run again inside the write transaction. Static role boundaries and per-person selling assignments serve different purposes. Browser developer tools can inspect the local database and role switcher, so this model is suitable for a demonstration only.
