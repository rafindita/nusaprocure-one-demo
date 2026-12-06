# NusaProcure One v6.0 — Optimization & Quality Report

## Product identity and demo experience
- Company identity is now **NusaProcure Solutions** (fictional demo identity); application name is **NusaProcure One**.
- Dashboard has an introduction, shared-demo disclosure, KPI overview, module shortcuts, end-to-end workflow map, glossary, and a 5–7 minute guided demo playbook.
- Each operational module has a context panel describing purpose, expected output, usage tip, and connected modules.
- Navigation labels and status badges are clearer and more consistent in Indonesian.
- Responsive layout rules cover desktop, tablet, and mobile widths; keyboard focus, skip navigation, Escape handling, mobile sidebar scrim, and reduced-motion support are included.

## Business logic and outputs
- Margin bersih is derived as margin kotor dikurangi biaya operasional, biaya administrasi bank, dan PPh tercatat.
- Persentase margin is derived as margin bersih divided by nilai pembayaran. Both frontend preview and backend persistence use the same formula.
- Vendor create/update API responses only return public vendor columns; rekening and NPWP are not returned to the public client.
- Updates use stable record identifiers rather than relying only on array indexes, reducing the risk of editing the wrong row after a shared-data refresh. Auto-sync re-checks modal/detail-panel state, only re-renders when incoming data changed, and preserves the current scroll position.
- Auto-sync re-checks modal state after the network response to avoid re-rendering the active module while someone is editing.
- Individual PDF output uses NusaProcure branding and a simulation disclaimer. The consolidated PDF includes KPI cards and PO-level payment/margin details.
- CSV output includes PO, invoice, order, payment, operating costs, bank fees, tax fields, margin, and status; spreadsheet formula-leading values are neutralized.
- Seed data uses fictional vendors, organizations, delivery providers, and updated 2024–2026 dates.

## Backend and data safeguards
- PostgreSQL schema with indexes for status, references, dates, and activity.
- API allowlists, type validation, length limits, email validation, parameterized SQL, transactions, audit logging, and rate limiting.
- Public deletes are blocked; admin reset is disabled by default and requires an authenticated administrator plus explicit confirmation.
- Source, SQL, markdown documentation, test files, and deployment configuration are blocked from static serving.
- Admin panel uses human-readable module/action labels and reports whether reset is enabled by server configuration.

## Local validation completed
- `npm run check`: JavaScript syntax checks passed for server, app, and experience layer.
- `npm test`: 19 unit/static integrity tests passed.
- HTML: no duplicate IDs found in index or admin page.
- Inline administrator JavaScript syntax check passed.
- CSS parser: zero parse errors in style.css and experience.css.
- Seed file contains eight INSERT statements for the eight business tables.

## Not yet verified in a connected environment
- PostgreSQL/Supabase schema execution and real connection.
- Full browser interaction testing across Chrome, Safari, Firefox, Android, and iOS.
- Multi-user concurrency and race-condition testing with real concurrent sessions.
- PDF visual rendering on multiple browsers and CSV opening in spreadsheet applications.
- Render deployment, production headers, and hosting cold-start behavior.
- Automated database backup and restore.

## Scope and limitations
- Invoice & Tagihan is currently a view derived from Purchase Order data, not an independent invoice table/workflow.
- Public demo uses one shared database; visitor changes can be visible to other visitors.
- This is a prototype, not a production financial, tax, procurement-compliance, or personal-data system.
