# List Schemas

## Onboarding Cases

Columns:

- `CaseID` - Single line of text
- `CustomerName` - Single line of text
- `CustomerCode` - Single line of text
- `Status` - Choice
- `CurrentPhase` - Choice
- `RiskLevel` - Choice
- `ProgressPercent` - Number
- `InferredProgress` - Choice
- `OnboardingOwner` - Person
- `CommercialOwner` - Person
- `IMPATOwner` - Person
- `OpsOwner` - Person
- `BillingOwner` - Person
- `ITOwner` - Person
- `SSCConfirmationDate` - Date and Time
- `TargetGoLiveDate` - Date and Time
- `Gate1ChecklistReceived` - Yes/No
- `Gate2DataVerified` - Yes/No
- `Gate3InternalComplete` - Yes/No
- `Gate4CustomerApproved` - Yes/No

`Status` choices:

- `CASE_TRIGGERED`
- `WAITING_CUSTOMER_CHECKLIST`
- `CUSTOMER_DATA_VERIFICATION`
- `INTERNAL_IMPLEMENTATION`
- `SENT_PACK_TO_CUSTOMER`
- `READY_FOR_GO_LIVE`
- `GO_LIVE_MONITORING`
- `BAU`
- `CLOSE`

`CurrentPhase` choices:

- `CHECKLIST`
- `VERIFICATION`
- `BLUEPRINT`
- `TARIFFS_BILLING`
- `IMPLEMENTATION`
- `CUSTOMER_PACK`
- `GO_LIVE`
- `STABILIZATION`
- `CLOSURE`

`RiskLevel` choices:

- `GREEN`
- `AMBER`
- `RED`

`InferredProgress` choices:

- `Ahead of Plan`
- `On Track`
- `Monitoring`
- `Running Late`

## Onboarding Tasks

Columns:

- `TaskID` - Single line of text
- `CaseID` - Lookup to `Onboarding Cases: CaseID`
- `StepNumber` - Number
- `TaskTitle` - Single line of text
- `Phase` - Choice
- `Owner` - Person
- `DueDate` - Date and Time
- `Status` - Choice
- `GateTask` - Yes/No
- `Comments` - Multiple lines of text
- `EvidenceLink` - Hyperlink
- `CompletedDate` - Date and Time

`Phase` choices:

- `CHECKLIST`
- `VERIFICATION`
- `BLUEPRINT`
- `TARIFFS_BILLING`
- `IMPLEMENTATION`
- `CUSTOMER_PACK`
- `GO_LIVE`
- `STABILIZATION`
- `CLOSURE`

`Status` choices:

- `NOT_STARTED`
- `IN_PROGRESS`
- `BLOCKED`
- `DONE`

## Checklist Responses

Columns:

- `CaseID` - Lookup to `Onboarding Cases: CaseID`
- `SubmittedBy` - Single line of text
- `SubmittedDate` - Date and Time
- `LanesSummary` - Multiple lines of text
- `CommodityHandling` - Multiple lines of text
- `PickupDeliverySchedule` - Multiple lines of text
- `OpsContacts` - Multiple lines of text
- `BillingContacts` - Multiple lines of text
- `PortalUsers` - Multiple lines of text
- `EDIAPINeed` - Yes/No
- `EBillingRequired` - Yes/No

## Issue Log

Columns:

- `CaseID` - Lookup to `Onboarding Cases: CaseID`
- `IssueType` - Choice
- `Severity` - Choice
- `ShipmentReference` - Single line of text
- `RootCause` - Multiple lines of text
- `Action` - Multiple lines of text
- `Owner` - Person
- `DueDate` - Date and Time
- `Status` - Choice

`IssueType` choices:

- `MILESTONES`
- `DOCS`
- `BILLING`
- `OPS`
- `OTHER`

`Severity` choices:

- `LOW`
- `MEDIUM`
- `HIGH`

`Status` choices:

- `OPEN`
- `MONITORING`
- `CLOSED`

## Task Templates

Columns:

- `StepNumber` - Number
- `TaskTitle` - Single line of text
- `Phase` - Choice
- `DefaultOwnerRole` - Choice
- `DueDaysAfterTrigger` - Number
- `GateTask` - Yes/No
- `Condition` - Single line of text

`DefaultOwnerRole` choices:

- `COMMERCIAL`
- `IMPAT`
- `OPS`
- `BILLING`
- `IT`
- `ONBOARDING_OWNER`
- `AUTOMATION`
