# Power Automate Blueprint

## Flow 1: SSC Email -> Create Case

Trigger:

- Outlook `When a new email arrives`

Conditions:

- sender is SSC mailbox
  or subject contains customer creation keywords

Actions:

1. Extract `CustomerName`, `CustomerCode`, and optional `TargetGoLiveDate`.
2. Create item in `Onboarding Cases`.
3. Set:
   - `Status = WAITING_CUSTOMER_CHECKLIST`
   - `CurrentPhase = CHECKLIST`
   - `Gate1ChecklistReceived = No`
   - `Gate2DataVerified = No`
   - `Gate3InternalComplete = No`
   - `Gate4CustomerApproved = No`
4. Generate `CaseID` using the SharePoint item ID or a formatted sequence.
5. Create the first task in `Onboarding Tasks`:
   - `Send empty customer implementation checklist`

## Flow 2: Checklist Submitted -> Create Tasks

Trigger:

- Microsoft Forms submission
  or item created in `Checklist Responses`

Actions:

1. Match the response to `CaseID`.
2. Update `Onboarding Cases`:
   - `Gate1ChecklistReceived = Yes`
   - `Status = CUSTOMER_DATA_VERIFICATION`
   - `CurrentPhase = VERIFICATION`
3. Copy matching tasks from `Task Templates` into `Onboarding Tasks`.

## Flow 3: Task Update -> Update Gates and Case Status

Trigger:

- Item modified in `Onboarding Tasks`

Logic:

- If all `VERIFICATION` gate tasks are `DONE`:
  - `Gate2DataVerified = Yes`
  - `Status = INTERNAL_IMPLEMENTATION`
  - `CurrentPhase = BLUEPRINT` or next active phase

- If all `BLUEPRINT`, `TARIFFS_BILLING`, and `IMPLEMENTATION` gate tasks are `DONE`:
  - `Gate3InternalComplete = Yes`
  - `Status = SENT_PACK_TO_CUSTOMER`
  - `CurrentPhase = CUSTOMER_PACK`

## Flow 4: Customer Approval -> READY_FOR_GO_LIVE

Trigger:

- Approval form
  or manual update

Actions:

- `Gate4CustomerApproved = Yes`
- `Status = READY_FOR_GO_LIVE`
- `CurrentPhase = GO_LIVE`

## Flow 5: Go-Live Start

Trigger:

- Manual button
  or status update

Actions:

- `Status = GO_LIVE_MONITORING`
- `CurrentPhase = GO_LIVE`
- Create go-live monitoring tasks if needed

## Flow 6: Daily Reminder / Escalation

Trigger:

- Scheduled daily

Actions:

1. Query `Onboarding Tasks` where:
   - `DueDate < Today`
   - `Status != DONE`
2. Notify the task owner.
3. Optionally update related case:
   - `RiskLevel = AMBER` or `RED`
