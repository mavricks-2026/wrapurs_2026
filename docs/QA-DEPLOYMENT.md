# WrapUrs quality assurance and deployment

## Run on a disposable local database

Use Node 22 LTS, a fresh PostgreSQL instance, and a separate `.env` containing local database URLs, a unique auth secret and site URL. Never copy production credentials or customer data into QA.

1. `npm ci`
2. `npx prisma validate` and `npx prisma db push` (disposable DB only)
3. `node prisma/seed.js` (category fixtures)
4. `npm run typecheck && npm run lint && npm test`
5. `npm audit --audit-level=low` (every reported advisory blocks QA)
6. `npm run build && npm run start`
7. In another terminal with the same local environment: set `QA_DISPOSABLE_DB=true` and run `npm run test:integration` (creates disposable product/order/coupon/account fixtures).
8. `npx playwright install --with-deps` and `npm run test:e2e` (desktop Chromium, Firefox, WebKit, Android and iPhone emulation; uses the fixtures above. CI additionally installs Chrome and Edge with QA_BRANDED_BROWSERS=true).
9. `npm run test:load` (bounded read-only localhost baseline, concurrent, stress and recovery stages; 440 total requests).

The GitHub QA workflow uses a disposable PostgreSQL service, runs the checks above, and records Playwright evidence. Prisma 7 uses the PostgreSQL driver adapter in the application and operator scripts; the CLI uses `DIRECT_URL` (falling back to `DATABASE_URL`). Use Node 22 or newer supported LTS and preserve both connection variables when migrating.

Regression coverage includes cross-session order history, rejection of other customers' order links, unpaid online-payment confirmation guards, atomic inventory rollback, duplicate-line stock limits and invalid/exhausted coupons. The browser order cache is removed; the database is the authoritative order history. Older browser-only demo orders are not migrated into the database. Deployment to Oracle waits for QA; no deployment executes from a QA branch.

## Release prerequisites (authorized server operator)

- Restrict access to the existing admin interface until credentials have been rotated. Rotate any previously exposed credentials, including the signing secret; sessions will be invalidated.
- Back up PostgreSQL and uploaded files and verify restore. Retain the currently running release for rollback. Do not run schema updates on production without reviewing migration effects.
- Set a unique `AUTH_SECRET` (at least 32 characters), production `AUTH_URL`, and public site URL in the server's private configuration. Enable HTTPS. Remove the previous email allowlist and do not rely on a built-in admin account.
- Provision an admin on the intended database using `npm run admin:provision`. Set `ADMIN_EMAIL` and a fresh unique `ADMIN_PASSWORD` of at least 16 characters temporarily in the process environment; unset both after provisioning. This command creates or resets that database account's password and grants ADMIN. Do not paste credentials into issues, PRs, or chat.
- Review existing production ADMIN records and revoke unknown accounts. Verify login with the new account and ensure test/demo accounts are not privileged.
- Deploy the updated Nginx config and validate with `nginx -t` before reload. Uploaded files must go through protected media responses; do not serve the upload directory directly. Add rate limits, storage quotas, file scanning and access control for customer uploads before public launch.
- Use Razorpay test keys in staging for payment creation, cancellation, signature verification and checkout. Configure a separate private RAZORPAY_WEBHOOK_SECRET on the server and in the Razorpay webhook for payment.captured at /api/payment/webhook. Verify capture, retries, late capture after cancellation and refund reconciliation in the real test gateway. Enable live keys only after approval. Do not run test orders with live payment methods. Refund records are manual; recording a refund does not transfer money.
- Review runtime and development dependency advisories; do not blindly upgrade across major versions. Enable database backups, health monitoring and HTTPS.
- Merge only after approval of the local and GitHub CI results. Verify that the Oracle workflow's SSH secrets are present without printing them. The deployment preflight checks the tested Git commit, signing secret and database-backed admin account. The workflow then restarts and checks home, shop and an unauthorized admin API request.
- After rollout verify external HTTPS, home/shop/product pages, registration/sign-in, cart/checkout, admin access, images/uploads, test-mode payment and logs. If a check fails, roll back to a verified release without damaging database changes.

## User acceptance sign-off (human review)

- Customer: browse/search/filter, product personalization and upload, wishlist, cart quantity and coupon, registration/login and checkout, paid/cancelled order outcomes.
- Staff/admin: create/edit/archive a product, manage categories/stock/coupons, verify order status and media.
- Owner: validate mobile layout on physical iOS/Android, brand copy and accessibility; approve the final design and business rules.
- Support: confirm order history, account data persistence, notifications and refunds.

Live payment, Google/email integrations, real production load tests and client sign-off require configured staging services or the owner's direct review. The business still needs a policy and automated reconciliation for abandoned unpaid orders (stock and coupon reservations), . The account profile remains browser-local; saved addresses now use the authenticated database API. A local green QA run is not production sign-off.

## Expanded e-commerce test coverage

| Area | Automated evidence / remaining release validation |
| --- | --- |
| Functional | Catalog, registration/login, wishlist, checkout, admin and order API flows. |
| UI/UX | Customer journey, error messages, keyboard interactions; human design review remains. |
| Responsive | Desktop and mobile viewport browser runs; physical device review remains. |
| Cross-browser | CI desktop Chromium, Chrome, Edge, Firefox, WebKit and two mobile emulations. |
| Authentication | Role and session checks, unauthorized routes, account isolation. |
| Product | Product data and search, required personalization, selected option stock and price. |
| Cart | Quantity/count consistency, totals, duplicate-line inventory limits, invalid coupons. |
| Checkout | Validated addresses and state, expected total, availability, duplicate idempotency key. |
| Payments | Signature and exact captured amount/currency checks, webhook and duplicate handling; real test gateway required. |
| Order management | Ownership, permitted transitions, cancellation and reservation recovery. |
| Inventory | Concurrent final-unit purchases, transactional reservations and cancellation. |
| API | Valid/invalid requests, authentication, malformed input, status codes. |
| Database | Disposable PostgreSQL, schema validation, transactions, cross-session persistence. |
| Security | Dependency audit, access-control and upload privacy regression checks; independent penetration testing and operational controls remain. |
| Performance | Optimized production build and measured local responses; production Core Web Vitals remain. |
| Load and stress | Bounded read-only local requests and recovery; not a production capacity test. |
| SEO | Robots, sitemap, canonical metadata and private-route indexing controls. |
| Accessibility | Automated axe and keyboard checks, contrast-target tests, self-hosted Material Symbols and labelled star ratings; manual WCAG review and remediation of any reported findings remain. |
| Regression | Repeatable unit, integration, browser and workflow checks. |
| UAT | Scripted customer/admin scenarios plus required human acceptance checklist above. |

### Accessibility and branding

- The storefront darkens light merchant-selected brand colors for readable text and white button labels on the default light surfaces. Review custom palettes on actual devices. Icon ligatures use a self-hosted, cached font instead of depending on Google Fonts at runtime; measure first-visit transfer size and real Core Web Vitals in staging.

### Schema and data migration considerations

- Review the nullable checkout idempotency key and new unique constraint, stock/coupon reservation tracking fields and CustomerUpload registry on a staging copy of the database before applying the schema. Historical reservations cannot be reconstructed safely from defaults; reconcile existing unpaid orders manually before cancellation or refunds.
- Old browser-only addresses are not imported because the server cannot verify their ownership or address quality. Customers must re-enter them; newly saved addresses are database-backed.
- Previously uploaded customer files without registry ownership are admin-only unless already associated with a published review. Review legacy attachment access with the owner and migrate ownership only using verified records. Old guest carts may need to upload their media again.
- Order idempotency protects retries with the same key; restarting checkout after a full page reload can create a different key. Automatic abandoned-payment expiry and reservation reconciliation still need an approved business policy.
- File type signatures and scoped access do not substitute for antivirus scanning, quotas or request rate limits. Verify these operational controls and resource limits before public launch.
