import fs from "node:fs";
import path from "node:path";
import { createRecordId } from "../lib/ids.js";
import { nowIso } from "../lib/time.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export class FileStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.ensureStore();
  }

  ensureStore() {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });

    if (!fs.existsSync(this.filePath)) {
      this.write({
        meta: {
          nextCaseSequence: 1,
          nextTaskSequence: 1,
          nextChecklistSequence: 1,
          nextIssueSequence: 1,
          nextEventSequence: 1,
          createdAt: nowIso(),
          updatedAt: nowIso()
        },
        cases: [],
        tasks: [],
        checklistSubmissions: [],
        issues: [],
        events: []
      });
    }
  }

  read() {
    return JSON.parse(fs.readFileSync(this.filePath, "utf8"));
  }

  write(data) {
    data.meta.updatedAt = nowIso();
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  transaction(mutator) {
    const data = this.read();
    const result = mutator(data);
    this.write(data);
    return clone(result);
  }

  async listCases() {
    return this.read().cases;
  }

  async getCase(caseId) {
    const data = this.read();
    const onboardingCase = data.cases.find((item) => item.id === caseId);
    if (!onboardingCase) {
      return null;
    }

    return {
      ...clone(onboardingCase),
      tasks: clone(data.tasks.filter((task) => task.caseId === caseId)),
      checklistSubmissions: clone(data.checklistSubmissions.filter((item) => item.caseId === caseId)),
      issues: clone(data.issues.filter((item) => item.caseId === caseId)),
      events: clone(data.events.filter((item) => item.caseId === caseId))
    };
  }

  async createCase(onboardingCase) {
    return this.transaction((data) => {
      data.cases.push(onboardingCase);
      return onboardingCase;
    });
  }

  async updateCase(caseId, updater) {
    return this.transaction((data) => {
      const onboardingCase = data.cases.find((item) => item.id === caseId);
      if (!onboardingCase) {
        throw new Error(`Case not found: ${caseId}`);
      }

      updater(onboardingCase, data);
      return onboardingCase;
    });
  }

  async createTask(task) {
    return this.transaction((data) => {
      data.tasks.push(task);
      return task;
    });
  }

  async updateTask(taskId, updater) {
    return this.transaction((data) => {
      const task = data.tasks.find((item) => item.id === taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      updater(task, data);
      return task;
    });
  }

  async listTasks(filter = {}) {
    const data = this.read();
    return data.tasks.filter((task) => {
      if (filter.caseId && task.caseId !== filter.caseId) {
        return false;
      }

      return true;
    });
  }

  async createChecklistSubmission(submission) {
    return this.transaction((data) => {
      data.checklistSubmissions.push(submission);
      return submission;
    });
  }

  async createIssue(issue) {
    return this.transaction((data) => {
      data.issues.push(issue);
      return issue;
    });
  }

  async createEvent(event) {
    return this.transaction((data) => {
      data.events.push(event);
      return event;
    });
  }

  async nextSequence(key) {
    return this.transaction((data) => {
      const currentValue = data.meta[key];
      data.meta[key] += 1;
      return currentValue;
    });
  }

  async nextId(prefix, key) {
    return createRecordId(prefix, await this.nextSequence(key));
  }
}
