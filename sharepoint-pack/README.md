# SharePoint Deployment Pack

This folder contains a practical starter pack for rebuilding the onboarding app in SharePoint.

## What's included

- `deployment-guide.md`
  Step-by-step instructions for creating the site, lists, libraries, views, and Power Automate flows.
- `list-schemas.md`
  Exact SharePoint lists, columns, and choice values.
- `task-templates.csv`
  Importable process/task template library for the `Task Templates` list.
- `sample-cases.csv`
  Optional sample records for testing your `Onboarding Cases` list.
- `views-and-pages.md`
  Suggested views and homepage structure to mirror the app.
- `power-automate-blueprint.md`
  Flow-by-flow automation design.
- `formatting/*.json`
  JSON list-formatting snippets for app-like visuals in SharePoint lists.

## Recommended deployment order

1. Create the SharePoint site.
2. Create the lists from `list-schemas.md`.
3. Create the document library and folder standards.
4. Import `task-templates.csv` into `Task Templates`.
5. Apply the JSON formatting snippets.
6. Create the views from `views-and-pages.md`.
7. Build the flows from `power-automate-blueprint.md`.
8. Optionally import `sample-cases.csv` for testing.

## Important note

This pack is designed to help you rebuild the app in SharePoint quickly.
It does not automatically publish the whole SharePoint site by itself unless your tenant supports PnP provisioning and you choose to convert these assets into a PnP template later.
