import { taskTemplates } from "../data/taskTemplates.js";
import {
  CaseStatus,
  IssueSeverity,
  OwnerRole,
  Phase,
  RiskLevel,
  TaskStatus
} from "../domain/constants.js";
import { createCaseId } from "../lib/ids.js";
import { addDays, nowIso } from "../lib/time.js";
import { ChecklistAnalyzer } from "./checklistAnalyzer.js";
import { EmailCaseExtractor } from "./emailCaseExtractor.js";

function evaluateCondition(condition, context) {
  const comparators = [">=", "<=", ">", "<", "="];

  for (const comparator of comparators) {
    const index = condition.indexOf(comparator);
    if (index === -1) {
      continue;
    }

    const key = condition.slice(0, index).trim();
    const rawExpected = condition.slice(index + comparator.length).trim();
    const actual = context[key];
    const expected = parseValue(rawExpected);

    switch (comparator) {
      case "=":
        return actual === expected;
      case ">":
        return actual > expected;
      case "<":
        return actual < expected;
      case ">=":
        return actual >= expected;
      case "<=":
        return actual <= expected;
      default:
        return false;
    }
  }

  return false;
}

function parseValue(raw) {
  if (raw === "true") {
    return true;
  }

  if (raw === "false") {
    return false;
  }

  if (!Number.isNaN(Number(raw))) {
    return Number(raw);
  }

  return raw;
}

function uniqueByKey(items, keyFn) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

export class WorkflowEngine {
  constructor(store, options = {}) {
    this.store = store;
    this.checklistAnalyzer = options.checklistAnalyzer ?? new ChecklistAnalyzer();
    this.emailCaseExtractor = options.emailCaseExtractor ?? new EmailCaseExtractor();
  }

  async createCaseFromSscConfirmation(payload) {
    const caseSequence = await this.store.nextSequence("nextCaseSequence");
    const caseId = createCaseId(caseSequence);
    const createdAt = nowIso();
    const onboardingCase = {
      id: caseId,
      customerName: payload.customerName,
      customerCode: payload.customerCode ?? null,
      status: CaseStatus.WAITING_CUSTOMER_CHECKLIST,
      complexity: payload.complexity ?? "MEDIUM",
      riskLevel: RiskLevel.GREEN,
      owners: {
        onboardingOwner: payload.owners?.onboardingOwner ?? payload.owners?.commercial ?? "unassigned",
        commercial: payload.owners?.commercial ?? "unassigned",
        impat: payload.owners?.impat ?? "unassigned",
        otc: payload.owners?.otc ?? "unassigned",
        ops: payload.owners?.ops ?? "unassigned",
        billing: payload.owners?.billing ?? "unassigned",
        it: payload.owners?.it ?? "unassigned",
        finance: payload.owners?.finance ?? "unassigned"
      },
      gates: {
        checklistReceived: false,
        dataVerified: false,
        internalComplete: false,
        customerApproved: false
      },
      modules: payload.modules ?? ["CORE"],
      externalRefs: {
        sharepointItemId: payload.externalRefs?.sharepointItemId ?? null,
        sharepointListId: payload.externalRefs?.sharepointListId ?? null,
        sharepointSiteUrl: payload.externalRefs?.sharepointSiteUrl ?? null,
        sharepointItemUrl: payload.externalRefs?.sharepointItemUrl ?? null,
        outlookMessageId: payload.externalRefs?.outlookMessageId ?? null,
        sourceMailbox: payload.externalRefs?.sourceMailbox ?? null
      },
      externalLinks: {
        sharepointItemUrl: payload.externalLinks?.sharepointItemUrl ?? payload.externalRefs?.sharepointItemUrl ?? null,
        sharepointSiteUrl: payload.externalLinks?.sharepointSiteUrl ?? payload.externalRefs?.sharepointSiteUrl ?? null
      },
      targetGoLiveDate: payload.targetGoLiveDate ?? null,
      sscConfirmationDate: payload.sscConfirmationDate ?? createdAt,
      createdAt,
      updatedAt: createdAt
    };

    await this.store.createCase(onboardingCase);
    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "CASE_CREATED",
      at: createdAt,
      detail: `SSC confirmation received for ${payload.customerName}`
    });

    await this.createTasksForCase(caseId, {
      checklistSubmitted: false,
      completenessScore: 0,
      portalUsersCount: 0,
      ediApiNeed: false,
      ebillingRequired: false,
      gate3InternalComplete: false,
      gate4CustomerApproved: false,
      goLiveStarted: false
    });

    return this.store.getCase(caseId);
  }

  async createCaseFromInboundEmail(payload) {
    const extracted = this.emailCaseExtractor.extract(payload);
    const onboardingCase = await this.createCaseFromSscConfirmation({
      customerName: extracted.customerName,
      customerCode: extracted.customerCode,
      targetGoLiveDate: extracted.targetGoLiveDate,
      owners: payload.owners ?? {},
      modules: payload.modules ?? ["CORE"],
      externalRefs: {
        outlookMessageId: payload.messageId ?? payload.externalRefs?.outlookMessageId ?? null,
        sourceMailbox: payload.mailbox ?? payload.externalRefs?.sourceMailbox ?? payload.from ?? null,
        sharepointItemId: payload.externalRefs?.sharepointItemId ?? null,
        sharepointListId: payload.externalRefs?.sharepointListId ?? null,
        sharepointSiteUrl: payload.externalRefs?.sharepointSiteUrl ?? null,
        sharepointItemUrl: payload.externalRefs?.sharepointItemUrl ?? null
      },
      externalLinks: payload.externalLinks ?? {}
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId: onboardingCase.id,
      type: "EMAIL_TRIGGER_RECEIVED",
      at: nowIso(),
      detail: `Inbound SSC email processed${extracted.source.from ? ` from ${extracted.source.from}` : ""}`
    });

    return this.store.getCase(onboardingCase.id);
  }

  async createCaseFromStructuredIntegration(payload, source = "integration") {
    const onboardingCase = await this.createCaseFromSscConfirmation({
      customerName: payload.customerName,
      customerCode: payload.customerCode,
      targetGoLiveDate: payload.targetGoLiveDate ?? null,
      owners: payload.owners ?? {},
      modules: payload.modules ?? ["CORE"],
      complexity: payload.complexity,
      externalRefs: {
        sharepointItemId: payload.sharepoint?.itemId ?? payload.externalRefs?.sharepointItemId ?? null,
        sharepointListId: payload.sharepoint?.listId ?? payload.externalRefs?.sharepointListId ?? null,
        sharepointSiteUrl: payload.sharepoint?.siteUrl ?? payload.externalRefs?.sharepointSiteUrl ?? null,
        sharepointItemUrl: payload.sharepoint?.itemUrl ?? payload.externalRefs?.sharepointItemUrl ?? null,
        outlookMessageId: payload.outlook?.messageId ?? payload.externalRefs?.outlookMessageId ?? null,
        sourceMailbox: payload.outlook?.mailbox ?? payload.externalRefs?.sourceMailbox ?? null
      },
      externalLinks: {
        sharepointItemUrl: payload.sharepoint?.itemUrl ?? null,
        sharepointSiteUrl: payload.sharepoint?.siteUrl ?? null
      }
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId: onboardingCase.id,
      type: "STRUCTURED_INTEGRATION_RECEIVED",
      at: nowIso(),
      detail: `${source} created case with structured payload`
    });

    return this.store.getCase(onboardingCase.id);
  }

  async syncExternalCaseData(caseId, payload, source = "integration-sync") {
    const at = nowIso();
    await this.store.updateCase(caseId, (onboardingCase) => {
      onboardingCase.externalRefs = {
        ...(onboardingCase.externalRefs ?? {}),
        sharepointItemId: payload.sharepoint?.itemId ?? payload.externalRefs?.sharepointItemId ?? onboardingCase.externalRefs?.sharepointItemId ?? null,
        sharepointListId: payload.sharepoint?.listId ?? payload.externalRefs?.sharepointListId ?? onboardingCase.externalRefs?.sharepointListId ?? null,
        sharepointSiteUrl: payload.sharepoint?.siteUrl ?? payload.externalRefs?.sharepointSiteUrl ?? onboardingCase.externalRefs?.sharepointSiteUrl ?? null,
        sharepointItemUrl: payload.sharepoint?.itemUrl ?? payload.externalRefs?.sharepointItemUrl ?? onboardingCase.externalRefs?.sharepointItemUrl ?? null,
        outlookMessageId: payload.outlook?.messageId ?? payload.externalRefs?.outlookMessageId ?? onboardingCase.externalRefs?.outlookMessageId ?? null,
        sourceMailbox: payload.outlook?.mailbox ?? payload.externalRefs?.sourceMailbox ?? onboardingCase.externalRefs?.sourceMailbox ?? null
      };
      onboardingCase.externalLinks = {
        ...(onboardingCase.externalLinks ?? {}),
        sharepointItemUrl: payload.sharepoint?.itemUrl ?? onboardingCase.externalLinks?.sharepointItemUrl ?? null,
        sharepointSiteUrl: payload.sharepoint?.siteUrl ?? onboardingCase.externalLinks?.sharepointSiteUrl ?? null
      };

      if (payload.customerCode) {
        onboardingCase.customerCode = payload.customerCode;
      }
      if (payload.targetGoLiveDate) {
        onboardingCase.targetGoLiveDate = payload.targetGoLiveDate;
      }
      if (payload.modules) {
        onboardingCase.modules = payload.modules;
      }
      if (payload.owners) {
        onboardingCase.owners = {
          ...onboardingCase.owners,
          ...payload.owners
        };
      }
      onboardingCase.updatedAt = at;
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "EXTERNAL_CASE_SYNCED",
      at,
      detail: `${source} synced additional case fields`
    });

    return this.store.getCase(caseId);
  }

  async submitChecklist(caseId, payload) {
    const onboardingCase = await this.store.getCase(caseId);
    if (!onboardingCase) {
      throw new Error(`Case not found: ${caseId}`);
    }

    const analysis = this.checklistAnalyzer.analyze(payload);
    const submittedAt = nowIso();
    const submission = {
      id: await this.store.nextId("chk", "nextChecklistSequence"),
      caseId,
      submittedAt,
      ...payload,
      analysis
    };

    await this.store.createChecklistSubmission(submission);
    await this.store.updateCase(caseId, (currentCase) => {
      currentCase.gates.checklistReceived = true;
      currentCase.status = CaseStatus.CUSTOMER_DATA_VERIFICATION;
      currentCase.riskLevel = analysis.completenessScore < 70 ? RiskLevel.AMBER : currentCase.riskLevel;
      currentCase.updatedAt = submittedAt;
    });
    const checklistTasks = onboardingCase.tasks.filter((task) => task.phase === Phase.CHECKLIST);
    for (const task of checklistTasks) {
      await this.store.updateTask(task.id, (currentTask) => {
        currentTask.status = TaskStatus.DONE;
        currentTask.comments = "Customer returned completed checklist";
        currentTask.updatedAt = submittedAt;
      });
    }

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "CHECKLIST_SUBMITTED",
      at: submittedAt,
      detail: `Checklist submitted by ${payload.submittedBy}`
    });

    await this.createTasksForCase(caseId, {
      checklistSubmitted: true,
      completenessScore: analysis.completenessScore,
      portalUsersCount: analysis.portalUsersCount,
      ediApiNeed: analysis.ediApiNeed,
      ebillingRequired: analysis.ebillingRequired,
      gate3InternalComplete: false,
      gate4CustomerApproved: false,
      goLiveStarted: false
    });

    return this.store.getCase(caseId);
  }

  async updateTaskStatus(taskId, payload) {
    const updatedTask = await this.store.updateTask(taskId, (task) => {
      task.status = payload.status;
      task.comments = payload.comments ?? task.comments ?? "";
      task.updatedAt = nowIso();
      if (payload.owner) {
        task.owner = payload.owner;
      }
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId: updatedTask.caseId,
      type: "TASK_UPDATED",
      at: nowIso(),
      detail: `${updatedTask.title} -> ${updatedTask.status}`
    });

    await this.recalculateCaseState(updatedTask.caseId);
    return this.store.getCase(updatedTask.caseId);
  }

  async approveCustomerPack(caseId, payload = {}) {
    const at = nowIso();
    await this.store.updateCase(caseId, (onboardingCase) => {
      onboardingCase.gates.customerApproved = true;
      onboardingCase.status = CaseStatus.READY_FOR_GO_LIVE;
      onboardingCase.updatedAt = at;
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "CUSTOMER_APPROVED",
      at,
      detail: payload.detail ?? "Customer confirmed onboarding pack and approved go-live readiness"
    });

    await this.createTasksForCase(caseId, {
      checklistSubmitted: true,
      completenessScore: 100,
      portalUsersCount: 1,
      ediApiNeed: true,
      ebillingRequired: true,
      gate3InternalComplete: true,
      gate4CustomerApproved: true,
      goLiveStarted: false
    });

    return this.store.getCase(caseId);
  }

  async startGoLive(caseId) {
    const at = nowIso();
    await this.store.updateCase(caseId, (onboardingCase) => {
      onboardingCase.status = CaseStatus.GO_LIVE_MONITORING;
      onboardingCase.updatedAt = at;
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "GO_LIVE_STARTED",
      at,
      detail: "First shipment monitoring activated"
    });

    await this.createTasksForCase(caseId, {
      checklistSubmitted: true,
      completenessScore: 100,
      portalUsersCount: 1,
      ediApiNeed: true,
      ebillingRequired: true,
      gate3InternalComplete: true,
      gate4CustomerApproved: true,
      goLiveStarted: true
    });

    return this.store.getCase(caseId);
  }

  async createIssue(caseId, payload) {
    const onboardingCase = await this.store.getCase(caseId);
    if (!onboardingCase) {
      throw new Error(`Case not found: ${caseId}`);
    }

    const issue = {
      id: await this.store.nextId("iss", "nextIssueSequence"),
      caseId,
      shipmentRef: payload.shipmentRef ?? null,
      type: payload.type ?? "OTHER",
      severity: payload.severity ?? IssueSeverity.MEDIUM,
      rootCause: payload.rootCause ?? "",
      action: payload.action ?? "",
      owner: payload.owner ?? onboardingCase.owners.onboardingOwner,
      dueDate: payload.dueDate ?? addDays(nowIso(), 2),
      status: payload.status ?? "OPEN",
      createdAt: nowIso()
    };

    await this.store.createIssue(issue);
    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "ISSUE_CREATED",
      at: nowIso(),
      detail: `${issue.type} / ${issue.severity} issue logged`
    });

    if (issue.severity === IssueSeverity.HIGH) {
      await this.store.updateCase(caseId, (currentCase) => {
        currentCase.riskLevel = RiskLevel.RED;
        currentCase.updatedAt = nowIso();
      });
    }

    return this.store.getCase(caseId);
  }

  async closeCase(caseId, payload = {}) {
    const at = nowIso();
    await this.store.updateCase(caseId, (onboardingCase) => {
      onboardingCase.status = payload.toBauOnly ? CaseStatus.BAU : CaseStatus.CLOSE;
      onboardingCase.updatedAt = at;
    });

    await this.store.createEvent({
      id: await this.store.nextId("evt", "nextEventSequence"),
      caseId,
      type: "CASE_CLOSED",
      at,
      detail: payload.detail ?? "Transitioned to BAU and onboarding case closed"
    });

    return this.store.getCase(caseId);
  }

  async recalculateCaseState(caseId) {
    const onboardingCase = await this.store.getCase(caseId);
    if (!onboardingCase) {
      throw new Error(`Case not found: ${caseId}`);
    }

    const tasks = onboardingCase.tasks;
    const allDone = (phases) => {
      const phaseTasks = tasks.filter((task) => phases.includes(task.phase) && task.gateTask);
      return phaseTasks.length > 0 && phaseTasks.every((task) => task.status === TaskStatus.DONE);
    };

    const updates = [];
    if (!onboardingCase.gates.dataVerified && allDone([Phase.VERIFICATION])) {
      updates.push((currentCase) => {
        currentCase.gates.dataVerified = true;
        currentCase.status = CaseStatus.INTERNAL_IMPLEMENTATION;
      });
      await this.store.createEvent({
        id: await this.store.nextId("evt", "nextEventSequence"),
        caseId,
        type: "GATE_2_COMPLETE",
        at: nowIso(),
        detail: "Customer data verified"
      });
    }

    if (
      !onboardingCase.gates.internalComplete &&
      allDone([Phase.BLUEPRINT, Phase.TARIFFS_BILLING, Phase.IMPLEMENTATION])
    ) {
      updates.push((currentCase) => {
        currentCase.gates.internalComplete = true;
        currentCase.status = CaseStatus.SENT_PACK_TO_CUSTOMER;
      });
      await this.store.createEvent({
        id: await this.store.nextId("evt", "nextEventSequence"),
        caseId,
        type: "GATE_3_COMPLETE",
        at: nowIso(),
        detail: "Internal implementation complete"
      });
      await this.createTasksForCase(caseId, {
        checklistSubmitted: true,
        completenessScore: 100,
        portalUsersCount: 1,
        ediApiNeed: true,
        ebillingRequired: true,
        gate3InternalComplete: true,
        gate4CustomerApproved: onboardingCase.gates.customerApproved,
        goLiveStarted: false
      });
    }

    if (updates.length > 0) {
      await this.store.updateCase(caseId, (currentCase) => {
        for (const apply of updates) {
          apply(currentCase);
        }
        currentCase.updatedAt = nowIso();
      });
    }

    return this.store.getCase(caseId);
  }

  async createTasksForCase(caseId, context) {
    const onboardingCase = await this.store.getCase(caseId);
    if (!onboardingCase) {
      throw new Error(`Case not found: ${caseId}`);
    }

    const existingTasks = onboardingCase.tasks;
    const eligibleTemplates = uniqueByKey(
      taskTemplates.filter((template) =>
        template.conditions.every((condition) => evaluateCondition(condition, context))
      ),
      (template) => template.key
    );

    for (const template of eligibleTemplates) {
      const alreadyCreated = existingTasks.some((task) => task.templateKey === template.key);
      if (alreadyCreated) {
        continue;
      }

      const createdAt = nowIso();
      const task = {
        id: await this.store.nextId("tsk", "nextTaskSequence"),
        caseId,
        templateKey: template.key,
        title: template.title,
        phase: template.phase,
        ownerRole: template.ownerRole,
        owner: this.resolveOwner(onboardingCase, template.ownerRole),
        dueDate: addDays(onboardingCase.createdAt, template.dueDaysAfterTrigger),
        status: TaskStatus.NOT_STARTED,
        gateTask: template.gateTask,
        comments: "",
        createdAt,
        updatedAt: createdAt
      };

      await this.store.createTask(task);
    }
  }

  resolveOwner(onboardingCase, ownerRole) {
    switch (ownerRole) {
      case OwnerRole.COMMERCIAL:
        return onboardingCase.owners.commercial;
      case OwnerRole.IMPAT:
        return onboardingCase.owners.impat;
      case OwnerRole.OTC:
        return onboardingCase.owners.otc;
      case OwnerRole.OPS:
        return onboardingCase.owners.ops;
      case OwnerRole.BILLING:
        return onboardingCase.owners.billing;
      case OwnerRole.IT:
        return onboardingCase.owners.it;
      case OwnerRole.FINANCE:
        return onboardingCase.owners.finance;
      case OwnerRole.ONBOARDING_OWNER:
        return onboardingCase.owners.onboardingOwner;
      case OwnerRole.AUTOMATION:
        return "automation-bot";
      case OwnerRole.SSC:
        return "ssc";
      default:
        return "unassigned";
    }
  }
}
