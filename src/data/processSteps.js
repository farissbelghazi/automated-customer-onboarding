export const processSteps = [
  {
    step: 1,
    title: "SSC creates customer + credit + DataHub record",
    phase: "PRE_PHASE",
    owner: "SSC"
  },
  {
    step: 2,
    title: "Trigger onboarding case creation",
    phase: "PRE_PHASE",
    owner: "AUTOMATION"
  },
  {
    step: 3,
    title: "Assign onboarding owner + core team",
    phase: "PRE_PHASE",
    owner: "AUTOMATION / MANAGEMENT"
  },
  {
    step: 4,
    title: "Send empty customer implementation checklist",
    phase: "CHECKLIST",
    owner: "COMMERCIAL / IMPAT"
  },
  {
    step: 5,
    title: "Customer completes and returns checklist",
    phase: "CHECKLIST",
    owner: "CUSTOMER"
  },
  {
    step: 6,
    title: "Validate customer-provided data",
    phase: "VERIFICATION",
    owner: "IMPAT / COMMERCIAL"
  },
  {
    step: 7,
    title: "Clarifications loop if needed",
    phase: "VERIFICATION",
    owner: "COMMERCIAL"
  },
  {
    step: 8,
    title: "Create customer solution blueprint / SOP",
    phase: "BLUEPRINT",
    owner: "IMPAT"
  },
  {
    step: 9,
    title: "Run internal alignment call / SOP readout",
    phase: "BLUEPRINT",
    owner: "OPS / IMPAT"
  },
  {
    step: 10,
    title: "Define operational contacts",
    phase: "BLUEPRINT",
    owner: "OPS"
  },
  {
    step: 11,
    title: "Define escalation ladder",
    phase: "BLUEPRINT",
    owner: "OPS"
  },
  {
    step: 12,
    title: "Tariff setup verification",
    phase: "TARIFFS_BILLING",
    owner: "BILLING / BPO"
  },
  {
    step: 13,
    title: "Billing profile verification",
    phase: "TARIFFS_BILLING",
    owner: "BILLING / BPO"
  },
  {
    step: 14,
    title: "Invoice rules setup",
    phase: "TARIFFS_BILLING",
    owner: "BILLING / OPERATIONS"
  },
  {
    step: 15,
    title: "Invoice simulation / first invoice test",
    phase: "TARIFFS_BILLING",
    owner: "BILLING / BPO"
  },
  {
    step: 16,
    title: "Customer master data check vs SSC record",
    phase: "IMPLEMENTATION",
    owner: "BILLING / BPO"
  },
  {
    step: 17,
    title: "Milestone / event mapping configuration",
    phase: "IMPLEMENTATION",
    owner: "BILLING / IT / BPO"
  },
  {
    step: 18,
    title: "Portal / tool access creation",
    phase: "IMPLEMENTATION",
    owner: "IT / BPO"
  },
  {
    step: 19,
    title: "E-billing setup",
    phase: "IMPLEMENTATION",
    owner: "BILLING / BPO"
  },
  {
    step: 20,
    title: "EDI / API evaluation",
    phase: "IMPLEMENTATION",
    owner: "IT / BPO"
  },
  {
    step: 21,
    title: "Send completed onboarding pack to customer",
    phase: "CUSTOMER_PACK",
    owner: "AUTOMATION / COMMERCIAL"
  },
  {
    step: 22,
    title: "Activate first shipment monitoring",
    phase: "GO_LIVE",
    owner: "OPERATIONS"
  },
  {
    step: 23,
    title: "Activate issue log",
    phase: "GO_LIVE",
    owner: "ONBOARDING_OWNER"
  },
  {
    step: 24,
    title: "30-day customer review + action plan",
    phase: "STABILIZATION",
    owner: "COMMERCIAL / OPS / BILLING"
  },
  {
    step: 25,
    title: "Transition to BAU + close onboarding case",
    phase: "CLOSURE",
    owner: "ONBOARDING_OWNER"
  },
  {
    step: 26,
    title: "Customer survey",
    phase: "CLOSURE",
    owner: "COMMERCIAL"
  }
];
