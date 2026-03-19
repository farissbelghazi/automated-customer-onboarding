# Deployment Guide

## 1. Create the SharePoint site

Create a Team site named:

- `Customer Onboarding`

Suggested left or top navigation:

- `Overview`
- `Cases`
- `Tasks`
- `Checklist Responses`
- `Issue Log`
- `Documents`

## 2. Create the lists

Create these lists manually in SharePoint:

- `Onboarding Cases`
- `Onboarding Tasks`
- `Checklist Responses`
- `Issue Log`
- `Task Templates`

Use the exact schemas from [list-schemas.md](./list-schemas.md).

## 3. Create the document library

Create a document library named:

- `Onboarding Documents`

Recommended per-case folder structure:

- `01_SSC Confirmation`
- `02_Checklist`
- `03_Blueprint SOP`
- `04_Tariffs Billing`
- `05_Implementation`
- `06_Customer Pack`
- `07_GoLive`
- `08_30Day Review`

## 4. Import task templates

Create the `Task Templates` list first, then import the rows from:

- [task-templates.csv](./task-templates.csv)

If direct CSV import is not available in your tenant:

1. Open the `Task Templates` list in grid view.
2. Copy rows from the CSV.
3. Paste them into SharePoint grid view.

## 5. Apply list formatting

Apply JSON formatting to modern list views:

- [formatting/cases-status.json](./formatting/cases-status.json)
  Use on the `Status` column in `Onboarding Cases`.
- [formatting/cases-progress.json](./formatting/cases-progress.json)
  Use on the `ProgressPercent` column in `Onboarding Cases`.
- [formatting/tasks-status.json](./formatting/tasks-status.json)
  Use on the `Status` column in `Onboarding Tasks`.
- [formatting/tasks-phase.json](./formatting/tasks-phase.json)
  Use on the `Phase` column in `Onboarding Tasks`.

How to apply:

1. Open the list.
2. Open the target view.
3. Select the target column.
4. Choose `Column settings`.
5. Choose `Format this column`.
6. Switch to advanced mode.
7. Paste the JSON from the file.

## 6. Create the views

Use [views-and-pages.md](./views-and-pages.md) to create:

- filtered case views
- grouped task views
- issue monitoring views
- a homepage structure similar to the app overview

## 7. Build Power Automate flows

Use [power-automate-blueprint.md](./power-automate-blueprint.md).

Recommended order:

1. `SSC Email -> Create Case`
2. `Checklist Submitted -> Create Tasks`
3. `Task Update -> Update Gates and Case Status`
4. `Customer Approval -> READY_FOR_GO_LIVE`
5. `Go-Live Start -> GO_LIVE_MONITORING`
6. `Daily Reminder / Escalation`

## 8. Optional test data

Import [sample-cases.csv](./sample-cases.csv) into `Onboarding Cases` for testing visuals and views.

## 9. Suggested homepage layout

Use a modern SharePoint page called `Overview` with these web parts:

1. Text web part with quick process explanation.
2. Quick links to:
   - Cases
   - Tasks
   - Checklist Responses
   - Issues
3. List web part:
   - `Onboarding Cases` using `Case Overview` view
4. List web part:
   - `Onboarding Tasks` using `My Tasks` or `By Phase`
5. Quick Chart or Power BI web parts for:
   - cases by status
   - cases by phase
   - overdue tasks
   - issue severity

## 10. Deployment checklist

- site created
- lists created
- choice values checked
- lookup columns wired
- task templates imported
- JSON formatting applied
- views created
- Power Automate flows built
- homepage created
- test case added
