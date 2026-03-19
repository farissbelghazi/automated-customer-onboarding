import { OwnerRole, Phase } from "../domain/constants.js";

export const taskTemplates = [
  {
    key: "checklist-send-empty-template",
    phase: Phase.CHECKLIST,
    title: "Send empty customer implementation checklist",
    ownerRole: OwnerRole.COMMERCIAL,
    dueDaysAfterTrigger: 1,
    gateTask: true,
    conditions: []
  },
  {
    key: "verification-validate-checklist",
    phase: Phase.VERIFICATION,
    title: "Validate customer-provided data quality and completeness",
    ownerRole: OwnerRole.IMPAT,
    dueDaysAfterTrigger: 2,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "verification-clarifications",
    phase: Phase.VERIFICATION,
    title: "Run customer clarification loop if data is incomplete",
    ownerRole: OwnerRole.COMMERCIAL,
    dueDaysAfterTrigger: 3,
    gateTask: false,
    conditions: ["checklistSubmitted=true", "completenessScore<100"]
  },
  {
    key: "blueprint-create-sop",
    phase: Phase.BLUEPRINT,
    title: "Create customer solution blueprint / SOP",
    ownerRole: OwnerRole.IMPAT,
    dueDaysAfterTrigger: 4,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "blueprint-internal-alignment-call",
    phase: Phase.BLUEPRINT,
    title: "Run internal alignment call / SOP readout",
    ownerRole: OwnerRole.OPS,
    dueDaysAfterTrigger: 4,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "blueprint-governance",
    phase: Phase.BLUEPRINT,
    title: "Define operational governance and escalation ladder",
    ownerRole: OwnerRole.OPS,
    dueDaysAfterTrigger: 4,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "tariffs-verify-autorating",
    phase: Phase.TARIFFS_BILLING,
    title: "Verify tariff and autorating setup",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 5,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "tariffs-billing-profile",
    phase: Phase.TARIFFS_BILLING,
    title: "Verify billing profile, payer mapping and tax settings",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 5,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "tariffs-invoice-rules",
    phase: Phase.TARIFFS_BILLING,
    title: "Configure invoice reference rules",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 6,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "tariffs-first-invoice-test",
    phase: Phase.TARIFFS_BILLING,
    title: "Run invoice simulation / first invoice test",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 7,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "implementation-master-data",
    phase: Phase.IMPLEMENTATION,
    title: "Validate customer master data against SSC record",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 4,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "implementation-milestone-mapping",
    phase: Phase.IMPLEMENTATION,
    title: "Configure milestone and event mapping",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 5,
    gateTask: true,
    conditions: ["checklistSubmitted=true"]
  },
  {
    key: "implementation-portal-access",
    phase: Phase.IMPLEMENTATION,
    title: "Create portal and tool access",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 5,
    gateTask: true,
    conditions: ["checklistSubmitted=true", "portalUsersCount>0"]
  },
  {
    key: "implementation-ebilling",
    phase: Phase.IMPLEMENTATION,
    title: "Configure e-billing setup",
    ownerRole: OwnerRole.BILLING,
    dueDaysAfterTrigger: 6,
    gateTask: true,
    conditions: ["checklistSubmitted=true", "ebillingRequired=true"]
  },
  {
    key: "implementation-edi-evaluation",
    phase: Phase.IMPLEMENTATION,
    title: "Evaluate EDI/API mapping and testing plan",
    ownerRole: OwnerRole.IT,
    dueDaysAfterTrigger: 7,
    gateTask: false,
    conditions: ["checklistSubmitted=true", "ediApiNeed=true"]
  },
  {
    key: "customer-pack-send",
    phase: Phase.CUSTOMER_PACK,
    title: "Send completed implementation confirmation pack to customer",
    ownerRole: OwnerRole.AUTOMATION,
    dueDaysAfterTrigger: 8,
    gateTask: true,
    conditions: ["gate3InternalComplete=true"]
  },
  {
    key: "go-live-first-shipments",
    phase: Phase.GO_LIVE,
    title: "Activate first shipment monitoring for first 3 to 5 shipments",
    ownerRole: OwnerRole.OPS,
    dueDaysAfterTrigger: 9,
    gateTask: true,
    conditions: ["gate4CustomerApproved=true"]
  },
  {
    key: "go-live-issue-log",
    phase: Phase.GO_LIVE,
    title: "Activate central issue log and ownership tracking",
    ownerRole: OwnerRole.ONBOARDING_OWNER,
    dueDaysAfterTrigger: 9,
    gateTask: false,
    conditions: ["gate4CustomerApproved=true"]
  },
  {
    key: "stabilization-30-day-review",
    phase: Phase.STABILIZATION,
    title: "Run 30-day customer review and action plan",
    ownerRole: OwnerRole.COMMERCIAL,
    dueDaysAfterTrigger: 30,
    gateTask: true,
    conditions: ["goLiveStarted=true"]
  },
  {
    key: "closure-transition-bau",
    phase: Phase.CLOSURE,
    title: "Transition customer to BAU and close onboarding case",
    ownerRole: OwnerRole.ONBOARDING_OWNER,
    dueDaysAfterTrigger: 31,
    gateTask: true,
    conditions: ["goLiveStarted=true"]
  }
];
