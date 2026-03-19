import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStore } from "./config/store.js";
import { TaskStatus } from "./domain/constants.js";
import { WorkflowEngine } from "./services/workflowEngine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const store = await createStore();
const workflow = new WorkflowEngine(store);

const onboardingCase = await workflow.createCaseFromSscConfirmation({
  customerName: "Atlas Retail",
  customerCode: "ATL-001",
  modules: ["CORE", "EDI"],
  owners: {
    onboardingOwner: "Fatima",
    commercial: "Salma",
    impat: "Nadia",
    otc: "Youssef",
    ops: "Karim",
    billing: "Rania",
    it: "Imad",
    finance: "Leila"
  }
});

await workflow.submitChecklist(onboardingCase.id, {
  submittedBy: "atlas.customer@demo.test",
  lanesSummary: "CN to MA ocean freight with weekly deliveries",
  commodityHandling: "Retail apparel",
  pickupDeliverySchedule: "Pickup Tuesdays, delivery Mondays",
  opsContacts: "ops@atlas.test",
  billingContacts: "billing@atlas.test",
  portalUsers: ["atlas.ops", "atlas.finance"],
  ediApiNeed: true,
  ebillingRequired: true
});

const refreshed = await store.getCase(onboardingCase.id);
for (const task of refreshed.tasks.filter((item) => item.phase !== "CHECKLIST")) {
  await workflow.updateTaskStatus(task.id, { status: TaskStatus.DONE });
}

await workflow.approveCustomerPack(onboardingCase.id, { detail: "Demo customer approved pack" });
await workflow.startGoLive(onboardingCase.id);
await workflow.createIssue(onboardingCase.id, {
  type: "MILESTONES",
  severity: "HIGH",
  action: "Review event mapping for first shipment"
});

const finalCase = await store.getCase(onboardingCase.id);
console.log(JSON.stringify(finalCase, null, 2));
