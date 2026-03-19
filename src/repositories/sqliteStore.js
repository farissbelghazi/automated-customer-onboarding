import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createRecordId } from "../lib/ids.js";
import { nowIso } from "../lib/time.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function parseRow(row) {
  return row ? JSON.parse(row.data) : null;
}

export class SQLiteStore {
  constructor(filePath) {
    this.filePath = filePath;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new DatabaseSync(filePath);
    this.initialize();
  }

  initialize() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS checklist_submissions (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS issues (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data TEXT NOT NULL
      );
    `);

    const defaultMeta = {
      nextCaseSequence: "1",
      nextTaskSequence: "1",
      nextChecklistSequence: "1",
      nextIssueSequence: "1",
      nextEventSequence: "1",
      createdAt: nowIso(),
      updatedAt: nowIso()
    };

    const insertMeta = this.db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)");
    for (const [key, value] of Object.entries(defaultMeta)) {
      insertMeta.run(key, value);
    }
  }

  updateTimestamp() {
    this.db.prepare("UPDATE meta SET value = ? WHERE key = 'updatedAt'").run(nowIso());
  }

  async listCases() {
    const rows = this.db.prepare("SELECT data FROM cases ORDER BY id").all();
    return rows.map((row) => JSON.parse(row.data));
  }

  async getCase(caseId) {
    const caseRow = this.db.prepare("SELECT data FROM cases WHERE id = ?").get(caseId);
    if (!caseRow) {
      return null;
    }

    return {
      ...JSON.parse(caseRow.data),
      tasks: this.db.prepare("SELECT data FROM tasks WHERE case_id = ? ORDER BY id").all(caseId).map((row) => JSON.parse(row.data)),
      checklistSubmissions: this.db
        .prepare("SELECT data FROM checklist_submissions WHERE case_id = ? ORDER BY id")
        .all(caseId)
        .map((row) => JSON.parse(row.data)),
      issues: this.db.prepare("SELECT data FROM issues WHERE case_id = ? ORDER BY id").all(caseId).map((row) => JSON.parse(row.data)),
      events: this.db.prepare("SELECT data FROM events WHERE case_id = ? ORDER BY id").all(caseId).map((row) => JSON.parse(row.data))
    };
  }

  async createCase(onboardingCase) {
    this.db.prepare("INSERT INTO cases (id, data) VALUES (?, ?)").run(onboardingCase.id, JSON.stringify(onboardingCase));
    this.updateTimestamp();
    return clone(onboardingCase);
  }

  async updateCase(caseId, updater) {
    const current = parseRow(this.db.prepare("SELECT data FROM cases WHERE id = ?").get(caseId));
    if (!current) {
      throw new Error(`Case not found: ${caseId}`);
    }

    updater(current);
    this.db.prepare("UPDATE cases SET data = ? WHERE id = ?").run(JSON.stringify(current), caseId);
    this.updateTimestamp();
    return clone(current);
  }

  async createTask(task) {
    this.db.prepare("INSERT INTO tasks (id, case_id, data) VALUES (?, ?, ?)").run(task.id, task.caseId, JSON.stringify(task));
    this.updateTimestamp();
    return clone(task);
  }

  async updateTask(taskId, updater) {
    const row = this.db.prepare("SELECT data FROM tasks WHERE id = ?").get(taskId);
    const task = parseRow(row);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    updater(task);
    this.db.prepare("UPDATE tasks SET data = ? WHERE id = ?").run(JSON.stringify(task), taskId);
    this.updateTimestamp();
    return clone(task);
  }

  async listTasks(filter = {}) {
    let rows;
    if (filter.caseId) {
      rows = this.db.prepare("SELECT data FROM tasks WHERE case_id = ? ORDER BY id").all(filter.caseId);
    } else {
      rows = this.db.prepare("SELECT data FROM tasks ORDER BY id").all();
    }
    return rows.map((row) => JSON.parse(row.data));
  }

  async createChecklistSubmission(submission) {
    this.db
      .prepare("INSERT INTO checklist_submissions (id, case_id, data) VALUES (?, ?, ?)")
      .run(submission.id, submission.caseId, JSON.stringify(submission));
    this.updateTimestamp();
    return clone(submission);
  }

  async createIssue(issue) {
    this.db.prepare("INSERT INTO issues (id, case_id, data) VALUES (?, ?, ?)").run(issue.id, issue.caseId, JSON.stringify(issue));
    this.updateTimestamp();
    return clone(issue);
  }

  async createEvent(event) {
    this.db.prepare("INSERT INTO events (id, case_id, data) VALUES (?, ?, ?)").run(event.id, event.caseId, JSON.stringify(event));
    this.updateTimestamp();
    return clone(event);
  }

  async nextSequence(key) {
    this.db.exec("BEGIN");
    try {
      const row = this.db.prepare("SELECT value FROM meta WHERE key = ?").get(key);
      const currentValue = Number(row?.value ?? 1);
      this.db.prepare("UPDATE meta SET value = ? WHERE key = ?").run(String(currentValue + 1), key);
      this.updateTimestamp();
      this.db.exec("COMMIT");
      return currentValue;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  async nextId(prefix, key) {
    return createRecordId(prefix, await this.nextSequence(key));
  }
}
