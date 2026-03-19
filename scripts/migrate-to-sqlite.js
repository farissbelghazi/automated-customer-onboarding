import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileStore } from "../src/repositories/fileStore.js";
import { SQLiteStore } from "../src/repositories/sqliteStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, "..");

const sourcePath = process.env.FILE_STORE_PATH ?? path.join(projectRoot, "data", "store.json");
const targetPath = process.env.SQLITE_PATH ?? path.join(projectRoot, "data", "onboarding.db");

const source = new FileStore(sourcePath);
const target = new SQLiteStore(targetPath);

const cases = await source.listCases();
for (const onboardingCase of cases) {
  if (!await target.getCase(onboardingCase.id)) {
    await target.createCase(onboardingCase);
  }
}

for (const task of await source.listTasks()) {
  try {
    await target.createTask(task);
  } catch {}
}

const raw = source.read();
for (const submission of raw.checklistSubmissions) {
  try {
    await target.createChecklistSubmission(submission);
  } catch {}
}
for (const issue of raw.issues) {
  try {
    await target.createIssue(issue);
  } catch {}
}
for (const event of raw.events) {
  try {
    await target.createEvent(event);
  } catch {}
}

const metaKeys = [
  "nextCaseSequence",
  "nextTaskSequence",
  "nextChecklistSequence",
  "nextIssueSequence",
  "nextEventSequence"
];

for (const key of metaKeys) {
  target.db.prepare("UPDATE meta SET value = ? WHERE key = ?").run(String(raw.meta[key]), key);
}

console.log(`Migration completed from ${sourcePath} to ${targetPath}`);
