const PHASES = [
  "CHECKLIST",
  "VERIFICATION",
  "BLUEPRINT",
  "TARIFFS_BILLING",
  "IMPLEMENTATION",
  "CUSTOMER_PACK",
  "GO_LIVE",
  "STABILIZATION",
  "CLOSURE"
];

const state = {
  view: "overview",
  cases: [],
  currentCase: null,
  integrationConfig: null,
  deferredInstallPrompt: null,
  sorts: {
    cases: { column: "customerName", direction: "asc" },
    events: { column: "at", direction: "desc" }
  }
};

const elements = {
  navOverviewBtn: document.getElementById("navOverviewBtn"),
  navCreateBtn: document.getElementById("navCreateBtn"),
  navCurrentCaseBtn: document.getElementById("navCurrentCaseBtn"),
  navInboxBtn: document.getElementById("navInboxBtn"),
  overviewView: document.getElementById("overviewView"),
  createView: document.getElementById("createView"),
  caseView: document.getElementById("caseView"),
  inboxView: document.getElementById("inboxView"),
  statusBanner: document.getElementById("statusBanner"),
  installAppBtn: document.getElementById("installAppBtn"),
  installAppBtnSecondary: document.getElementById("installAppBtnSecondary"),
  newCaseBtn: document.getElementById("newCaseBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  caseFilterSearch: document.getElementById("caseFilterSearch"),
  caseFilterStatus: document.getElementById("caseFilterStatus"),
  caseFilterHealth: document.getElementById("caseFilterHealth"),
  caseOverviewBody: document.getElementById("caseOverviewBody"),
  metricTotalCases: document.getElementById("metricTotalCases"),
  metricInProgress: document.getElementById("metricInProgress"),
  statusRecapBar: document.getElementById("statusRecapBar"),
  statusRecapLegend: document.getElementById("statusRecapLegend"),
  healthRecap: document.getElementById("healthRecap"),
  metricAvgProgress: document.getElementById("metricAvgProgress"),
  metricReadyForGoLive: document.getElementById("metricReadyForGoLive"),
  gateRecap: document.getElementById("gateRecap"),
  phaseRecap: document.getElementById("phaseRecap"),
  deliveryRecap: document.getElementById("deliveryRecap"),
  createCaseForm: document.getElementById("createCaseForm"),
  cancelCreateBtn: document.getElementById("cancelCreateBtn"),
  backToOverviewBtn: document.getElementById("backToOverviewBtn"),
  caseWorkspaceTitle: document.getElementById("caseWorkspaceTitle"),
  caseWorkspaceSubtitle: document.getElementById("caseWorkspaceSubtitle"),
  workspaceStatusPill: document.getElementById("workspaceStatusPill"),
  workspaceHealthPill: document.getElementById("workspaceHealthPill"),
  workspaceCurrentPhases: document.getElementById("workspaceCurrentPhases"),
  workspaceProgressBar: document.getElementById("workspaceProgressBar"),
  workspacePhaseTrack: document.getElementById("workspacePhaseTrack"),
  workspaceDueDate: document.getElementById("workspaceDueDate"),
  caseDetailsCard: document.getElementById("caseDetailsCard"),
  checklistForm: document.getElementById("checklistForm"),
  approveBtn: document.getElementById("approveBtn"),
  approveHint: document.getElementById("approveHint"),
  goLiveBtn: document.getElementById("goLiveBtn"),
  goLiveHint: document.getElementById("goLiveHint"),
  issueForm: document.getElementById("issueForm"),
  issueSubmitBtn: document.getElementById("issueSubmitBtn"),
  taskFilterText: document.getElementById("taskFilterText"),
  taskFilterStatus: document.getElementById("taskFilterStatus"),
  phaseBoard: document.getElementById("phaseBoard"),
  eventFilterType: document.getElementById("eventFilterType"),
  eventFilterDetail: document.getElementById("eventFilterDetail"),
  eventList: document.getElementById("eventList"),
  integrationStatusPill: document.getElementById("integrationStatusPill"),
  integrationWebhookUrl: document.getElementById("integrationWebhookUrl"),
  integrationSharepointUrl: document.getElementById("integrationSharepointUrl"),
  integrationWebhookHint: document.getElementById("integrationWebhookHint"),
  integrationSecretState: document.getElementById("integrationSecretState"),
  integrationPayloadExample: document.getElementById("integrationPayloadExample"),
  integrationSharepointPayloadExample: document.getElementById("integrationSharepointPayloadExample"),
  copyWebhookBtn: document.getElementById("copyWebhookBtn")
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

function setBanner(text, isError = false) {
  elements.statusBanner.lastElementChild.textContent = text;
  elements.statusBanner.style.borderColor = isError ? "#f15b67" : "#d9dfe7";
}

function safeText(value, fallback = "") {
  return typeof value === "string" ? value : value == null ? fallback : String(value);
}

function formatDate(value) {
  if (!value) {
    return "n/a";
  }
  return new Date(value).toLocaleDateString();
}

function compareValues(left, right, direction = "asc") {
  const leftValue = left ?? "";
  const rightValue = right ?? "";
  if (!Number.isNaN(Date.parse(leftValue)) && !Number.isNaN(Date.parse(rightValue))) {
    const diff = new Date(leftValue) - new Date(rightValue);
    return direction === "asc" ? diff : -diff;
  }
  return direction === "asc"
    ? String(leftValue).localeCompare(String(rightValue))
    : String(rightValue).localeCompare(String(leftValue));
}

function pillClass(type, value) {
  if (type === "health") {
    if (value === "Running Late") return "pill pill-danger";
    if (value === "Monitoring") return "pill pill-warning";
    if (value === "Ahead of Plan") return "pill pill-success";
    return "pill pill-neutral";
  }
  if (value === "GO_LIVE_MONITORING" || value === "READY_FOR_GO_LIVE" || value === "DONE") return "pill pill-success";
  if (value === "CUSTOMER_DATA_VERIFICATION" || value === "INTERNAL_IMPLEMENTATION" || value === "IN_PROGRESS") {
    return "pill pill-warning";
  }
  if (value === "BLOCKED" || value === "RED") return "pill pill-danger";
  return "pill pill-neutral";
}

function renderProgressBar(percent) {
  return `<div class="progress-cell"><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><span>${percent}%</span></div>`;
}

function renderPhaseTrack(doneCount, total = PHASES.length) {
  let html = '<div class="phase-track">';
  for (let index = 0; index < total; index += 1) {
    html += `<span class="phase-segment${index < doneCount ? " done" : ""}"></span>`;
  }
  html += "</div>";
  return html;
}

function inferCaseHealth(onboardingCase, progressPercent) {
  if (onboardingCase.riskLevel === "RED") return "Running Late";
  if (!onboardingCase.targetGoLiveDate) return progressPercent >= 75 ? "On Track" : "Monitoring";
  const dueDate = new Date(onboardingCase.targetGoLiveDate);
  const today = new Date();
  const days = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
  if (days < 0 && progressPercent < 100) return "Running Late";
  if (days <= 7 && progressPercent < 70) return "Running Late";
  if (progressPercent >= 75) return "Ahead of Plan";
  return "On Track";
}

function getCaseOverview(onboardingCase) {
  const tasks = onboardingCase.tasks || [];
  const total = tasks.length || 1;
  const done = tasks.filter((task) => task.status === "DONE").length;
  const progressPercent = Math.round((done / total) * 100);
  const openPhases = PHASES.filter((phase) => tasks.some((task) => task.phase === phase && task.status !== "DONE"));
  const currentPhase = openPhases.length ? openPhases.slice(0, 2) : ["Completed"];
  const donePhases = PHASES.filter((phase) => {
    const phaseTasks = tasks.filter((task) => task.phase === phase && task.gateTask);
    return phaseTasks.length > 0 && phaseTasks.every((task) => task.status === "DONE");
  }).length;
  return {
    currentPhase,
    progressPercent,
    donePhases,
    phaseProgress: `${donePhases}/${PHASES.length}`,
    inferredProgress: inferCaseHealth(onboardingCase, progressPercent)
  };
}

function switchView(viewName) {
  state.view = viewName;
  elements.overviewView.classList.toggle("hidden", viewName !== "overview");
  elements.createView.classList.toggle("hidden", viewName !== "create");
  elements.caseView.classList.toggle("hidden", viewName !== "case");
  elements.inboxView.classList.toggle("hidden", viewName !== "inbox");
  elements.navOverviewBtn.classList.toggle("nav-item-active", viewName === "overview");
  elements.navCreateBtn.classList.toggle("nav-item-active", viewName === "create");
  elements.navCurrentCaseBtn.classList.toggle("nav-item-active", viewName === "case");
  elements.navInboxBtn.classList.toggle("nav-item-active", viewName === "inbox");
}

function setInstallButtonsVisible(visible) {
  [elements.installAppBtn, elements.installAppBtnSecondary].forEach((button) => {
    button.classList.toggle("hidden", !visible);
  });
}

function formatJson(value) {
  return JSON.stringify(value, null, 2);
}

function renderIntegrationPanel() {
  const config = state.integrationConfig;
  if (!config) {
    elements.integrationStatusPill.className = "pill pill-neutral";
    elements.integrationStatusPill.textContent = "Unavailable";
    elements.integrationWebhookUrl.textContent = "Could not load webhook details";
    elements.integrationSharepointUrl.textContent = "Could not load SharePoint details";
    elements.integrationSecretState.textContent = "Unknown";
    elements.integrationPayloadExample.textContent = "";
    elements.integrationSharepointPayloadExample.textContent = "";
    return;
  }

  elements.integrationStatusPill.className = config.secretConfigured ? "pill pill-success" : "pill pill-warning";
  elements.integrationStatusPill.textContent = config.secretConfigured ? "Protected" : "Needs secret";
  elements.integrationWebhookUrl.textContent = config.webhookUrl;
  elements.integrationSharepointUrl.textContent = config.sharepointCreateUrl;
  elements.integrationWebhookHint.textContent = config.secretConfigured
    ? "Power Automate should include the x-webhook-secret header."
    : "Set WEBHOOK_SHARED_SECRET before exposing this endpoint publicly.";
  elements.integrationSecretState.textContent = config.secretConfigured
    ? "Configured"
    : "Not configured yet";
  elements.integrationPayloadExample.textContent = formatJson(config.payloadExample);
  elements.integrationSharepointPayloadExample.textContent = formatJson(config.sharepointPayloadExample);
}

function updateStatusFilterOptions() {
  const statuses = [...new Set(state.cases.map((item) => item.status))].sort();
  const current = elements.caseFilterStatus.value;
  elements.caseFilterStatus.innerHTML = '<option value="">All</option>' + statuses.map((status) => `<option value="${status}">${status}</option>`).join("");
  elements.caseFilterStatus.value = statuses.includes(current) ? current : "";
}

function getFilteredCases() {
  const search = elements.caseFilterSearch.value.trim().toLowerCase();
  const status = elements.caseFilterStatus.value;
  const health = elements.caseFilterHealth.value;
  const { column, direction } = state.sorts.cases;

  return [...state.cases]
    .filter((onboardingCase) => {
      const overview = getCaseOverview(onboardingCase);
      const customerName = safeText(onboardingCase.customerName).toLowerCase();
      const caseId = safeText(onboardingCase.id).toLowerCase();
      const matchesSearch = !search || customerName.includes(search) || caseId.includes(search);
      const matchesStatus = !status || onboardingCase.status === status;
      const matchesHealth = !health || overview.inferredProgress === health;
      return matchesSearch && matchesStatus && matchesHealth;
    })
    .sort((left, right) => {
      const leftOverview = getCaseOverview(left);
      const rightOverview = getCaseOverview(right);
      const leftValue = column in leftOverview ? leftOverview[column] : left[column];
      const rightValue = column in rightOverview ? rightOverview[column] : right[column];
      return compareValues(leftValue, rightValue, direction);
    });
}

function renderOverviewMetrics() {
  const totalCases = state.cases.length;
  const enriched = state.cases.map((onboardingCase) => ({ ...onboardingCase, overview: getCaseOverview(onboardingCase) }));
  elements.metricTotalCases.textContent = String(totalCases);
  elements.metricInProgress.textContent = `${enriched.filter((item) => item.status !== "CLOSE" && item.status !== "BAU").length} active cases`;
  const avgProgress = totalCases === 0 ? 0 : Math.round(enriched.reduce((sum, item) => sum + item.overview.progressPercent, 0) / totalCases);
  elements.metricAvgProgress.textContent = `${avgProgress}%`;
  elements.metricReadyForGoLive.textContent = `${enriched.filter((item) => item.status === "READY_FOR_GO_LIVE").length} ready for go-live`;

  const statusCounts = new Map();
  for (const item of enriched) {
    statusCounts.set(item.status, (statusCounts.get(item.status) || 0) + 1);
  }
  const colors = ["#72c472", "#6aa8ff", "#f4b400", "#f15b67", "#8f7cf7", "#56c2d6", "#b7bec9"];
  elements.statusRecapBar.innerHTML = "";
  elements.statusRecapLegend.innerHTML = "";
  [...statusCounts.entries()].forEach(([status, count], index) => {
    const width = totalCases === 0 ? 0 : (count / totalCases) * 100;
    const segment = document.createElement("span");
    segment.className = "recap-bar-segment";
    segment.style.width = `${width}%`;
    segment.style.background = colors[index % colors.length];
    elements.statusRecapBar.appendChild(segment);

    const legend = document.createElement("span");
    legend.className = "legend-pill";
    legend.textContent = `${status} (${count})`;
    elements.statusRecapLegend.appendChild(legend);
  });

  const healthLabels = ["Running Late", "Monitoring", "On Track", "Ahead of Plan"];
  elements.healthRecap.innerHTML = "";
  for (const label of healthLabels) {
    const count = enriched.filter((item) => item.overview.inferredProgress === label).length;
    const pill = document.createElement("span");
    pill.className = `health-pill ${pillClass("health", label)}`;
    pill.textContent = `${label}: ${count}`;
    elements.healthRecap.appendChild(pill);
  }

  renderGateRecap(enriched);
  renderPhaseRecap(enriched);
  renderDeliveryRecap(enriched);
}

function renderGateRecap(enrichedCases) {
  const totalCases = enrichedCases.length || 1;
  const rows = [
    ["Gate 1", enrichedCases.filter((item) => item.gates.checklistReceived).length],
    ["Gate 2", enrichedCases.filter((item) => item.gates.dataVerified).length],
    ["Gate 3", enrichedCases.filter((item) => item.gates.internalComplete).length],
    ["Gate 4", enrichedCases.filter((item) => item.gates.customerApproved).length]
  ];
  elements.gateRecap.innerHTML = rows.map(([label, count]) => {
    const percent = Math.round((count / totalCases) * 100);
    return `<div class="kpi-row"><span>${label}</span><div class="mini-track"><div class="mini-fill" style="width:${percent}%"></div></div><strong>${count}</strong></div>`;
  }).join("");
}

function renderPhaseRecap(enrichedCases) {
  const counts = new Map(PHASES.map((phase) => [phase, 0]));
  for (const item of enrichedCases) {
    const currentPhases = item.overview.currentPhase.filter((phase) => phase !== "Completed");
    for (const phase of currentPhases) {
      counts.set(phase, (counts.get(phase) || 0) + 1);
    }
  }
  const totalCases = enrichedCases.length || 1;
  elements.phaseRecap.innerHTML = [...counts.entries()]
    .filter(([, count]) => count > 0)
    .map(([phase, count]) => {
      const percent = Math.round((count / totalCases) * 100);
      return `<div class="kpi-row"><span>${phase}</span><div class="mini-track"><div class="mini-fill" style="width:${percent}%"></div></div><strong>${count}</strong></div>`;
    })
    .join("") || '<div class="muted">No active phases yet.</div>';
}

function renderDeliveryRecap(enrichedCases) {
  const totalCases = enrichedCases.length || 1;
  const late = enrichedCases.filter((item) => item.overview.inferredProgress === "Running Late").length;
  const ready = enrichedCases.filter((item) => item.status === "READY_FOR_GO_LIVE").length;
  const monitoring = enrichedCases.filter((item) => item.status === "GO_LIVE_MONITORING").length;
  const avg = Math.round(enrichedCases.reduce((sum, item) => sum + item.overview.progressPercent, 0) / totalCases);

  elements.deliveryRecap.innerHTML = `
    <div class="delivery-card"><span class="muted">Average Progress</span><strong>${avg}%</strong><span>${totalCases} total cases</span></div>
    <div class="delivery-card"><span class="muted">Running Late</span><strong>${late}</strong><span>${ready} ready for go-live</span></div>
    <div class="delivery-card"><span class="muted">Go-Live Monitoring</span><strong>${monitoring}</strong><span>${totalCases - monitoring} not in monitoring</span></div>
    <div class="delivery-card"><span class="muted">Customer Approved</span><strong>${enrichedCases.filter((item) => item.gates.customerApproved).length}</strong><span>Gate 4 complete</span></div>
  `;
}

function renderCaseOverviewTable() {
  const cases = getFilteredCases();
  elements.caseOverviewBody.innerHTML = "";
  if (cases.length === 0) {
    elements.caseOverviewBody.innerHTML = '<tr><td colspan="7">No cases found.</td></tr>';
    return;
  }

  for (const onboardingCase of cases) {
    const overview = getCaseOverview(onboardingCase);
    const row = document.createElement("tr");
    row.className = state.currentCase?.id === onboardingCase.id ? "selected-row" : "";
    row.innerHTML = `
      <td><div class="case-name-cell"><strong>${onboardingCase.customerName}</strong><span class="case-id">${onboardingCase.id}</span></div></td>
      <td><span class="${pillClass("status", onboardingCase.status)}">${onboardingCase.status}</span></td>
      <td>${overview.currentPhase.map((phase) => `<span class="phase-badge">${phase}</span>`).join("")}</td>
      <td>${renderProgressBar(overview.progressPercent)}</td>
      <td>${renderPhaseTrack(overview.donePhases)}</td>
      <td>${formatDate(onboardingCase.targetGoLiveDate)}</td>
      <td><span class="${pillClass("health", overview.inferredProgress)}">${overview.inferredProgress}</span></td>
    `;
    row.addEventListener("click", () => openCase(onboardingCase.id));
    elements.caseOverviewBody.appendChild(row);
  }
}

function getFilteredTasks(tasks) {
  const search = elements.taskFilterText.value.trim().toLowerCase();
  const status = elements.taskFilterStatus.value;
  return tasks.filter((task) => {
    const title = safeText(task.title).toLowerCase();
    const owner = safeText(task.owner).toLowerCase();
    const matchesSearch = !search || title.includes(search) || owner.includes(search);
    const matchesStatus = !status || task.status === status;
    return matchesSearch && matchesStatus;
  });
}

function updateActionState(onboardingCase) {
  const canApprove = onboardingCase.gates.internalComplete && !onboardingCase.gates.customerApproved;
  const canGoLive = onboardingCase.gates.customerApproved && onboardingCase.status !== "GO_LIVE_MONITORING";
  elements.approveBtn.disabled = !canApprove;
  elements.goLiveBtn.disabled = !canGoLive;
  elements.issueSubmitBtn.disabled = false;
  elements.approveHint.textContent = onboardingCase.gates.customerApproved ? "This case is already customer-approved." : onboardingCase.gates.internalComplete ? "Ready for customer approval." : "Complete Gate 3 internal tasks before approval.";
  elements.goLiveHint.textContent = onboardingCase.status === "GO_LIVE_MONITORING" ? "Go-live monitoring is already active." : onboardingCase.gates.customerApproved ? "Ready to activate first-shipment monitoring." : "Approve the customer pack before go-live.";
}

function renderPhaseBoard(onboardingCase) {
  const filteredTasks = getFilteredTasks(onboardingCase.tasks || []);
  elements.phaseBoard.innerHTML = "";

  for (const phase of PHASES) {
    const allPhaseTasks = (onboardingCase.tasks || []).filter((task) => task.phase === phase);
    const phaseTasks = filteredTasks.filter((task) => task.phase === phase);
    const doneCount = allPhaseTasks.filter((task) => task.status === "DONE").length;

    const column = document.createElement("section");
    column.className = "phase-column";
    const completionPercent = allPhaseTasks.length ? Math.round((doneCount / allPhaseTasks.length) * 100) : 0;
    column.innerHTML = `
      <div class="phase-column-header">
        <div class="phase-column-header-top">
          <div>
            <h3>${phase}</h3>
            <p>${doneCount}/${allPhaseTasks.length || 0} complete</p>
          </div>
          <button class="phase-toggle" type="button">Collapse</button>
        </div>
        <div class="phase-column-header-meta">
          <span>${completionPercent}% complete</span>
          <div class="phase-mini-track"><div class="phase-mini-fill" style="width:${completionPercent}%"></div></div>
        </div>
      </div>
      <div class="phase-column-body"></div>
    `;
    const body = column.querySelector(".phase-column-body");
    const toggle = column.querySelector(".phase-toggle");
    toggle.addEventListener("click", () => {
      column.classList.toggle("collapsed");
      toggle.textContent = column.classList.contains("collapsed") ? "Expand" : "Collapse";
    });

    if (phaseTasks.length === 0) {
      body.innerHTML = '<div class="empty-task">No tasks visible for this phase.</div>';
    } else {
      for (const task of phaseTasks) {
        const card = document.createElement("article");
        card.className = "task-card";
        card.innerHTML = `
          <div class="task-card-title">${task.title}</div>
          <div class="task-card-meta">${task.owner} - due ${formatDate(task.dueDate)}</div>
          <div class="task-card-footer">
            <span class="phase-chip">${task.gateTask ? "Gate task" : "Support task"}</span>
            <select class="task-select">
              <option value="NOT_STARTED">NOT_STARTED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="BLOCKED">BLOCKED</option>
              <option value="DONE">DONE</option>
            </select>
          </div>
        `;
        const select = card.querySelector("select");
        select.value = task.status;
        select.addEventListener("change", async () => {
          try {
            await api(`/api/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ status: select.value }) });
            await openCase(onboardingCase.id, false);
            setBanner(`Updated task in ${phase}`);
          } catch (error) {
            setBanner(error.message, true);
          }
        });
        body.appendChild(card);
      }
    }
    elements.phaseBoard.appendChild(column);
  }
}

function getFilteredEvents(events) {
  const type = elements.eventFilterType.value.trim().toLowerCase();
  const detail = elements.eventFilterDetail.value.trim().toLowerCase();
  const { column, direction } = state.sorts.events;
  return [...events]
    .filter((event) => {
      const matchesType = !type || safeText(event.type).toLowerCase().includes(type);
      const matchesDetail = !detail || safeText(event.detail).toLowerCase().includes(detail);
      return matchesType && matchesDetail;
    })
    .sort((left, right) => compareValues(left[column], right[column], direction));
}

function renderEvents(events) {
  const filtered = getFilteredEvents(events);
  elements.eventList.innerHTML = "";
  if (filtered.length === 0) {
    elements.eventList.innerHTML = '<tr><td colspan="3">No events found.</td></tr>';
    return;
  }
  for (const event of filtered) {
    const row = document.createElement("tr");
    row.innerHTML = `<td>${new Date(event.at).toLocaleString()}</td><td>${event.type}</td><td>${event.detail}</td>`;
    elements.eventList.appendChild(row);
  }
}

function renderCaseWorkspace() {
  const onboardingCase = state.currentCase;
  if (!onboardingCase) return;
  const overview = getCaseOverview(onboardingCase);
  const owners = onboardingCase.owners || {};
  elements.caseWorkspaceTitle.textContent = `${onboardingCase.customerName} - ${onboardingCase.id}`;
  elements.caseWorkspaceSubtitle.textContent = `Onboarding owner: ${owners.onboardingOwner || "unassigned"}`;
  elements.workspaceStatusPill.className = pillClass("status", onboardingCase.status);
  elements.workspaceStatusPill.textContent = onboardingCase.status;
  elements.workspaceHealthPill.className = pillClass("health", overview.inferredProgress);
  elements.workspaceHealthPill.textContent = overview.inferredProgress;
  elements.workspaceCurrentPhases.innerHTML = overview.currentPhase.map((phase) => `<span class="phase-badge">${phase}</span>`).join("");
  elements.workspaceProgressBar.innerHTML = renderProgressBar(overview.progressPercent);
  elements.workspacePhaseTrack.innerHTML = renderPhaseTrack(overview.donePhases);
  elements.workspaceDueDate.textContent = formatDate(onboardingCase.targetGoLiveDate);
  elements.caseDetailsCard.innerHTML = `
    <strong>${onboardingCase.customerName}</strong>
    <span>${onboardingCase.id}</span>
    <span>Commercial: ${owners.commercial || "unassigned"}</span>
    <span>Billing: ${owners.billing || "unassigned"}</span>
    <span>Ops: ${owners.ops || "unassigned"}</span>
  `;
  const checklistCaseIdInput = elements.checklistForm.elements.namedItem("caseId");
  if (checklistCaseIdInput) {
    checklistCaseIdInput.value = onboardingCase.id;
  }
  updateActionState(onboardingCase);
  renderPhaseBoard(onboardingCase);
  renderEvents(onboardingCase.events || []);
}

async function loadCases() {
  const data = await api("/api/cases");
  state.cases = data.cases;
  updateStatusFilterOptions();
  renderOverviewMetrics();
  renderCaseOverviewTable();
}

async function loadIntegrationConfig() {
  state.integrationConfig = await api("/api/integrations/config");
  renderIntegrationPanel();
}

async function openCase(caseId, switchToCaseView = true) {
  const onboardingCase = await api(`/api/cases/${caseId}`);
  const index = state.cases.findIndex((item) => item.id === caseId);
  if (index >= 0) state.cases[index] = onboardingCase;
  else state.cases.unshift(onboardingCase);
  state.currentCase = onboardingCase;
  renderOverviewMetrics();
  renderCaseOverviewTable();
  renderCaseWorkspace();
  if (switchToCaseView) switchView("case");
}

function toggleSort(table, column) {
  const current = state.sorts[table];
  if (current.column === column) current.direction = current.direction === "asc" ? "desc" : "asc";
  else {
    current.column = column;
    current.direction = "asc";
  }
  if (table === "cases") renderCaseOverviewTable();
  else renderEvents(state.currentCase?.events || []);
}

document.querySelectorAll(".sort-button").forEach((button) => {
  button.addEventListener("click", () => toggleSort(button.dataset.table, button.dataset.column));
});

elements.navOverviewBtn.addEventListener("click", () => switchView("overview"));
elements.navCreateBtn.addEventListener("click", () => switchView("create"));
elements.navCurrentCaseBtn.addEventListener("click", () => {
  if (state.currentCase) {
    switchView("case");
  }
});
elements.navInboxBtn.addEventListener("click", () => switchView("inbox"));

elements.newCaseBtn.addEventListener("click", () => switchView("create"));
elements.cancelCreateBtn.addEventListener("click", () => switchView("overview"));
elements.backToOverviewBtn.addEventListener("click", () => switchView("overview"));

[elements.installAppBtn, elements.installAppBtnSecondary].forEach((button) => {
  button.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) {
      setBanner("Use your browser menu to install this app", true);
      return;
    }

    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    setInstallButtonsVisible(false);
  });
});

elements.copyWebhookBtn.addEventListener("click", async () => {
  const webhookUrl = state.integrationConfig?.webhookUrl;
  if (!webhookUrl) {
    setBanner("Webhook URL is not available yet", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(webhookUrl);
    setBanner("Webhook URL copied");
  } catch {
    setBanner("Could not copy the webhook URL", true);
  }
});

elements.refreshBtn.addEventListener("click", async () => {
  try {
    await loadCases();
    await loadIntegrationConfig();
    if (state.currentCase) await openCase(state.currentCase.id, false);
    setBanner("Data refreshed");
  } catch (error) {
    setBanner(error.message, true);
  }
});

elements.createCaseForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    const created = await api("/api/cases/ssc-confirmation", {
      method: "POST",
      body: JSON.stringify({
        customerName: form.get("customerName"),
        customerCode: form.get("customerCode"),
        targetGoLiveDate: form.get("targetGoLiveDate") ? new Date(form.get("targetGoLiveDate")).toISOString() : null,
        owners: {
          onboardingOwner: form.get("onboardingOwner"),
          commercial: form.get("commercial"),
          impat: form.get("impat"),
          ops: form.get("ops"),
          billing: form.get("billing"),
          it: form.get("it")
        }
      })
    });
    formElement.reset();
    await loadCases();
    await openCase(created.id);
    setBanner(`Created ${created.id}`);
  } catch (error) {
    setBanner(error.message, true);
  }
});

elements.checklistForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const caseId = form.get("caseId");
  try {
    await api(`/api/cases/${caseId}/checklist`, {
      method: "POST",
      body: JSON.stringify({
        submittedBy: form.get("submittedBy"),
        lanesSummary: form.get("lanesSummary"),
        commodityHandling: form.get("commodityHandling"),
        pickupDeliverySchedule: form.get("pickupDeliverySchedule"),
        opsContacts: form.get("opsContacts"),
        billingContacts: form.get("billingContacts"),
        portalUsers: String(form.get("portalUsers") || "").split(",").map((item) => item.trim()).filter(Boolean),
        ediApiNeed: form.get("ediApiNeed") === "on",
        ebillingRequired: form.get("ebillingRequired") === "on"
      })
    });
    await openCase(caseId, false);
    setBanner(`Checklist submitted for ${caseId}`);
  } catch (error) {
    setBanner(error.message, true);
  }
});

elements.approveBtn.addEventListener("click", async () => {
  if (!state.currentCase) return;
  try {
    await api(`/api/cases/${state.currentCase.id}/customer-approval`, {
      method: "POST",
      body: JSON.stringify({ detail: "Approved from case workspace" })
    });
    await openCase(state.currentCase.id, false);
    setBanner(`Approved ${state.currentCase.id}`);
  } catch (error) {
    setBanner(error.message, true);
  }
});

elements.goLiveBtn.addEventListener("click", async () => {
  if (!state.currentCase) return;
  try {
    await api(`/api/cases/${state.currentCase.id}/go-live`, { method: "POST" });
    await openCase(state.currentCase.id, false);
    setBanner(`Go-live started for ${state.currentCase.id}`);
  } catch (error) {
    setBanner(error.message, true);
  }
});

elements.issueForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.currentCase) return;
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    await api(`/api/cases/${state.currentCase.id}/issues`, {
      method: "POST",
      body: JSON.stringify({
        type: form.get("type"),
        severity: form.get("severity"),
        action: form.get("action")
      })
    });
    formElement.reset();
    await openCase(state.currentCase.id, false);
    setBanner(`Issue logged for ${state.currentCase.id}`);
  } catch (error) {
    setBanner(error.message, true);
  }
});

[elements.caseFilterSearch, elements.caseFilterStatus, elements.caseFilterHealth].forEach((element) => {
  element.addEventListener("input", renderCaseOverviewTable);
  element.addEventListener("change", renderCaseOverviewTable);
});

[elements.taskFilterText, elements.taskFilterStatus].forEach((element) => {
  element.addEventListener("input", () => renderPhaseBoard(state.currentCase || { tasks: [] }));
  element.addEventListener("change", () => renderPhaseBoard(state.currentCase || { tasks: [] }));
});

[elements.eventFilterType, elements.eventFilterDetail].forEach((element) => {
  element.addEventListener("input", () => renderEvents(state.currentCase?.events || []));
  element.addEventListener("change", () => renderEvents(state.currentCase?.events || []));
});

async function init() {
  try {
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.register("/service-worker.js");
    }

    await api("/api/health");
    await loadCases();
    await loadIntegrationConfig();
    switchView("overview");
    setBanner("API connected");
  } catch (error) {
    setBanner(error.message, true);
  }
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  state.deferredInstallPrompt = event;
  setInstallButtonsVisible(true);
});

window.addEventListener("appinstalled", () => {
  state.deferredInstallPrompt = null;
  setInstallButtonsVisible(false);
  setBanner("App installed");
});

init();
