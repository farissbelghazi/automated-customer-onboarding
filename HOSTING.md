# Shared Hosting Guide

This app can be used by multiple laptops once it is hosted behind one stable URL.

## Recommended production shape

- Host the app once on a company VM, Docker host, Azure App Service, Render, Railway, or another always-on service.
- Use PostgreSQL, not a local JSON file.
- Put the app behind HTTPS.
- Set `APP_BASE_URL` to the public URL users and Power Automate will use.
- Set `WEBHOOK_SHARED_SECRET` so inbound flows are protected.

## Minimum environment variables

```env
PORT=3000
STORE_BACKEND=postgres
DATABASE_URL=postgres://username:password@host:5432/database
PGSSLMODE=require
WEBHOOK_SHARED_SECRET=change-me
APP_BASE_URL=https://onboarding.company.com
```

## Local shared-style test with Docker and PostgreSQL

This is the easiest way to test the multi-user architecture before cloud hosting.

```bash
docker compose -f docker-compose.postgres.yml up --build
```

Then open:

```text
http://localhost:3000
```

## Render deployment path

This repo now includes [render.yaml](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/render.yaml) so Render can create both:

- a free web service
- a free Postgres database

Important note from Render docs:
- free Render Postgres instances expire after 30 days
- free instances are suitable for testing and pilots, not long-term production

### Steps

1. Push this project to GitHub.
2. Sign in to Render.
3. Click `New` -> `Blueprint`.
4. Connect the GitHub repository.
5. Render will detect `render.yaml`.
6. Review the service and database names.
7. Set `WEBHOOK_SHARED_SECRET` when prompted.
8. Click `Apply`.
9. Wait for Render to create the web service and database.
10. Open the generated `onrender.com` URL.

### After deploy

The app will automatically use the Render public URL for:

- `GET /api/integrations/config`
- the Outlook webhook shown in the `Inbox` page
- the SharePoint create URL shown in the `Inbox` page

### Recommended next step after first deploy

Once the app is live on Render:

1. Open the `Inbox` tab.
2. Copy the webhook URL.
3. Use that URL in Power Automate.
4. Test one Outlook-triggered case creation.
5. Test one SharePoint-triggered case creation.

## How to make it available to other laptops

1. Deploy the app to a host that stays online.
2. Point a DNS name to it, for example `onboarding.company.com`.
3. Enable HTTPS on that host.
4. Set `APP_BASE_URL=https://onboarding.company.com`.
5. Give your team the URL.

At that point all laptops use the same data and the same onboarding cases.

## Power Automate integration

Use the hosted `Inbox` page to copy the live URLs, or call these directly:

- Outlook email trigger create case:
  `POST /api/integrations/outlook/ssc-email`
- SharePoint structured create case:
  `POST /api/integrations/sharepoint/customer-item`
- SharePoint update an existing case:
  `POST /api/cases/:caseId/integrations/sharepoint-sync`

All three endpoints support the `x-webhook-secret` header when `WEBHOOK_SHARED_SECRET` is set.

## Recommended first automation

### Flow 1: Outlook -> App

Trigger:
- `When a new email arrives (V3)`

Action:
- `HTTP`
- Method: `POST`
- URI: `https://onboarding.company.com/api/integrations/outlook/ssc-email`
- Header: `x-webhook-secret: <your secret>`

Body:

```json
{
  "subject": "@{triggerOutputs()?['body/subject']}",
  "body": "@{triggerOutputs()?['body/body']}",
  "from": "@{triggerOutputs()?['body/from']}",
  "receivedAt": "@{triggerOutputs()?['body/dateTimeReceived']}",
  "messageId": "@{triggerOutputs()?['body/id']}",
  "mailbox": "ssc@company.com"
}
```

### Flow 2: SharePoint -> App

Trigger:
- `When an item is created` or `When an item is created or modified`

Action:
- `HTTP`
- Method: `POST`
- URI: `https://onboarding.company.com/api/integrations/sharepoint/customer-item`
- Header: `x-webhook-secret: <your secret>`

Body:

```json
{
  "customerName": "@{triggerOutputs()?['body/Title']}",
  "customerCode": "@{triggerOutputs()?['body/CustomerCode']}",
  "targetGoLiveDate": "@{triggerOutputs()?['body/TargetGoLiveDate']}",
  "owners": {
    "onboardingOwner": "@{triggerOutputs()?['body/OnboardingOwner']}",
    "commercial": "@{triggerOutputs()?['body/CommercialOwner']}",
    "ops": "@{triggerOutputs()?['body/OpsOwner']}",
    "billing": "@{triggerOutputs()?['body/BillingOwner']}",
    "it": "@{triggerOutputs()?['body/ITOwner']}"
  },
  "sharepoint": {
    "itemId": "@{triggerOutputs()?['body/ID']}",
    "listId": "customer-onboarding-list",
    "siteUrl": "https://company.sharepoint.com/sites/onboarding",
    "itemUrl": "@{triggerOutputs()?['body/{Link}']}"
  }
}
```

## What I can prepare in code vs what you must do

I can prepare:
- deployment files
- environment variable support
- API endpoints for Outlook and SharePoint flows
- structured payload support
- documentation and test flows

You still need to provide:
- the hosting target
- DNS / public URL
- HTTPS certificate setup
- Microsoft 365 / Power Automate access
- any company credentials or secrets
