import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStore } from "./config/store.js";
import { WorkflowEngine } from "./services/workflowEngine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "..", "public");
const webhookSecret = process.env.WEBHOOK_SHARED_SECRET ?? "";

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(payload, null, 2));
}

function sendFile(response, filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);
    response.writeHead(200, { "Content-Type": contentTypes[ext] ?? "application/octet-stream" });
    response.end(content);
  } catch {
    notFound(response);
  }
}

function notFound(response) {
  sendJson(response, 404, { error: "Not found" });
}

function isAuthorizedWebhook(request) {
  if (!webhookSecret) {
    return true;
  }
  const provided = request.headers["x-webhook-secret"];
  return typeof provided === "string" && provided === webhookSecret;
}

function getBaseUrl(request) {
  if (process.env.APP_BASE_URL) {
    return process.env.APP_BASE_URL.replace(/\/+$/, "");
  }

  if (process.env.RENDER_EXTERNAL_URL) {
    return process.env.RENDER_EXTERNAL_URL.replace(/\/+$/, "");
  }

  const forwardedProtocol = request.headers["x-forwarded-proto"];
  const protocol =
    typeof forwardedProtocol === "string"
      ? forwardedProtocol.split(",")[0].trim()
      : request.socket.encrypted
        ? "https"
        : "http";
  const host = request.headers.host ?? `localhost:${process.env.PORT ?? 3000}`;
  return `${protocol}://${host}`;
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}

export async function createAppServer() {
  const store = await createStore();
  const workflow = new WorkflowEngine(store);

  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      const pathParts = url.pathname.split("/").filter(Boolean);

      if (request.method === "GET" && url.pathname === "/api/health") {
        sendJson(response, 200, { ok: true });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/cases") {
        sendJson(response, 200, { cases: await store.listCases() });
        return;
      }

      if (request.method === "GET" && pathParts[0] === "api" && pathParts[1] === "cases" && pathParts[2]) {
        const onboardingCase = await store.getCase(pathParts[2]);
        if (!onboardingCase) {
          notFound(response);
          return;
        }

        sendJson(response, 200, onboardingCase);
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/tasks") {
        sendJson(response, 200, { tasks: await store.listTasks({ caseId: url.searchParams.get("caseId") }) });
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/integrations/config") {
        const webhookPath = "/api/integrations/outlook/ssc-email";
        sendJson(response, 200, {
          provider: "outlook-power-automate",
          appBaseUrl: getBaseUrl(request),
          webhookPath,
          webhookUrl: `${getBaseUrl(request)}${webhookPath}`,
          sharepointCreatePath: "/api/integrations/sharepoint/customer-item",
          sharepointCreateUrl: `${getBaseUrl(request)}/api/integrations/sharepoint/customer-item`,
          secretConfigured: Boolean(webhookSecret),
          payloadExample: {
            subject: "Customer created",
            body: "Customer Name: Atlas Retail\nCustomer Code: ATL-001\nTarget Go-Live Date: 2026-04-15",
            from: "ssc@company.com",
            receivedAt: "2026-03-14T09:00:00.000Z"
          },
          sharepointPayloadExample: {
            customerName: "Atlas Retail",
            customerCode: "ATL-001",
            targetGoLiveDate: "2026-04-15T00:00:00.000Z",
            owners: {
              onboardingOwner: "Fatima",
              commercial: "Salma",
              ops: "Karim",
              billing: "Rania"
            },
            sharepoint: {
              itemId: "184",
              listId: "customer-onboarding-list",
              siteUrl: "https://company.sharepoint.com/sites/onboarding",
              itemUrl: "https://company.sharepoint.com/sites/onboarding/Lists/Customers/DispForm.aspx?ID=184"
            }
          }
        });
        return;
      }

      if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
        sendFile(response, path.join(publicDir, "index.html"));
        return;
      }

      if (
        request.method === "GET" &&
        ["/styles.css", "/app.js", "/manifest.json", "/service-worker.js"].includes(url.pathname)
      ) {
        sendFile(response, path.join(publicDir, url.pathname.slice(1)));
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/cases/ssc-confirmation") {
        const payload = await readJson(request);
        const onboardingCase = await workflow.createCaseFromSscConfirmation(payload);
        sendJson(response, 201, onboardingCase);
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/integrations/outlook/ssc-email") {
        if (!isAuthorizedWebhook(request)) {
          sendJson(response, 401, { error: "Unauthorized webhook request" });
          return;
        }

        const payload = await readJson(request);
        const onboardingCase = await workflow.createCaseFromInboundEmail(payload);
        sendJson(response, 201, onboardingCase);
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/integrations/sharepoint/customer-item") {
        if (!isAuthorizedWebhook(request)) {
          sendJson(response, 401, { error: "Unauthorized webhook request" });
          return;
        }

        const payload = await readJson(request);
        const onboardingCase = await workflow.createCaseFromStructuredIntegration(payload, "sharepoint");
        sendJson(response, 201, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "integrations" &&
        pathParts[4] === "sharepoint-sync"
      ) {
        if (!isAuthorizedWebhook(request)) {
          sendJson(response, 401, { error: "Unauthorized webhook request" });
          return;
        }

        const payload = await readJson(request);
        const onboardingCase = await workflow.syncExternalCaseData(pathParts[2], payload, "sharepoint");
        sendJson(response, 200, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "checklist"
      ) {
        const payload = await readJson(request);
        const onboardingCase = await workflow.submitChecklist(pathParts[2], payload);
        sendJson(response, 200, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "customer-approval"
      ) {
        const payload = await readJson(request);
        const onboardingCase = await workflow.approveCustomerPack(pathParts[2], payload);
        sendJson(response, 200, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "go-live"
      ) {
        const onboardingCase = await workflow.startGoLive(pathParts[2]);
        sendJson(response, 200, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "issues"
      ) {
        const payload = await readJson(request);
        const onboardingCase = await workflow.createIssue(pathParts[2], payload);
        sendJson(response, 201, onboardingCase);
        return;
      }

      if (
        request.method === "POST" &&
        pathParts[0] === "api" &&
        pathParts[1] === "cases" &&
        pathParts[2] &&
        pathParts[3] === "close"
      ) {
        const payload = await readJson(request);
        const onboardingCase = await workflow.closeCase(pathParts[2], payload);
        sendJson(response, 200, onboardingCase);
        return;
      }

      if (request.method === "PATCH" && pathParts[0] === "api" && pathParts[1] === "tasks" && pathParts[2]) {
        const payload = await readJson(request);
        const onboardingCase = await workflow.updateTaskStatus(pathParts[2], payload);
        sendJson(response, 200, onboardingCase);
        return;
      }

      notFound(response);
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
  });
}

export async function startServer(port = Number(process.env.PORT ?? 3000)) {
  const server = await createAppServer();
  server.listen(port, () => {
    console.log(`Automated Customer Onboarding API listening on http://localhost:${port}`);
  });
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await startServer();
}
