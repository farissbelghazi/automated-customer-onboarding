import path from "node:path";
import fs from "node:fs";
import test from "node:test";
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

test("creates a case from SSC confirmation and seeds checklist task", () => {
  const ctx = createEngine("case-create");
  const onboardingCase = ctx.workflow.createCaseFromSscConfirmation({
    customerName: "Acme",
    owners: { commercial: "Sara" }
  });

  assert.equal(onboardingCase.status, CaseStatus.WAITING_CUSTOMER_CHECKLIST);
  assert.equal(onboardingCase.tasks.length, 1);
  assert.equal(onboardingCase.tasks[0].title, "Send empty customer implementation checklist");
  ctx.cleanup();
});

test("submitting a checklist generates downstream tasks", () => {
  const ctx = createEngine("checklist");
  const onboardingCase = ctx.workflow.createCaseFromSscConfirmation({
    customerName: "Acme",
    owners: { commercial: "Sara", impat: "Noor", ops: "Omar", billing: "Amina", it: "Yassine" }
  });

  const updatedCase = ctx.workflow.submitChecklist(onboardingCase.id, {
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
  ctx.cleanup();
});

test("completing verification and implementation tasks advances gates", () => {
  const ctx = createEngine("gates");
  const onboardingCase = ctx.workflow.createCaseFromSscConfirmation({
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

  ctx.workflow.submitChecklist(onboardingCase.id, {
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

  let current = ctx.store.getCase(onboardingCase.id);
  for (const task of current.tasks.filter((item) => item.phase === "VERIFICATION")) {
    ctx.workflow.updateTaskStatus(task.id, { status: TaskStatus.DONE });
  }

  current = ctx.store.getCase(onboardingCase.id);
  assert.equal(current.gates.dataVerified, true);
  assert.equal(current.status, CaseStatus.INTERNAL_IMPLEMENTATION);

  for (const task of current.tasks.filter((item) =>
    ["BLUEPRINT", "TARIFFS_BILLING", "IMPLEMENTATION"].includes(item.phase)
  )) {
    ctx.workflow.updateTaskStatus(task.id, { status: TaskStatus.DONE });
  }

  current = ctx.store.getCase(onboardingCase.id);
  assert.equal(current.gates.internalComplete, true);
  assert.equal(current.status, CaseStatus.SENT_PACK_TO_CUSTOMER);
  ctx.cleanup();
});

test("high-severity issues increase risk level", () => {
  const ctx = createEngine("issues");
  const onboardingCase = ctx.workflow.createCaseFromSscConfirmation({
    customerName: "Acme",
    owners: { onboardingOwner: "Fatima" }
  });

  const updatedCase = ctx.workflow.createIssue(onboardingCase.id, {
    type: "DOCS",
    severity: "HIGH",
    action: "Escalate"
  });

  assert.equal(updatedCase.riskLevel, RiskLevel.RED);
  ctx.cleanup();
});
