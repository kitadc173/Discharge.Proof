# DischargeProof — Product Roadmap

DischargeProof is built in milestones. Each one is small and ships something usable. The product surface came first so the monitoring experience could be reviewed early. Later milestones swap the simulated feed for real device telemetry and stored records.

## Milestone 1 — Product surface ✅

- Landing page that explains the monitor → divert → treat → retest → release/hold loop, the four parameters and their limits, the ESP32 hardware, and traceability.
- **Live console** (`/console`): four sensor tiles with limit bands, an animated flow schematic (valve V1, holding tank, pump P1, treatment unit, retest sensors S2, treated tank), treatment controls (manual start, automatic control, re-treat after a hold), a trend chart with limit lines, and an alert/event feed. A client-side simulator runs the same control rules the firmware will use, and a demo button triggers an excursion.
- **Batch records** (`/batches`): KPIs, status filters, search, a detail panel with captured-vs-retest readings, a stage timeline, deep links (`?batch=`), and CSV export.
- All data lives in `src/lib/fixtures.ts` and `src/lib/simulator.ts`.

## Milestone 2 — Data model & batch persistence ✅

- Netlify Database (Postgres + Drizzle) schema: `devices`, `readings` (time series), `batches`, `batch_stages`, `alerts`, `limits`.
- Seed the database with the current fixtures.
- Server functions to list and get batches. Batch records then read from the database, with filtering and pagination done server-side.

## Milestone 3 — Device ingestion API

- Authenticated `POST /api/telemetry` endpoint that the ESP32 calls every 2 s with sensor readings, valve state, pump state and tank levels. Each device gets its own token.
- Events from the controller (diverted, treatment started, retest pass/fail, released, held) create and update batch rows.
- Reference ESP32 firmware snippet (Arduino/HTTPClient) in `firmware/`.

## Milestone 4 — Live console on real data

- Replace the simulator with polling (or server-sent events) from the latest readings and device state.
- Show device online/offline status and the last-seen timestamp, with an alert when telemetry goes stale.
- Keep the simulator as a "demo mode" toggle.

## Milestone 5 — Operator accounts & actions

- Netlify Identity login, with operator and supervisor roles.
- Commands from operators (start treatment, re-treat, acknowledge alert) are queued for the device and written to the batch timeline with the operator's name.
- Supervisors can edit discharge limits per site, and every change is audited.

## Milestone 6 — Alerting & notifications

- Email/SMS/webhook notifications for held batches, holding tank above 85%, and device offline.
- Acknowledgement workflow and alert history.

## Milestone 7 — Reporting & compliance

- Historical charts (daily volumes, excursion frequency by parameter, first-pass release rate).
- Downloadable compliance reports (PDF/CSV) per date range.
- Support for multiple sites and multiple effluent lines.
