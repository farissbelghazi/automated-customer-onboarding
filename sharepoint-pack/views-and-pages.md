# Views And Pages

## Onboarding Cases views

### Case Overview

- Show columns:
  `CaseID`, `CustomerName`, `Status`, `CurrentPhase`, `RiskLevel`, `ProgressPercent`, `InferredProgress`, `TargetGoLiveDate`
- Sort by:
  `TargetGoLiveDate` ascending

### Active Cases

- Filter:
  `Status` is not `BAU`
  `Status` is not `CLOSE`

### Ready for Go-Live

- Filter:
  `Status` is `READY_FOR_GO_LIVE`

### Running Late

- Filter:
  `InferredProgress` is `Running Late`

### Closed / BAU

- Filter:
  `Status` is `BAU` or `CLOSE`

## Onboarding Tasks views

### My Tasks

- Filter:
  `Owner` is `[Me]`

### By Phase

- Group by:
  `Phase`

### Overdue

- Filter:
  `DueDate` is earlier than `[Today]`
  `Status` is not `DONE`

### Gate Tasks

- Filter:
  `GateTask` is `Yes`

### By Case

- Group by:
  `CaseID`

## Issue Log views

### Open Issues

- Filter:
  `Status` is `OPEN`

### High Severity

- Filter:
  `Severity` is `HIGH`

### Go-Live Issues

- Filter:
  `IssueType` is `MILESTONES`
  or related go-live issue types

## Suggested SharePoint pages

### Overview page

Use web parts:

- Quick links
- Onboarding Cases list web part
- Onboarding Tasks list web part
- Quick Chart / Power BI

### Cases page

- `Onboarding Cases` web part using `Case Overview`

### Tasks page

- `Onboarding Tasks` web part using `By Phase`

### Issues page

- `Issue Log` web part using `Open Issues`
