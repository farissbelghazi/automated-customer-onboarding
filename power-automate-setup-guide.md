# Power Automate Setup Guide

This guide explains how to build the Power Automate flows for the SharePoint-based customer onboarding process.

It is written to match the SharePoint structure already prepared in this project:

- `Onboarding Cases`
- `Onboarding Tasks`
- `Checklist Responses`
- `Issue Log`
- `Task Templates`

It also assumes the onboarding email subject is formatted like:

```text
Atlas Retail - ATL-001
```

In that format:

- `Atlas Retail` is the customer name
- `ATL-001` is the customer code

## Overall Flow Order

Build the flows in this order:

1. `SSC Email -> Create Case`
2. `Checklist Submitted -> Create Tasks`
3. `Customer Approval`
4. `Go-Live Start`
5. `Daily Reminder`
6. `Task Update -> Update Gates and Case Status`

That order is recommended because it lets you get the basic onboarding automation working first before adding the more advanced gate logic.

## Required SharePoint Lists

Before building the flows, make sure these SharePoint lists already exist:

- `Onboarding Cases`
- `Onboarding Tasks`
- `Checklist Responses`
- `Issue Log`
- `Task Templates`

## Important Assumptions

This guide assumes:

- the `Onboarding Cases` list has columns like:
  - `CaseID`
  - `CustomerName`
  - `CustomerCode`
  - `Status`
  - `CurrentPhase`
  - `RiskLevel`
  - `CommercialOwner`
  - `SSCConfirmationDate`
  - `TargetGoLiveDate`
  - `Gate1ChecklistReceived`
  - `Gate2DataVerified`
  - `Gate3InternalComplete`
  - `Gate4CustomerApproved`
- the `CommercialOwner` field can accept an email address
- SharePoint is accessible from Power Automate

## Expressions Used In The Flows

### Customer Name from Subject

Use this expression to take the part before `-` from the email subject:

```text
trim(first(split(triggerOutputs()?['body/subject'], '-')))
```

Example:

- subject: `Atlas Retail - ATL-001`
- result: `Atlas Retail`

### Customer Code from Subject

Use this expression to take the part after `-` from the subject:

```text
trim(last(split(triggerOutputs()?['body/subject'], '-')))
```

Example:

- subject: `Atlas Retail - ATL-001`
- result: `ATL-001`

### Commercial Owner from CC

Use this expression to take the first email address in `Cc`:

```text
first(triggerOutputs()?['body/ccRecipients'])?['emailAddress']?['address']
```

### Case ID Generator

Use this expression in an `Update item` step after SharePoint creates the case row:

```text
if(
  less(outputs('Create_item')?['body/ID'], 10),
  concat('CustOnb-00', string(outputs('Create_item')?['body/ID'])),
  if(
    less(outputs('Create_item')?['body/ID'], 100),
    concat('CustOnb-0', string(outputs('Create_item')?['body/ID'])),
    concat('CustOnb-', string(outputs('Create_item')?['body/ID']))
  )
)
```

This creates values like:

- `CustOnb-001`
- `CustOnb-012`
- `CustOnb-103`

Important:

- rename the `Create item` action to exactly `Create_item`
- otherwise the expression reference may fail

## Flow 1: SSC Email -> Create Case

### Purpose

This flow creates a new onboarding case when an SSC confirmation email arrives.

### Create the flow

1. Open Power Automate.
2. Click `Create`.
3. Click `Automated cloud flow`.
4. Name the flow:
   - `SSC Email -> Create Case`
5. Choose trigger:
   - `When a new email arrives (V3)`
6. Click `Create`.

### Configure the trigger

In the trigger card:

1. Choose the mailbox or shared mailbox.
2. Set `Folder` to `Inbox`.
3. If SSC emails go to a dedicated folder, choose that folder instead.
4. Leave attachments off unless you need them.

### Add a condition

Add a condition so only SSC onboarding emails create cases.

1. Click `+ New step`.
2. Search for `Condition`.
3. Add it.

Example condition using sender:

- left: `From (Address)`
- operator: `is equal to`
- right: `ssc@company.com`

Alternative condition using subject:

- left: `Subject`
- operator: `contains`
- right: `Customer`

Use whichever rule is more reliable for your mailbox.

### In the `If yes` branch, add `Create item`

1. Inside the `If yes` branch, click `Add an action`.
2. Search for `SharePoint Create item`.
3. Select `Create item`.
4. Rename this action to:
   - `Create_item`

Set:

- `Site Address` = your SharePoint site
- `List Name` = `Onboarding Cases`

### Fill the `Create item` fields

Set these fields:

- `CustomerName`
  - use expression:
  ```text
  trim(first(split(triggerOutputs()?['body/subject'], '-')))
  ```
- `CustomerCode`
  - use expression:
  ```text
  trim(last(split(triggerOutputs()?['body/subject'], '-')))
  ```
- `Status` = `WAITING_CUSTOMER_CHECKLIST`
- `CurrentPhase` = `CHECKLIST`
- `RiskLevel` = `GREEN`
- `SSCConfirmationDate` = `Received Time`
- `Gate1ChecklistReceived` = `No`
- `Gate2DataVerified` = `No`
- `Gate3InternalComplete` = `No`
- `Gate4CustomerApproved` = `No`

Leave `CaseID` empty in this step.

Reason:

- SharePoint only creates the internal numeric `ID` after the row exists
- we use that `ID` in the next step to generate `CustOnb-001`

### Add `Update item`

1. Under `Create_item`, click `+ New step`.
2. Search for `Update item`.
3. Add `SharePoint - Update item`.

Set:

- `Site Address` = same site
- `List Name` = `Onboarding Cases`
- `Id` = `ID` from the `Create_item` output

### Fill the `Update item` fields

Important:

- re-enter the important fields
- otherwise SharePoint may overwrite some fields with blank values

Set:

- `CaseID`
  - use expression:
  ```text
  if(
    less(outputs('Create_item')?['body/ID'], 10),
    concat('CustOnb-00', string(outputs('Create_item')?['body/ID'])),
    if(
      less(outputs('Create_item')?['body/ID'], 100),
      concat('CustOnb-0', string(outputs('Create_item')?['body/ID'])),
      concat('CustOnb-', string(outputs('Create_item')?['body/ID']))
    )
  )
  ```
- `CustomerName`
  - use the same subject expression:
  ```text
  trim(first(split(triggerOutputs()?['body/subject'], '-')))
  ```
- `CustomerCode`
  - use:
  ```text
  trim(last(split(triggerOutputs()?['body/subject'], '-')))
  ```
- `CommercialOwner`
  - use:
  ```text
  first(triggerOutputs()?['body/ccRecipients'])?['emailAddress']?['address']
  ```
- `Status` = `WAITING_CUSTOMER_CHECKLIST`
- `CurrentPhase` = `CHECKLIST`
- `RiskLevel` = `GREEN`
- `Gate1ChecklistReceived` = `No`
- `Gate2DataVerified` = `No`
- `Gate3InternalComplete` = `No`
- `Gate4CustomerApproved` = `No`

### Save and test

1. Click `Save`.
2. Click `Test`.
3. Choose `I'll perform the trigger action`.
4. Send a test SSC email with subject:

```text
Atlas Retail - ATL-001
```

5. Check SharePoint.

Expected result:

- `CustomerName = Atlas Retail`
- `CustomerCode = ATL-001`
- `CaseID = CustOnb-001` or next available number
- `CommercialOwner` = first email in CC

## Flow 2: Checklist Submitted -> Create Tasks

### Purpose

This flow updates the case when the checklist is submitted and creates the first internal tasks.

### Create the flow

1. Create a new flow.
2. Choose `Automated cloud flow`.
3. Name it:
   - `Checklist Submitted -> Create Tasks`
4. Choose trigger:
   - `SharePoint - When an item is created`
5. Site = your site
6. List = `Checklist Responses`

### Step 1: Get the matching case

Add:

- `SharePoint - Get items`

Set:

- `List Name` = `Onboarding Cases`

Use a filter query matching the checklist case ID.

Example:

```text
CaseID eq '@{triggerOutputs()?['body/CaseID']}'
```

If your internal field name differs, adjust it accordingly.

### Step 2: Update the case

Add an `Apply to each` over the case returned by `Get items`.

Inside it, add `Update item` for `Onboarding Cases`.

Set:

- `Gate1ChecklistReceived = Yes`
- `Status = CUSTOMER_DATA_VERIFICATION`
- `CurrentPhase = VERIFICATION`

Also keep the existing key case fields populated.

### Step 3: Create the first downstream tasks

For the first version, create tasks manually.

Add repeated `Create item` actions into `Onboarding Tasks`.

Create at least:

- step `6` `Validate customer-provided data`
- step `7` `Clarifications loop if needed`
- step `8` `Create customer solution blueprint / SOP`
- step `9` `Run internal alignment call / SOP readout`
- step `10` `Define operational contacts`
- step `11` `Define escalation ladder`

For each created task, set:

- `CaseID` = checklist `CaseID`
- `StepNumber`
- `TaskTitle`
- `Phase`
- `Owner`
- `Status = NOT_STARTED`
- `GateTask = Yes/No`
- `DueDate`

Later you can upgrade this flow to read from the `Task Templates` list instead of manually creating each task.

## Flow 3: Customer Approval

### Purpose

This flow updates the case once customer approval is captured.

### Recommended setup

Add a helper Yes/No column in `Onboarding Cases`:

- `CustomerApprovedInput`

### Build the flow

1. Create a new automated flow.
2. Name it:
   - `Customer Approval`
3. Trigger:
   - `SharePoint - When an item is created or modified`
4. List:
   - `Onboarding Cases`

### Add a condition

If:

- `CustomerApprovedInput = Yes`

Then update the same case:

- `Gate4CustomerApproved = Yes`
- `Status = READY_FOR_GO_LIVE`
- `CurrentPhase = GO_LIVE`

## Flow 4: Go-Live Start

### Purpose

This moves the case into monitoring once go-live begins.

### Recommended setup

Add a helper Yes/No column in `Onboarding Cases`:

- `GoLiveStartInput`

### Build the flow

1. Create a new automated flow.
2. Name it:
   - `Go-Live Start`
3. Trigger:
   - `SharePoint - When an item is created or modified`
4. List:
   - `Onboarding Cases`

### Add a condition

If:

- `GoLiveStartInput = Yes`

Then update:

- `Status = GO_LIVE_MONITORING`
- `CurrentPhase = GO_LIVE`

## Flow 5: Daily Reminder

### Purpose

This sends reminders for overdue tasks.

### Build the flow

1. Create a new flow.
2. Choose `Scheduled cloud flow`.
3. Name it:
   - `Daily Reminder`
4. Set it to run once per day.

### Get overdue tasks

Add:

- `SharePoint - Get items`

List:

- `Onboarding Tasks`

Filter for tasks where:

- `DueDate` is before today
- `Status` is not `DONE`

If needed, use a Filter Array step after `Get items`.

### Send reminder email

Add an `Apply to each` over overdue tasks.

Inside it:

1. Send email to the task owner
2. Include:
   - `CaseID`
   - `TaskTitle`
   - `DueDate`
   - `Status`

Optional:

- update the matching case `RiskLevel` to `AMBER` or `RED`

## Flow 6: Task Update -> Update Gates and Case Status

### Purpose

This is the most advanced flow. It checks completed tasks and updates gate progression automatically.

### Build the flow

1. Create a new automated flow.
2. Name it:
   - `Task Update -> Update Gates and Case Status`
3. Trigger:
   - `SharePoint - When an item is created or modified`
4. List:
   - `Onboarding Tasks`

### Get all tasks for the same case

Add `Get items` from `Onboarding Tasks`.

Filter by:

```text
CaseID eq '@{triggerOutputs()?['body/CaseID']}'
```

### Logic block 1: Verification complete

Check whether all required `VERIFICATION` gate tasks are `DONE`.

If yes:

- update the matching case:
  - `Gate2DataVerified = Yes`
  - `Status = INTERNAL_IMPLEMENTATION`
  - `CurrentPhase = IMPLEMENTATION`

### Logic block 2: Internal implementation complete

Check whether all required tasks in:

- `BLUEPRINT`
- `TARIFFS_BILLING`
- `IMPLEMENTATION`

are done.

If yes:

- update the case:
  - `Gate3InternalComplete = Yes`
  - `Status = SENT_PACK_TO_CUSTOMER`
  - `CurrentPhase = CUSTOMER_PACK`

This flow is best built only after the first 4 flows are already working.

## Recommended Build Priority

If you want the simplest practical rollout, build them in this order:

1. `SSC Email -> Create Case`
2. `Checklist Submitted -> Create Tasks`
3. `Customer Approval`
4. `Go-Live Start`
5. `Daily Reminder`

Then add:

6. `Task Update -> Update Gates and Case Status`

## Troubleshooting

### CaseID stays blank

Cause:

- `CaseID` was set in `Create item` instead of `Update item`
- or the `Create_item` action name in the expression does not match

Fix:

- rename the action to `Create_item`
- set `CaseID` only in `Update item`

### CustomerName is wrong

Cause:

- subject format does not match `Customer Name - Customer Code`

Fix:

- standardize the subject format
- or adjust the expression

### CommercialOwner is empty

Cause:

- email has no `Cc`
- or the trigger output structure differs

Fix:

- inspect the trigger output in a test run
- confirm `ccRecipients` exists

### Update item clears values

Cause:

- required existing fields were not repeated in `Update item`

Fix:

- repopulate the key fields in `Update item`

## Suggested Next Step

If you are building this manually in Power Automate now, do this first:

1. build `SSC Email -> Create Case`
2. test it until `CaseID`, `CustomerName`, `CustomerCode`, and `CommercialOwner` all work
3. only then build `Checklist Submitted -> Create Tasks`

That is the safest rollout path.
