import { createRecordId } from "../lib/ids.js";
import { nowIso } from "../lib/time.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export class PostgresStore {
  constructor(pool) {
    this.pool = pool;
  }

  static async create(pool) {
    const store = new PostgresStore(pool);
    await store.initialize();
    return store;
  }

  async initialize() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS checklist_submissions (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS issues (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        data JSONB NOT NULL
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

    for (const [key, value] of Object.entries(defaultMeta)) {
      await this.pool.query(
        "INSERT INTO meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
        [key, value]
      );
    }
  }

  async updateTimestamp(client = this.pool) {
    await client.query("UPDATE meta SET value = $1 WHERE key = 'updatedAt'", [nowIso()]);
  }

  normalizeRow(row) {
    return row ? row.data : null;
  }

  async listCases() {
    const { rows } = await this.pool.query("SELECT data FROM cases ORDER BY id");
    return rows.map((row) => row.data);
  }

  async getCase(caseId) {
    const caseResult = await this.pool.query("SELECT data FROM cases WHERE id = $1", [caseId]);
    const onboardingCase = this.normalizeRow(caseResult.rows[0]);
    if (!onboardingCase) {
      return null;
    }

    const [tasks, checklistSubmissions, issues, events] = await Promise.all([
      this.pool.query("SELECT data FROM tasks WHERE case_id = $1 ORDER BY id", [caseId]),
      this.pool.query("SELECT data FROM checklist_submissions WHERE case_id = $1 ORDER BY id", [caseId]),
      this.pool.query("SELECT data FROM issues WHERE case_id = $1 ORDER BY id", [caseId]),
      this.pool.query("SELECT data FROM events WHERE case_id = $1 ORDER BY id", [caseId])
    ]);

    return {
      ...clone(onboardingCase),
      tasks: tasks.rows.map((row) => row.data),
      checklistSubmissions: checklistSubmissions.rows.map((row) => row.data),
      issues: issues.rows.map((row) => row.data),
      events: events.rows.map((row) => row.data)
    };
  }

  async createCase(onboardingCase) {
    await this.pool.query("INSERT INTO cases (id, data) VALUES ($1, $2)", [onboardingCase.id, onboardingCase]);
    await this.updateTimestamp();
    return clone(onboardingCase);
  }

  async updateCase(caseId, updater) {
    const current = await this.getCase(caseId);
    if (!current) {
      throw new Error(`Case not found: ${caseId}`);
    }

    updater(current);
    const { tasks, checklistSubmissions, issues, events, ...caseOnly } = current;
    await this.pool.query("UPDATE cases SET data = $1 WHERE id = $2", [caseOnly, caseId]);
    await this.updateTimestamp();
    return clone(caseOnly);
  }

  async createTask(task) {
    await this.pool.query("INSERT INTO tasks (id, case_id, data) VALUES ($1, $2, $3)", [task.id, task.caseId, task]);
    await this.updateTimestamp();
    return clone(task);
  }

  async updateTask(taskId, updater) {
    const { rows } = await this.pool.query("SELECT data FROM tasks WHERE id = $1", [taskId]);
    const task = this.normalizeRow(rows[0]);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    updater(task);
    await this.pool.query("UPDATE tasks SET data = $1 WHERE id = $2", [task, taskId]);
    await this.updateTimestamp();
    return clone(task);
  }

  async listTasks(filter = {}) {
    const query = filter.caseId
      ? { text: "SELECT data FROM tasks WHERE case_id = $1 ORDER BY id", values: [filter.caseId] }
      : { text: "SELECT data FROM tasks ORDER BY id", values: [] };
    const { rows } = await this.pool.query(query);
    return rows.map((row) => row.data);
  }

  async createChecklistSubmission(submission) {
    await this.pool.query("INSERT INTO checklist_submissions (id, case_id, data) VALUES ($1, $2, $3)", [
      submission.id,
      submission.caseId,
      submission
    ]);
    await this.updateTimestamp();
    return clone(submission);
  }

  async createIssue(issue) {
    await this.pool.query("INSERT INTO issues (id, case_id, data) VALUES ($1, $2, $3)", [issue.id, issue.caseId, issue]);
    await this.updateTimestamp();
    return clone(issue);
  }

  async createEvent(event) {
    await this.pool.query("INSERT INTO events (id, case_id, data) VALUES ($1, $2, $3)", [event.id, event.caseId, event]);
    await this.updateTimestamp();
    return clone(event);
  }

  async nextSequence(key) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query("SELECT value FROM meta WHERE key = $1 FOR UPDATE", [key]);
      const currentValue = Number(rows[0]?.value ?? 1);
      await client.query("UPDATE meta SET value = $1 WHERE key = $2", [String(currentValue + 1), key]);
      await this.updateTimestamp(client);
      await client.query("COMMIT");
      return currentValue;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async nextId(prefix, key) {
    return createRecordId(prefix, await this.nextSequence(key));
  }
}
