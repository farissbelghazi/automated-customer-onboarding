# Automated Customer Onboarding

This project turns your presentation and process notes into a working onboarding workflow service.

It is built with free tooling only:

- `Node.js`
- `pg` for hosted PostgreSQL deployments
- JSON file storage for local demos
- SQLite for local pilots
- PostgreSQL support for free hosted deployments

## What it automates

The service models the full onboarding journey you described:

1. SSC confirmation creates a new onboarding case
2. The system generates the initial checklist-sending task
3. Customer checklist submission is stored and analyzed
4. Internal tasks are generated automatically from task templates
5. Gates advance automatically when required tasks are done
6. Customer approval unlocks go-live monitoring tasks
7. Issues are logged with risk scoring
8. The case can transition to BAU or closed

## Why this is scalable

This MVP uses a file store because it runs anywhere, but the important part is the structure:

- `src/services/workflowEngine.js`
  This contains the business rules and gate logic.
- `src/data/taskTemplates.js`
  This is your task template library, which is what makes the flow reusable.
- `src/repositories/fileStore.js`
  This is the storage adapter. Replace this with PostgreSQL later without rewriting the workflow rules.
- `src/server.js`
  This exposes the workflow through HTTP endpoints, so a web UI, Power Automate, or another system can call it.

For production scale, the next upgrade path is:

1. Move from free-tier PostgreSQL to a managed company database.
2. Move event/reminder jobs to a queue worker.
3. Add authentication and role-based permissions.
4. Add a front end for Ops, Billing, Commercial, and IT.
5. Add document generation and email integrations.

## Optional free AI model

You said any free model is fine. The best place to use one is not for core workflow control, but for assistance:

- extract checklist fields from uploaded documents
- draft the customer SOP / solution blueprint
- classify onboarding risk from incomplete data

Recommended free/local option:

- `Ollama` with `llama3.1` or `qwen2.5`

Keep the workflow deterministic and let AI help with interpretation, drafting, and suggestions. That makes the system safer and easier to audit.

## Project structure

```text
src/
  data/taskTemplates.js
  domain/constants.js
  lib/
  repositories/fileStore.js
  services/checklistAnalyzer.js
  services/workflowEngine.js
  server.js
  demo.js
test/
  workflowEngine.test.js
```

## Run it

Start the API server:

```bash
npm start
```

For the shared multi-laptop deployment path, see [HOSTING.md](./HOSTING.md).

## Free Self-Hosted Work Setup

You asked whether this can stay free and still be usable for work. The answer is yes for a self-hosted internal setup.

This project now supports two storage backends:

- `file`
  Good for demos and early prototyping
- `sqlite`
  Better for a small internal pilot or lightweight work use
- `postgres`
  Best option for free hosted deployment with Power Automate integration

### Recommended free setup

- `Node.js` application
- built-in `SQLite` database
- `Docker` container
- company VM, local server, or your own machine

### Environment configuration

Copy `.env.example` values into your environment:

```env
PORT=3000
STORE_BACKEND=sqlite
SQLITE_PATH=./data/onboarding.db
DATABASE_URL=postgres://username:password@host:5432/database
PGSSLMODE=require
WEBHOOK_SHARED_SECRET=change-me
```

### Run with SQLite locally

PowerShell:

```powershell
$env:STORE_BACKEND="sqlite"
$env:SQLITE_PATH="./data/onboarding.db"
npm start
```

### Run with PostgreSQL

Set these environment variables:

```powershell
$env:STORE_BACKEND="postgres"
$env:DATABASE_URL="postgres://username:password@host:5432/database"
$env:PGSSLMODE="require"
npm start
```

This is the recommended mode for a free hosted deployment on platforms like Koyeb.

### Migrate current JSON data into SQLite

```bash
npm run migrate:sqlite
```

### Run with Docker

```bash
docker compose up --build
```

This gives you a free self-hosted deployment with persistent storage in `data/onboarding.db`.

## Outlook / Power Automate Email Trigger

The app now supports an inbound webhook endpoint for SSC confirmation emails:

`POST /api/integrations/outlook/ssc-email`

The running app also exposes live inbox integration metadata at:

`GET /api/integrations/config`

Structured SharePoint creation is also supported at:

`POST /api/integrations/sharepoint/customer-item`

And an existing case can be enriched later from flows at:

`POST /api/cases/:caseId/integrations/sharepoint-sync`

Recommended protection:

- set `WEBHOOK_SHARED_SECRET`
- send the same value in the `x-webhook-secret` request header from Power Automate

Power Automate can send either structured fields or raw email content.

Example webhook payload:

```json
{
  "subject": "Customer created",
  "body": "Customer Name: Atlas Retail\nCustomer Code: ATL-001\nTarget Go-Live Date: 2026-04-15",
  "from": "ssc@company.com",
  "receivedAt": "2026-03-14T09:00:00.000Z",
  "owners": {
    "onboardingOwner": "Fatima",
    "commercial": "Salma",
    "impat": "Nadia",
    "ops": "Karim",
    "billing": "Rania",
    "it": "Imad"
  }
}
```

The webhook will:

1. extract the customer details from the email payload
2. create the onboarding case
3. seed the first checklist task
4. log an integration event for traceability

### What makes this more work-usable now

- data can live in SQLite instead of a flat JSON file
- data can also live in PostgreSQL for hosted use
- the app can be containerized and restarted cleanly
- the data file or database can be backed up like a normal application database
- the storage backend is now configurable

### What is still missing for full enterprise production

- authentication / SSO
- role-based permissions
- encrypted secret management
- centralized backups
- formal audit/security controls
- high-availability database setup

Then open:

```text
http://localhost:3000
```

You will now see a browser dashboard that can also be installed as an app from supported browsers.

The `Inbox` workspace shows:

- the live webhook URL for Outlook / Power Automate
- whether `WEBHOOK_SHARED_SECRET` is configured
- a ready-to-copy payload example
- the recommended setup flow for inbox-triggered onboarding

From the dashboard you can:

- create onboarding cases
- submit customer checklists
- select a case and review its gates
- update task statuses
- approve the customer pack
- start go-live monitoring
- log issues

Run the automated tests:

```bash
npm test
```

Run the full demo flow:

```bash
npm run demo
```

## API endpoints

### Health

`GET /api/health`

### Create onboarding case from SSC confirmation

`POST /api/cases/ssc-confirmation`

Example body:

```json
{
  "customerName": "Atlas Retail",
  "customerCode": "ATL-001",
  "owners": {
    "onboardingOwner": "Fatima",
    "commercial": "Salma",
    "impat": "Nadia",
    "otc": "Youssef",
    "ops": "Karim",
    "billing": "Rania",
    "it": "Imad",
    "finance": "Leila"
  },
  "modules": ["CORE", "EDI"],
  "targetGoLiveDate": "2026-04-15T00:00:00.000Z"
}
```

### Submit customer checklist

`POST /api/cases/:caseId/checklist`

```json
{
  "submittedBy": "customer@atlas.com",
  "lanesSummary": "CN to MA ocean freight with weekly deliveries",
  "commodityHandling": "Retail apparel",
  "pickupDeliverySchedule": "Pickup Tuesdays, delivery Mondays",
  "opsContacts": "ops@atlas.com",
  "billingContacts": "billing@atlas.com",
  "portalUsers": ["atlas.ops", "atlas.finance"],
  "ediApiNeed": true,
  "ebillingRequired": true
}
```

### Update a task

`PATCH /api/tasks/:taskId`

```json
{
  "status": "DONE",
  "comments": "Completed and validated"
}
```

### Approve the customer pack

`POST /api/cases/:caseId/customer-approval`

### Start go-live monitoring

`POST /api/cases/:caseId/go-live`

### Create an issue

`POST /api/cases/:caseId/issues`

```json
{
  "type": "MILESTONES",
  "severity": "HIGH",
  "action": "Review event mapping for first shipment"
}
```

### Get a full case

`GET /api/cases/:caseId`

## How it works in simple language

The system keeps one onboarding case per customer.

That case has:

- owners
- gates
- status
- checklist submissions
- tasks
- issues
- event history

The important part is the gate engine:

- when the checklist arrives, Gate 1 is marked complete
- when verification tasks are all done, Gate 2 is complete
- when blueprint, billing, and implementation tasks are done, Gate 3 is complete
- when the customer confirms the onboarding pack, Gate 4 is complete
- after that, go-live monitoring and stabilization tasks are created

## Case status labels

The workflow uses these case statuses:

- `CASE_TRIGGERED`
- `WAITING_CUSTOMER_CHECKLIST`
- `CUSTOMER_DATA_VERIFICATION`
- `INTERNAL_IMPLEMENTATION`
- `SENT_PACK_TO_CUSTOMER`
- `READY_FOR_GO_LIVE`
- `GO_LIVE_MONITORING`
- `BAU`
- `CLOSE`

## Business Process Mapping

The business flow is now mapped as `26` ordered process steps, with the new internal alignment step inserted after SOP creation:

| Step | Step Name | Phase | Typical Owner |
|---|---|---|---|
| 1 | SSC creates customer + credit + DataHub record | PRE_PHASE | SSC |
| 2 | Trigger onboarding case creation | PRE_PHASE | Automation |
| 3 | Assign onboarding owner + core team | PRE_PHASE | Automation / Management |
| 4 | Send empty customer implementation checklist | CHECKLIST | Commercial / IMPAT |
| 5 | Customer completes and returns checklist | CHECKLIST | Customer |
| 6 | Validate customer-provided data | VERIFICATION | IMPAT / Commercial |
| 7 | Clarifications loop if needed | VERIFICATION | Commercial |
| 8 | Create customer solution blueprint / SOP | BLUEPRINT | IMPAT |
| 9 | Run internal alignment call / SOP readout | BLUEPRINT | Ops / IMPAT |
| 10 | Define operational contacts | BLUEPRINT | Operations |
| 11 | Define escalation ladder | BLUEPRINT | Operations |
| 12 | Tariff setup verification | TARIFFS_BILLING | Billing / BPO |
| 13 | Billing profile verification | TARIFFS_BILLING | Billing / BPO |
| 14 | Invoice rules setup | TARIFFS_BILLING | Billing / Operations |
| 15 | Invoice simulation / first invoice test | TARIFFS_BILLING | Billing / BPO |
| 16 | Customer master data check vs SSC record | IMPLEMENTATION | Billing / BPO |
| 17 | Milestone / event mapping configuration | IMPLEMENTATION | Billing / IT / BPO |
| 18 | Portal / tool access creation | IMPLEMENTATION | IT / BPO |
| 19 | E-billing setup | IMPLEMENTATION | Billing / BPO |
| 20 | EDI / API evaluation | IMPLEMENTATION | IT / BPO |
| 21 | Send completed onboarding pack to customer | CUSTOMER_PACK | Automation / Commercial |
| 22 | Activate first shipment monitoring | GO_LIVE | Operations |
| 23 | Activate issue log | GO_LIVE | Onboarding Owner |
| 24 | 30-day customer review + action plan | STABILIZATION | Commercial / Ops / Billing |
| 25 | Transition to BAU + close onboarding case | CLOSURE | Onboarding Owner |
| 26 | Customer survey | CLOSURE | Commercial |

In the tool:

- the numbered process is documented in [src/data/processSteps.js](./src/data/processSteps.js)
- the executable workflow tasks are generated from [src/data/taskTemplates.js](./src/data/taskTemplates.js)
- the new step 9 is implemented as the task `Run internal alignment call / SOP readout`

## Free Hosted Architecture

For a free hosted setup that Power Automate can call directly:

1. Create a free PostgreSQL database on Koyeb.
2. Deploy this app as a Koyeb web service.
3. Set:
   - `STORE_BACKEND=postgres`
   - `DATABASE_URL=...`
   - `PGSSLMODE=require`
   - `WEBHOOK_SHARED_SECRET=...`
4. Put the public Koyeb URL into your Power Automate HTTP action.

This gives you a stable public webhook endpoint without relying on your laptop.
