import path from "node:path";
import fs from "node:fs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { FileStore } from "../src/repositories/fileStore.js";
import { WorkflowEngine } from "../src/services/workflowEngine.js";
import { CaseStatus, RiskLevel, TaskStatus } from "../src/domain/constants.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createEngine(testName) {
  const filePath = path.join(__dirname, `${testName}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  const store = new FileStore(filePath);
  return {
    store,
    workflow: new WorkflowEngine(store),
    cleanup() {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  };
}

const tests = [
  {
    name: "creates a case from inbound SSC email payload",
    async run() {
      const ctx = createEngine("email-webhook");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromInboundEmail({
          subject: "Customer created",
          body: "Customer Name: Atlas Retail\nCustomer Code: ATL-001\nTarget Go-Live Date: 2026-04-15",
          from: "ssc@company.test",
          owners: {
            onboardingOwner: "Fatima",
            commercial: "Salma"
          }
        });

        assert.equal(onboardingCase.customerName, "Atlas Retail");
        assert.equal(onboardingCase.customerCode, "ATL-001");
        assert.equal(onboardingCase.status, CaseStatus.WAITING_CUSTOMER_CHECKLIST);
        assert.equal(onboardingCase.tasks.length, 1);
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "creates a case from SSC confirmation and seeds checklist task",
    async run() {
      const ctx = createEngine("case-create");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromSscConfirmation({
          customerName: "Acme",
          owners: { commercial: "Sara" }
        });

        assert.equal(onboardingCase.status, CaseStatus.WAITING_CUSTOMER_CHECKLIST);
        assert.equal(onboardingCase.tasks.length, 1);
        assert.equal(onboardingCase.tasks[0].title, "Send empty customer implementation checklist");
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "submitting a checklist generates downstream tasks and completes the checklist phase",
    async run() {
      const ctx = createEngine("checklist");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromSscConfirmation({
          customerName: "Acme",
          owners: { commercial: "Sara", impat: "Noor", ops: "Omar", billing: "Amina", it: "Yassine" }
        });

        const updatedCase = await ctx.workflow.submitChecklist(onboardingCase.id, {
          submittedBy: "customer@test.local",
          lanesSummary: "EU to MA",
          commodityHandling: "Fashion",
          pickupDeliverySchedule: "Mon/Fri",
          opsContacts: "ops@test.local",
          billingContacts: "billing@test.local",
          portalUsers: ["portal.user"],
          ediApiNeed: true,
          ebillingRequired: true
        });

        assert.equal(updatedCase.gates.checklistReceived, true);
        assert.equal(updatedCase.status, CaseStatus.CUSTOMER_DATA_VERIFICATION);
        assert.ok(updatedCase.tasks.length > 5);
        assert.equal(updatedCase.tasks.find((task) => task.phase === "CHECKLIST").status, TaskStatus.DONE);
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "completing verification and implementation tasks advances gates",
    async run() {
      const ctx = createEngine("gates");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromSscConfirmation({
          customerName: "Acme",
          owners: {
            commercial: "Sara",
            impat: "Noor",
            ops: "Omar",
            billing: "Amina",
            it: "Yassine",
            onboardingOwner: "Fatima"
          }
        });

        await ctx.workflow.submitChecklist(onboardingCase.id, {
          submittedBy: "customer@test.local",
          lanesSummary: "EU to MA",
          commodityHandling: "Fashion",
          pickupDeliverySchedule: "Mon/Fri",
          opsContacts: "ops@test.local",
          billingContacts: "billing@test.local",
          portalUsers: ["portal.user"],
          ediApiNeed: true,
          ebillingRequired: true
        });

        let current = await ctx.store.getCase(onboardingCase.id);
        for (const task of current.tasks.filter((item) => item.phase === "VERIFICATION")) {
          await ctx.workflow.updateTaskStatus(task.id, { status: TaskStatus.DONE });
        }

        current = await ctx.store.getCase(onboardingCase.id);
        assert.equal(current.gates.dataVerified, true);
        assert.equal(current.status, CaseStatus.INTERNAL_IMPLEMENTATION);

        for (const task of current.tasks.filter((item) =>
          ["BLUEPRINT", "TARIFFS_BILLING", "IMPLEMENTATION"].includes(item.phase)
        )) {
          await ctx.workflow.updateTaskStatus(task.id, { status: TaskStatus.DONE });
        }

        current = await ctx.store.getCase(onboardingCase.id);
        assert.equal(current.gates.internalComplete, true);
        assert.equal(current.status, CaseStatus.SENT_PACK_TO_CUSTOMER);
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "high-severity issues increase risk level",
    async run() {
      const ctx = createEngine("issues");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromSscConfirmation({
          customerName: "Acme",
          owners: { onboardingOwner: "Fatima" }
        });

        const updatedCase = await ctx.workflow.createIssue(onboardingCase.id, {
          type: "DOCS",
          severity: "HIGH",
          action: "Escalate"
        });

        assert.equal(updatedCase.riskLevel, RiskLevel.RED);
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "creates a case from structured SharePoint integration payload",
    async run() {
      const ctx = createEngine("sharepoint-create");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromStructuredIntegration({
          customerName: "Atlas Retail",
          customerCode: "ATL-001",
          targetGoLiveDate: "2026-04-15T00:00:00.000Z",
          owners: {
            onboardingOwner: "Fatima",
            commercial: "Salma",
            billing: "Rania"
          },
          sharepoint: {
            itemId: "184",
            listId: "customer-onboarding-list",
            siteUrl: "https://company.sharepoint.com/sites/onboarding",
            itemUrl: "https://company.sharepoint.com/sites/onboarding/Lists/Customers/DispForm.aspx?ID=184"
          }
        }, "sharepoint");

        assert.equal(onboardingCase.customerName, "Atlas Retail");
        assert.equal(onboardingCase.externalRefs.sharepointItemId, "184");
        assert.equal(
          onboardingCase.externalLinks.sharepointItemUrl,
          "https://company.sharepoint.com/sites/onboarding/Lists/Customers/DispForm.aspx?ID=184"
        );
      } finally {
        ctx.cleanup();
      }
    }
  },
  {
    name: "syncs external SharePoint fields onto an existing case",
    async run() {
      const ctx = createEngine("sharepoint-sync");
      try {
        const onboardingCase = await ctx.workflow.createCaseFromSscConfirmation({
          customerName: "Acme"
        });

        const updatedCase = await ctx.workflow.syncExternalCaseData(onboardingCase.id, {
          customerCode: "ACM-001",
          owners: {
            ops: "Karim"
          },
          sharepoint: {
            itemId: "99",
            siteUrl: "https://company.sharepoint.com/sites/onboarding",
            itemUrl: "https://company.sharepoint.com/sites/onboarding/Lists/Customers/DispForm.aspx?ID=99"
          },
          outlook: {
            messageId: "AAMk-test",
            mailbox: "ssc@company.com"
          }
        }, "sharepoint");

        assert.equal(updatedCase.customerCode, "ACM-001");
        assert.equal(updatedCase.owners.ops, "Karim");
        assert.equal(updatedCase.externalRefs.sharepointItemId, "99");
        assert.equal(updatedCase.externalRefs.outlookMessageId, "AAMk-test");
      } finally {
        ctx.cleanup();
      }
    }
  }
];

let failures = 0;
for (const entry of tests) {
  try {
    await entry.run();
    console.log(`PASS ${entry.name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${entry.name}`);
    console.error(error.stack);
  }
}

if (failures > 0) {
  process.exitCode = 1;
} else {
  console.log(`All ${tests.length} tests passed.`);
}
