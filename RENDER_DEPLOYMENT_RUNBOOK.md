# Render Deployment Runbook For Automated Customer Onboarding

## Purpose

This document records the steps required to deploy the `Automated Customer Onboarding` project to Render so it can be accessed through one stable URL and later connected to Outlook, Power Automate, and SharePoint.

## Outcome

After completing these steps, the project should:

- run on Render as a hosted web application [this means it is no longer limited to one laptop]
- use a hosted PostgreSQL database [this means multiple users share the same data]
- expose a stable public URL [this is the link other laptops and flows will use]
- expose webhook endpoints for Outlook and SharePoint automation [this allows Microsoft flows to create and enrich onboarding cases]

## Prerequisites

Before starting, make sure you have:

- a GitHub account [needed to store the project online for Render]
- a Render account [needed to host the app and database]
- Git installed locally [needed to push the code to GitHub]
- the project available locally on your machine [this is the codebase being deployed]
- internet access [needed to connect GitHub and Render]

## Files Already Prepared In This Project

The project was already prepared for Render deployment with these files:

- [render.yaml](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/render.yaml) [tells Render what services to create]
- [.node-version](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/.node-version) [tells Render which Node version to use]
- [HOSTING.md](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/HOSTING.md) [general hosting and rollout guide]
- [README.md](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/README.md) [main project instructions]

## Step 1: Prepare Git Locally

Open PowerShell in the project folder:

[Automated Customer Onboarding](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding)

Run:

```powershell
git status
```

If the folder is not yet a git repository, run:

```powershell
git init
```

Then stage and commit the project:

```powershell
git add .
git commit -m "Prepare onboarding app for Render deployment"
```

[This saves the current deployment-ready version of the project into git.]

## Step 2: Create A GitHub Repository

1. Sign in to GitHub.
2. Click `New repository`.
3. Choose a repository name, for example:
   `automated-customer-onboarding`
4. Keep it public or private depending on your preference.
5. Click `Create repository`.

[This creates the remote online repository that Render will read from.]

## Step 3: Connect The Local Project To GitHub

After creating the GitHub repository, GitHub will show a repository URL.

Run these commands locally and replace `YOUR-USERNAME` with your GitHub username:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/automated-customer-onboarding.git
git branch -M main
git push -u origin main
```

[This uploads your local code to GitHub.]

## Step 4: Sign In To Render

1. Open [Render Dashboard](https://dashboard.render.com/).
2. Sign in.
3. If Render asks, connect your GitHub account.

[This allows Render to access your repository and deploy it.]

## Step 5: Create The Render Blueprint Deployment

1. In Render, click `New`.
2. Click `Blueprint`.
3. Select the GitHub repository for this project.
4. Render will detect [render.yaml](/C:/Users/faris/Downloads/04012026/Projects/Automated%20Customer%20Onboarding/render.yaml).
5. Review the planned resources.

Expected resources:

- web service: `automated-customer-onboarding` [this hosts the Node.js application]
- database: `automated-customer-onboarding-db` [this stores the shared onboarding data]

[The blueprint file lets Render create the app and database together automatically.]

## Step 6: Set The Required Secret

When Render prompts for environment values, set:

- `WEBHOOK_SHARED_SECRET`

Example:

```text
onboarding-secret-2026
```

[This protects the webhook endpoints so random external requests cannot create or update onboarding cases.]

## Step 7: Apply The Blueprint

1. Click `Apply`.
2. Wait for Render to:
   - create the PostgreSQL database [shared data storage]
   - create the web service [the live app]
   - install dependencies [required packages]
   - build and start the application [make the app available online]

[This is the actual hosting step.]

## Step 8: Get The Stable URL

Once deployment is finished, Render provides a public URL similar to:

```text
https://automated-customer-onboarding.onrender.com
```

[This becomes the stable URL you can open from other laptops.]

Open the URL in your browser to verify the app loads.

## Step 9: Verify The Application Health

Open this path in the browser:

```text
https://YOUR-APP.onrender.com/api/health
```

Expected result:

```json
{
  "ok": true
}
```

[This confirms the hosted app is running correctly.]

## Step 10: Verify The Inbox Integration Screen

1. Open the hosted app.
2. Go to the `Inbox` tab.
3. Confirm the app shows:
   - the Outlook webhook URL [used by email-triggered flows]
   - the SharePoint create URL [used by SharePoint-triggered flows]
   - the shared-secret status [shows whether the endpoint is protected]

[This confirms the app is aware of its hosted environment and is showing the correct live integration URLs.]

## Step 11: Test Outlook Webhook On Render

Use PowerShell and replace `YOUR-APP` with the real Render hostname:

```powershell
Invoke-RestMethod -Method Post -Uri "https://YOUR-APP.onrender.com/api/integrations/outlook/ssc-email" -Headers @{ "x-webhook-secret" = "onboarding-secret-2026" } -ContentType "application/json" -Body '{
  "subject": "Customer created",
  "body": "Customer Name: Atlas Retail\nCustomer Code: ATL-001\nTarget Go-Live Date: 2026-04-15",
  "from": "ssc@company.com",
  "receivedAt": "2026-03-14T09:00:00.000Z",
  "messageId": "AAMk-test",
  "mailbox": "ssc@company.com"
}'
```

[This simulates an Outlook or Power Automate email trigger.]

Then refresh the app and confirm the case appears.

## Step 12: Test SharePoint Webhook On Render

Use PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri "https://YOUR-APP.onrender.com/api/integrations/sharepoint/customer-item" -Headers @{ "x-webhook-secret" = "onboarding-secret-2026" } -ContentType "application/json" -Body '{
  "customerName": "Atlas Retail",
  "customerCode": "ATL-001",
  "targetGoLiveDate": "2026-04-15T00:00:00.000Z",
  "owners": {
    "onboardingOwner": "Fatima",
    "commercial": "Salma",
    "ops": "Karim",
    "billing": "Rania"
  },
  "sharepoint": {
    "itemId": "184",
    "listId": "customer-onboarding-list",
    "siteUrl": "https://company.sharepoint.com/sites/onboarding",
    "itemUrl": "https://company.sharepoint.com/sites/onboarding/Lists/Customers/DispForm.aspx?ID=184"
  }
}'
```

[This simulates a SharePoint or Power Automate structured create action.]

## Step 13: Record The Final Deployment Details

After the deployment works, record these values here for future reuse:

- GitHub repository URL: `____________________________`
- Render web service name: `____________________________`
- Render database name: `____________________________`
- Public app URL: `____________________________`
- Webhook shared secret location: `____________________________`
- Deployment date: `____________________________`
- Deployed by: `____________________________`

[This makes future maintenance and redeployment easier.]

## Recommended Next Step After Deployment

After the Render deployment is working:

1. create a Power Automate flow for new onboarding emails [automates case creation from Outlook]
2. create a SharePoint flow for new or updated onboarding list items [automates structured field population]
3. test access from another laptop [confirms the app is truly shared]

## Important Limitation

Render free services are good for testing and pilot use, but not ideal for permanent production.

[This deployment is best used as a first shared prototype before moving to a company-hosted environment or a paid production host.]
