const API_URL = "http://localhost:8000/tickets";
const POLL_INTERVAL_MS = 10000;
const BENGALURU_CENTER = [12.9716, 77.5946];

const AGENTS = [
  "ATLAS",
  "VISION",
  "SCOUT",
  "SENTINEL",
  "VERITAS",
  "ROUTER",
  "NOVA",
];

const SEVERITY_LABELS = {
  1: "1 · Low",
  2: "2 · Minor",
  3: "3 · Moderate",
  4: "4 · High",
  5: "5 · Critical",
};

const CATEGORY_META = {
  road_damage: { label: "Road Damage", icon: "🛣️", color: "#38bdf8" },
  garbage: { label: "Garbage", icon: "🗑️", color: "#22c55e" },
  waterlogging: { label: "Waterlogging", icon: "🌊", color: "#818cf8" },
  public_assets: { label: "Public Assets", icon: "💡", color: "#f59e0b" },
  other: { label: "Other", icon: "📌", color: "#94a3b8" },
};

const state = {
  theme: "dark", // Kept strictly in JS memory (no localStorage)
  tickets: [],
  isDemoMode: false,
  isInitialLoad: true,
  apiReachable: false,
  selectedCategory: "all",
  searchQuery: "",
  sortBy: "newest",
  selectedTicketId: null,
  knownTicketIds: null,
  kpiDisplayed: { total: 0, high: 0, duplicates: 0, review: 0, avg: 0 },
  map: null,
  markersLayer: null,
  markersById: new Map(),
  hasFitInitialBounds: false,
  lastFocusedRow: null,
};

const dom = {
  statusDot: document.getElementById("status-dot"),
  pollLabel: document.getElementById("poll-label"),
  loadDemoBtn: document.getElementById("load-demo-btn"),
  clearDemoBtn: document.getElementById("clear-demo-btn"),
  emptyDemoBtn: document.getElementById("empty-demo-btn"),
  errorDemoBtn: document.getElementById("error-demo-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  retryBtn: document.getElementById("retry-btn"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  themeIcon: document.getElementById("theme-icon"),
  themeText: document.getElementById("theme-text"),
  pipelineNodes: document.getElementById("pipeline-nodes"),
  pipelineSummary: document.getElementById("pipeline-summary"),
  errorBanner: document.getElementById("error-banner"),
  errorMessage: document.getElementById("error-message"),
  kpiGrid: document.getElementById("kpi-grid"),
  kpiTotal: document.getElementById("kpi-total"),
  kpiTotalMeta: document.getElementById("kpi-total-meta"),
  kpiHigh: document.getElementById("kpi-high"),
  kpiHighMeta: document.getElementById("kpi-high-meta"),
  kpiDuplicates: document.getElementById("kpi-duplicates"),
  kpiDuplicatesMeta: document.getElementById("kpi-duplicates-meta"),
  kpiReview: document.getElementById("kpi-review"),
  kpiReviewMeta: document.getElementById("kpi-review-meta"),
  kpiAvg: document.getElementById("kpi-avg"),
  kpiAvgMeta: document.getElementById("kpi-avg-meta"),
  donutSkeleton: document.getElementById("donut-skeleton"),
  donutContainer: document.getElementById("donut-container"),
  categoryDonut: document.getElementById("category-donut"),
  donutLegend: document.getElementById("donut-legend"),
  donutEmpty: document.getElementById("donut-empty"),
  deptSkeleton: document.getElementById("dept-skeleton"),
  deptBars: document.getElementById("dept-bars"),
  deptEmpty: document.getElementById("dept-empty"),
  searchInput: document.getElementById("search-input"),
  categoryFilter: document.getElementById("category-filter"),
  sortSelect: document.getElementById("sort-select"),
  tableCount: document.getElementById("table-count"),
  tableSkeleton: document.getElementById("table-skeleton"),
  tableWrapper: document.getElementById("table-wrapper"),
  ticketsTbody: document.getElementById("tickets-tbody"),
  emptyState: document.getElementById("empty-state"),
  emptyDescription: document.getElementById("empty-description"),
  mapCount: document.getElementById("map-count"),
  mapEmptyOverlay: document.getElementById("map-empty-overlay"),
  drawer: document.getElementById("ticket-drawer"),
  drawerCloseBtn: document.getElementById("drawer-close-btn"),
  drawerTicketId: document.getElementById("drawer-ticket-id"),
  drawerSeverityBadge: document.getElementById("drawer-severity-badge"),
  drawerStatusBadge: document.getElementById("drawer-status-badge"),
  drawerMedia: document.getElementById("drawer-media"),
  drawerDepartment: document.getElementById("drawer-department"),
  drawerCategory: document.getElementById("drawer-category"),
  drawerAddress: document.getElementById("drawer-address"),
  drawerDescription: document.getElementById("drawer-description"),
  drawerTimeline: document.getElementById("drawer-timeline"),
  toastStack: document.getElementById("toast-stack"),
};

function buildDemoTickets() {
  const now = Date.now();
  const mins = (m) => new Date(now - m * 60 * 1000).toISOString();

  return [
    {
      ticket_id: "TKT-2001",
      category: "road_damage",
      department: "Roads and Infrastructure",
      severity: 5,
      status: "open",
      latitude: 12.9756,
      longitude: 77.6066,
      address: "MG Road near Trinity Metro Station, Bengaluru 560001",
      description: "Deep waterlogged crater at the bus bay lane causing severe two-wheeler braking hazards.",
      created_at: mins(4),
      agent_log: [
        { agent: "ATLAS", detail: "Ingested Telegram report #90010001", timestamp: mins(4) },
        { agent: "VISION", detail: "Classified road_damage (confidence 0.96)", timestamp: mins(4) },
        { agent: "SCOUT", detail: "Reverse-geocoded Trinity Metro, MG Road", timestamp: mins(4) },
        { agent: "SENTINEL", detail: "Scored severity 5/5 (arterial transit lane)", timestamp: mins(4) },
        { agent: "VERITAS", detail: "No match within 75m (7d window)", timestamp: mins(4) },
        { agent: "ROUTER", detail: "Dispatched TKT-2001 to Roads and Infrastructure", timestamp: mins(4) },
        { agent: "NOVA", detail: "Citizen confirmation sent", timestamp: mins(4) },
      ],
    },
    {
      ticket_id: "TKT-2002",
      category: "road_damage",
      department: "Roads and Infrastructure",
      severity: 4,
      status: "duplicate",
      is_duplicate: true,
      latitude: 12.9758,
      longitude: 77.6069,
      address: "MG Road opposite Trinity Metro Exit B, Bengaluru 560001",
      description: "Second report of the deep pothole beside Trinity Metro exit.",
      created_at: mins(11),
    },
    {
      ticket_id: "TKT-2003",
      category: "road_damage",
      department: "Roads and Infrastructure",
      severity: 3,
      status: "in_progress",
      latitude: 12.9121,
      longitude: 77.6446,
      address: "27th Main Road, Sector 1, HSR Layout, Bengaluru 560102",
      description: "Broken concrete footpath slabs exposing utility duct near school crossing.",
      created_at: mins(48),
    },
    {
      ticket_id: "TKT-2004",
      category: "garbage",
      department: "Solid Waste Management",
      severity: 4,
      status: "open",
      latitude: 12.9352,
      longitude: 77.6245,
      address: "80 Feet Road, 4th Block, Koramangala, Bengaluru 560034",
      description: "Overflowing black-spot garbage pile blocking pedestrian walkway beside eateries.",
      created_at: mins(19),
    },
    {
      ticket_id: "TKT-2005",
      category: "garbage",
      department: "Solid Waste Management",
      severity: 2,
      status: "resolved",
      latitude: 13.0035,
      longitude: 77.5710,
      address: "8th Cross Road, Malleshwaram, Bengaluru 560003",
      description: "Uncollected garden trimmings and dry waste bags piled near corner pole.",
      created_at: mins(160),
    },
    {
      ticket_id: "TKT-2006",
      category: "garbage",
      department: "Solid Waste Management",
      severity: 3,
      status: "needs_review",
      needs_review: true,
      latitude: 12.9279,
      longitude: 77.6801,
      address: "Outer Ring Road Service Lane, Bellandur, Bengaluru 560103",
      description: "Mixed construction debris dumped near storm drain; low-light photo flagged for review.",
      created_at: mins(75),
    },
    {
      ticket_id: "TKT-2007",
      category: "waterlogging",
      department: "Drainage and Water Works",
      severity: 5,
      status: "open",
      latitude: 12.9177,
      longitude: 77.6238,
      address: "Silk Board Junction Underpass Approach, Bengaluru 560068",
      description: "Knee-deep stormwater accumulation stalling traffic across two lanes.",
      created_at: mins(9),
    },
    {
      ticket_id: "TKT-2008",
      category: "waterlogging",
      department: "Drainage and Water Works",
      severity: 4,
      status: "in_progress",
      latitude: 12.9698,
      longitude: 77.7499,
      address: "ITPL Main Road near Hope Farm Junction, Whitefield, Bengaluru 560066",
      description: "Clogged stormwater grate causing stagnant water across service lane.",
      created_at: mins(95),
    },
    {
      ticket_id: "TKT-2009",
      category: "waterlogging",
      department: "Drainage and Water Works",
      severity: 2,
      status: "duplicate",
      is_duplicate: true,
      latitude: 12.9700,
      longitude: 77.7501,
      address: "Hope Farm Signal Bus Stop, Whitefield, Bengaluru 560066",
      description: "Duplicate citizen photo of blocked grate flooding Hope Farm bus bay.",
      created_at: mins(62),
    },
    {
      ticket_id: "TKT-2010",
      category: "public_assets",
      department: "Electrical and Public Works",
      severity: 4,
      status: "open",
      latitude: 12.9784,
      longitude: 77.6408,
      address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
      description: "Four consecutive LED streetlights unlit along busy pedestrian stretch.",
      created_at: mins(27),
    },
    {
      ticket_id: "TKT-2011",
      category: "public_assets",
      department: "Electrical and Public Works",
      severity: 5,
      status: "needs_review",
      needs_review: true,
      latitude: 13.0358,
      longitude: 77.5970,
      address: "Bellary Road Service Lane, Hebbal, Bengaluru 560024",
      description: "Tilted junction feeder pillar with exposed wiring door hanging open.",
      created_at: mins(34),
    },
    {
      ticket_id: "TKT-2012",
      category: "public_assets",
      department: "Electrical and Public Works",
      severity: 1,
      status: "open",
      latitude: 12.9250,
      longitude: 77.5938,
      address: "11th Main Road, 4th Block, Jayanagar, Bengaluru 560011",
      description: "Faded pedestrian crossing signage post bent slightly at curb edge.",
      created_at: mins(320),
    },
  ];
}

function applyTheme(theme) {
  state.theme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = state.theme;

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", state.theme);
  }

  const isLight = state.theme === "light";
  dom.themeToggleBtn.setAttribute("aria-pressed", String(isLight));
  dom.themeToggleBtn.setAttribute(
    "aria-label",
    isLight ? "Switch to dark theme" : "Switch to light theme"
  );
  dom.themeIcon.textContent = isLight ? "🌙" : "☀️";
  dom.themeText.textContent = isLight ? "Dark" : "Light";
}

function initMap() {
  if (typeof L === "undefined") {
    dom.mapEmptyOverlay.textContent = "Map library failed to load.";
    dom.mapEmptyOverlay.hidden = false;
    return;
  }

  state.map = L.map("map", {
    center: BENGALURU_CENTER,
    zoom: 12,
    zoomControl: true,
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  }).addTo(state.map);

  state.markersLayer = L.layerGroup().addTo(state.map);
}

function getCategoryMeta(category) {
  const key = String(category || "other").toLowerCase();
  if (CATEGORY_META[key]) {
    return CATEGORY_META[key];
  }
  const formatted = key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: formatted, icon: "📌", color: "#94a3b8" };
}

function clampSeverity(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.min(5, Math.max(1, Math.round(num)));
}

function isDuplicateTicket(ticket) {
  return Boolean(ticket.is_duplicate) || String(ticket.status || "").toLowerCase() === "duplicate";
}

function isNeedsReviewTicket(ticket) {
  return Boolean(ticket.needs_review) || String(ticket.status || "").toLowerCase() === "needs_review";
}

function formatRelativeTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return String(isoString);

  const diffSec = Math.round((Date.now() - ms) / 1000);
  if (diffSec < 45) return "just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatAbsoluteTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function animateValue(el, key, target, decimals = 0) {
  const startVal = state.kpiDisplayed[key] ?? 0;
  state.kpiDisplayed[key] = target;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || startVal === target) {
    el.textContent = decimals > 0 ? target.toFixed(decimals) : String(Math.round(target));
    return;
  }

  const duration = 420;
  const startTime = performance.now();

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (target - startVal) * eased;
    el.textContent = decimals > 0 ? current.toFixed(decimals) : String(Math.round(current));
    if (t < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

function renderPipeline(tickets) {
  const total = tickets.length;
  const routed = tickets.filter((t) => !isDuplicateTicket(t)).length;
  const geolocated = tickets.filter(
    (t) => Number.isFinite(Number(t.latitude)) && Number.isFinite(Number(t.longitude))
  ).length;

  const counts = {
    ATLAS: total,
    VISION: total,
    SCOUT: geolocated,
    SENTINEL: total,
    VERITAS: total,
    ROUTER: routed,
    NOVA: total,
  };

  let dotClass = "is-idle";
  if (state.isDemoMode || (state.apiReachable && total > 0)) {
    dotClass = "is-active";
  } else if (!state.apiReachable && !state.isInitialLoad && !state.isDemoMode) {
    dotClass = "is-error";
  }

  dom.pipelineNodes.replaceChildren();
  AGENTS.forEach((agent, index) => {
    const li = document.createElement("li");
    li.className = "pipeline-item";

    const chip = document.createElement("span");
    chip.className = "pipeline-chip";

    const dot = document.createElement("span");
    dot.className = `pipeline-dot ${dotClass}`;
    dot.setAttribute("aria-hidden", "true");

    const name = document.createElement("span");
    name.textContent = agent;

    const count = document.createElement("span");
    count.className = "pipeline-count";
    count.textContent = String(counts[agent]);

    chip.append(dot, name, count);
    li.appendChild(chip);

    if (index < AGENTS.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "pipeline-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      li.appendChild(arrow);
    }

    dom.pipelineNodes.appendChild(li);
  });

  if (state.isDemoMode) {
    dom.pipelineSummary.textContent = `Demo dataset · ${total} reports traced across 7 agents`;
  } else if (!state.apiReachable && !state.isInitialLoad) {
    dom.pipelineSummary.textContent = "Pipeline disconnected from Ticket API";
  } else if (total === 0) {
    dom.pipelineSummary.textContent = "7 agents standing by for incoming reports";
  } else {
    dom.pipelineSummary.textContent = `${total} reports processed · ${routed} routed to municipal queues`;
  }
}

function renderKPIs(tickets) {
  const total = tickets.length;
  const high = tickets.filter((t) => clampSeverity(t.severity) >= 4).length;
  const duplicates = tickets.filter(isDuplicateTicket).length;
  const review = tickets.filter(isNeedsReviewTicket).length;
  const avg =
    total > 0
      ? tickets.reduce((sum, t) => sum + clampSeverity(t.severity), 0) / total
      : 0;

  animateValue(dom.kpiTotal, "total", total, 0);
  animateValue(dom.kpiHigh, "high", high, 0);
  animateValue(dom.kpiDuplicates, "duplicates", duplicates, 0);
  animateValue(dom.kpiReview, "review", review, 0);
  animateValue(dom.kpiAvg, "avg", avg, 1);

  dom.kpiTotalMeta.textContent = state.isDemoMode
    ? "Simulated Bengaluru queue"
    : total === 1
      ? "1 live ticket"
      : `${total} live tickets`;
  dom.kpiHighMeta.textContent =
    total === 0 ? "Urgent dispatch" : `${Math.round((high / total) * 100)}% of active queue`;
  dom.kpiDuplicatesMeta.textContent =
    duplicates === 0 ? "No duplicates flagged" : "Skipped ticket creation";
  dom.kpiReviewMeta.textContent =
    review === 0 ? "All triage clear" : "Awaiting human check";
  dom.kpiAvgMeta.textContent =
    total === 0 ? "Scale 1.0 – 5.0" : avg >= 3.5 ? "Elevated city load" : "Nominal severity";
}

function renderCategoryDonut(tickets) {
  dom.categoryDonut.replaceChildren();
  dom.donutLegend.replaceChildren();

  if (tickets.length === 0) {
    dom.donutContainer.hidden = true;
    dom.donutEmpty.hidden = false;
    return;
  }

  dom.donutContainer.hidden = false;
  dom.donutEmpty.hidden = true;

  const counts = new Map();
  for (const ticket of tickets) {
    const key = String(ticket.category || "other").toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = tickets.length;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const svgNS = "http://www.w3.org/2000/svg";

  // Background track
  const track = document.createElementNS(svgNS, "circle");
  track.setAttribute("cx", "90");
  track.setAttribute("cy", "90");
  track.setAttribute("r", String(radius));
  track.setAttribute("fill", "none");
  track.setAttribute("stroke", "var(--bg-surface-elevated)");
  track.setAttribute("stroke-width", "22");
  dom.categoryDonut.appendChild(track);

  let offset = 0;
  for (const [category, count] of entries) {
    const meta = getCategoryMeta(category);
    const segmentLen = (count / total) * circumference;

    const seg = document.createElementNS(svgNS, "circle");
    seg.setAttribute("cx", "90");
    seg.setAttribute("cy", "90");
    seg.setAttribute("r", String(radius));
    seg.setAttribute("fill", "none");
    seg.setAttribute("stroke", meta.color);
    seg.setAttribute("stroke-width", "22");
    seg.setAttribute("stroke-dasharray", `${segmentLen} ${circumference}`);
    seg.setAttribute("stroke-dashoffset", String(-offset));
    seg.setAttribute("transform", "rotate(-90 90 90)");
    dom.categoryDonut.appendChild(seg);

    offset += segmentLen;

    const li = document.createElement("li");
    li.className = "donut-legend-item";

    const left = document.createElement("span");
    left.className = "donut-legend-left";
    const swatch = document.createElement("span");
    swatch.className = "donut-swatch";
    swatch.style.backgroundColor = meta.color;
    const label = document.createElement("span");
    label.textContent = `${meta.icon} ${meta.label}`;
    left.append(swatch, label);

    const val = document.createElement("span");
    val.className = "donut-legend-val";
    val.textContent = `${count} (${Math.round((count / total) * 100)}%)`;

    li.append(left, val);
    dom.donutLegend.appendChild(li);
  }

  const centerVal = document.createElementNS(svgNS, "text");
  centerVal.setAttribute("x", "90");
  centerVal.setAttribute("y", "88");
  centerVal.setAttribute("text-anchor", "middle");
  centerVal.setAttribute("class", "donut-center-value");
  centerVal.textContent = String(total);

  const centerLabel = document.createElementNS(svgNS, "text");
  centerLabel.setAttribute("x", "90");
  centerLabel.setAttribute("y", "105");
  centerLabel.setAttribute("text-anchor", "middle");
  centerLabel.setAttribute("class", "donut-center-label");
  centerLabel.textContent = "Tickets";

  dom.categoryDonut.append(centerVal, centerLabel);
}

function renderDepartmentBars(tickets) {
  dom.deptBars.replaceChildren();

  if (tickets.length === 0) {
    dom.deptBars.hidden = true;
    dom.deptEmpty.hidden = false;
    return;
  }

  dom.deptBars.hidden = false;
  dom.deptEmpty.hidden = true;

  const counts = new Map();
  for (const ticket of tickets) {
    const dept = ticket.department || "Unassigned";
    counts.set(dept, (counts.get(dept) || 0) + 1);
  }

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const maxCount = sorted[0]?.[1] || 1;

  for (const [dept, count] of sorted) {
    const row = document.createElement("div");
    row.className = "dept-bar-row";

    const meta = document.createElement("div");
    meta.className = "dept-bar-meta";

    const name = document.createElement("span");
    name.className = "dept-bar-name";
    name.textContent = dept;

    const countEl = document.createElement("span");
    countEl.className = "dept-bar-count";
    countEl.textContent = String(count);

    meta.append(name, countEl);

    const track = document.createElement("div");
    track.className = "dept-bar-track";

    const fill = document.createElement("div");
    fill.className = "dept-bar-fill";
    fill.style.width = `${Math.max(8, Math.round((count / maxCount) * 100))}%`;

    track.appendChild(fill);
    row.append(meta, track);
    dom.deptBars.appendChild(row);
  }
}

function renderCategoryOptions(tickets) {
  const categories = [...new Set(tickets.map((t) => t.category).filter(Boolean))].sort();
  const previous = state.selectedCategory;

  dom.categoryFilter.replaceChildren();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All categories";
  dom.categoryFilter.appendChild(allOpt);

  for (const category of categories) {
    const meta = getCategoryMeta(category);
    const opt = document.createElement("option");
    opt.value = category;
    opt.textContent = `${meta.icon} ${meta.label}`;
    dom.categoryFilter.appendChild(opt);
  }

  if (previous !== "all" && categories.includes(previous)) {
    dom.categoryFilter.value = previous;
  } else {
    state.selectedCategory = "all";
    dom.categoryFilter.value = "all";
  }
}

function getVisibleTickets() {
  const q = state.searchQuery.trim().toLowerCase();

  let list = state.tickets.filter((ticket) => {
    if (state.selectedCategory !== "all" && ticket.category !== state.selectedCategory) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      ticket.ticket_id,
      ticket.category,
      ticket.department,
      ticket.address,
      ticket.description,
      ticket.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  list = [...list].sort((a, b) => {
    if (state.sortBy === "severity_desc") {
      const diff = clampSeverity(b.severity) - clampSeverity(a.severity);
      if (diff !== 0) return diff;
    } else if (state.sortBy === "severity_asc") {
      const diff = clampSeverity(a.severity) - clampSeverity(b.severity);
      if (diff !== 0) return diff;
    }
    const ta = new Date(a.created_at || 0).getTime();
    const tb = new Date(b.created_at || 0).getTime();
    return tb - ta;
  });

  return list;
}

function renderTable(visibleTickets) {
  const totalCount = state.tickets.length;
  dom.tableCount.textContent =
    visibleTickets.length === totalCount
      ? `${totalCount} ticket${totalCount === 1 ? "" : "s"}`
      : `${visibleTickets.length} of ${totalCount} tickets`;

  dom.ticketsTbody.replaceChildren();

  if (state.isInitialLoad) {
    dom.tableWrapper.hidden = true;
    dom.emptyState.hidden = true;
    return;
  }

  if (visibleTickets.length === 0) {
    dom.tableWrapper.hidden = true;
    dom.emptyState.hidden = false;
    dom.emptyDemoBtn.hidden = state.isDemoMode;

    if (totalCount === 0) {
      dom.emptyDescription.textContent =
        "Polling http://localhost:8000/tickets every 10s. Submit an issue or load sample Bengaluru incidents.";
    } else {
      dom.emptyDescription.textContent =
        "No tickets match the current search or category filter.";
    }
    return;
  }

  dom.tableWrapper.hidden = false;
  dom.emptyState.hidden = true;

  const fragment = document.createDocumentFragment();
  for (const ticket of visibleTickets) {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    if (state.selectedTicketId && ticket.ticket_id === state.selectedTicketId) {
      row.classList.add("is-selected");
    }

    const activateRow = () => handleTicketSelect(ticket, row);
    row.addEventListener("click", activateRow);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activateRow();
      }
    });

    const idHeader = document.createElement("th");
    idHeader.scope = "row";
    idHeader.textContent = ticket.ticket_id || "—";

    const catMeta = getCategoryMeta(ticket.category);
    const categoryCell = document.createElement("td");
    const catSpan = document.createElement("span");
    catSpan.className = "category-cell";
    catSpan.textContent = `${catMeta.icon} ${catMeta.label}`;
    categoryCell.appendChild(catSpan);

    const deptCell = document.createElement("td");
    deptCell.textContent = ticket.department || "—";

    const sev = clampSeverity(ticket.severity);
    const sevCell = document.createElement("td");
    const sevBadge = document.createElement("span");
    sevBadge.className = `badge badge-sev-${sev}`;
    sevBadge.textContent = SEVERITY_LABELS[sev];
    sevCell.appendChild(sevBadge);

    const addressCell = document.createElement("td");
    addressCell.className = "address-cell";
    addressCell.title = ticket.address || "";
    addressCell.textContent = ticket.address || "—";

    const statusKey = String(ticket.status || "open").toLowerCase();
    const statusCell = document.createElement("td");
    const statusPill = document.createElement("span");
    statusPill.className = `status-pill status-${statusKey}`;
    statusPill.textContent = statusKey.replace(/_/g, " ");
    statusCell.appendChild(statusPill);

    const timeCell = document.createElement("td");
    timeCell.textContent = formatRelativeTime(ticket.created_at);
    timeCell.title = formatAbsoluteTime(ticket.created_at);

    row.append(
      idHeader,
      categoryCell,
      deptCell,
      sevCell,
      addressCell,
      statusCell,
      timeCell
    );
    fragment.appendChild(row);
  }

  dom.ticketsTbody.appendChild(fragment);
}

function buildPopupElement(ticket, severity) {
  const meta = getCategoryMeta(ticket.category);
  const wrapper = document.createElement("div");
  wrapper.className = "map-popup";

  const title = document.createElement("strong");
  title.textContent = `${ticket.ticket_id || "Ticket"} · ${meta.icon} ${meta.label}`;

  const sev = document.createElement("span");
  sev.textContent = `Severity: ${SEVERITY_LABELS[severity]}`;

  const dept = document.createElement("span");
  dept.textContent = `Department: ${ticket.department || "—"}`;

  const addr = document.createElement("span");
  addr.textContent = ticket.address || "No address";

  wrapper.append(title, sev, dept, addr);
  return wrapper;
}

function renderMapMarkers(visibleTickets, shouldFitBounds = false) {
  if (!state.map || !state.markersLayer) return;

  state.markersLayer.clearLayers();
  state.markersById.clear();

  const bounds = [];
  for (const ticket of visibleTickets) {
    const lat = Number(ticket.latitude);
    const lng = Number(ticket.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const sev = clampSeverity(ticket.severity);
    const size = sev === 5 ? 20 : sev === 4 ? 18 : 16;
    const icon = L.divIcon({
      className: "map-marker-icon",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      html: `<span class="map-marker sev-${sev}${sev >= 4 ? " is-pulsing" : ""}"></span>`,
    });

    const marker = L.marker([lat, lng], { icon });
    marker.bindPopup(buildPopupElement(ticket, sev));
    marker.addTo(state.markersLayer);

    if (ticket.ticket_id) {
      state.markersById.set(ticket.ticket_id, marker);
    }
    bounds.push([lat, lng]);
  }

  dom.mapCount.textContent = `${bounds.length} marker${bounds.length === 1 ? "" : "s"} plotted`;
  dom.mapEmptyOverlay.hidden = bounds.length > 0;

  if (bounds.length > 0 && (shouldFitBounds || !state.hasFitInitialBounds)) {
    state.map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    state.hasFitInitialBounds = true;
  }
}

function buildDefaultTimeline(ticket) {
  const sev = clampSeverity(ticket.severity);
  const cat = getCategoryMeta(ticket.category).label;
  const isDup = isDuplicateTicket(ticket);
  const needsRev = isNeedsReviewTicket(ticket);
  const created = ticket.created_at;

  return [
    {
      agent: "ATLAS",
      detail: `Orchestrated intake for ${ticket.ticket_id || "report"}`,
      timestamp: created,
    },
    {
      agent: "VISION",
      detail: `Classified issue as ${cat}`,
      timestamp: created,
    },
    {
      agent: "SCOUT",
      detail: `Resolved location: ${ticket.address || "Coordinates captured"}`,
      timestamp: created,
    },
    {
      agent: "SENTINEL",
      detail: `Assigned severity ${sev}/5${needsRev ? " (flagged for manual review)" : ""}`,
      timestamp: created,
    },
    {
      agent: "VERITAS",
      detail: isDup
        ? "Matched existing nearby report within 75m radius"
        : "Verified unique issue in 7-day window",
      timestamp: created,
    },
    {
      agent: "ROUTER",
      detail: isDup
        ? "Skipped duplicate ticket creation"
        : `Routed to ${ticket.department || "General Review"}`,
      timestamp: created,
    },
    {
      agent: "NOVA",
      detail: `Citizen status update prepared (${ticket.status || "open"})`,
      timestamp: created,
    },
  ];
}

function renderDrawerMedia(imageUrl) {
  dom.drawerMedia.replaceChildren();

  const buildPlaceholder = (labelText) => {
    const box = document.createElement("div");
    box.className = "drawer-image-placeholder";

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.style.fontSize = "1.5rem";
    icon.textContent = "📷";

    const text = document.createElement("span");
    text.textContent = labelText;

    box.append(icon, text);
    return box;
  };

  const trimmed = String(imageUrl || "").trim();
  const isSafeUrl =
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/");

  if (!trimmed || !isSafeUrl) {
    dom.drawerMedia.appendChild(buildPlaceholder("No photo attached to this ticket"));
    return;
  }

  const img = document.createElement("img");
  img.src = trimmed;
  img.alt = "Reported civic issue photo";
  img.addEventListener("error", () => {
    dom.drawerMedia.replaceChildren(buildPlaceholder("Image unavailable"));
  });
  dom.drawerMedia.appendChild(img);
}

function openTicketDrawer(ticket) {
  const sev = clampSeverity(ticket.severity);
  const catMeta = getCategoryMeta(ticket.category);
  const statusKey = String(ticket.status || "open").toLowerCase();

  dom.drawerTicketId.textContent = ticket.ticket_id || "Ticket";
  dom.drawerSeverityBadge.className = `drawer-sev-badge badge-sev-${sev}`;
  dom.drawerSeverityBadge.textContent = `Severity ${SEVERITY_LABELS[sev]}`;
  dom.drawerStatusBadge.className = `status-pill status-${statusKey}`;
  dom.drawerStatusBadge.textContent = statusKey.replace(/_/g, " ");

  dom.drawerDepartment.textContent = ticket.department || "—";
  dom.drawerCategory.textContent = `${catMeta.icon} ${catMeta.label}`;
  dom.drawerAddress.textContent = ticket.address || "—";
  dom.drawerDescription.textContent = ticket.description || "No description provided.";

  renderDrawerMedia(ticket.image_url);

  const steps =
    Array.isArray(ticket.agent_log) && ticket.agent_log.length > 0
      ? ticket.agent_log
      : Array.isArray(ticket.workflow_log) && ticket.workflow_log.length > 0
        ? ticket.workflow_log
        : buildDefaultTimeline(ticket);

  dom.drawerTimeline.replaceChildren();
  for (const step of steps) {
    const li = document.createElement("li");
    li.className = "timeline-step";

    const head = document.createElement("div");
    head.className = "timeline-step-head";

    const agent = document.createElement("span");
    agent.className = "timeline-step-agent";
    agent.textContent = step.agent || step.step || "AGENT";

    const time = document.createElement("span");
    time.className = "timeline-step-time";
    time.textContent = step.timestamp ? formatRelativeTime(step.timestamp) : "";

    head.append(agent, time);

    const detail = document.createElement("p");
    detail.className = "timeline-step-detail";
    detail.textContent = step.detail || step.status || "Completed";

    li.append(head, detail);
    dom.drawerTimeline.appendChild(li);
  }

  dom.drawer.classList.add("is-open");
  dom.drawer.setAttribute("aria-hidden", "false");
  dom.drawerCloseBtn.focus();
}

function closeTicketDrawer() {
  if (!dom.drawer.classList.contains("is-open")) return;
  dom.drawer.classList.remove("is-open");
  dom.drawer.setAttribute("aria-hidden", "true");
  state.selectedTicketId = null;
  renderTable(getVisibleTickets());

  if (state.lastFocusedRow && state.lastFocusedRow.isConnected) {
    state.lastFocusedRow.focus();
  }
  state.lastFocusedRow = null;
}

function handleTicketSelect(ticket, rowElement) {
  state.selectedTicketId = ticket.ticket_id || null;
  state.lastFocusedRow = rowElement;

  const marker = state.markersById.get(ticket.ticket_id);
  if (marker && state.map) {
    state.map.flyTo(marker.getLatLng(), 15, { duration: 0.7 });
    marker.openPopup();
  }

  renderTable(getVisibleTickets());
  openTicketDrawer(ticket);
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");

  const text = document.createElement("span");
  text.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.className = "toast-close";
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Dismiss notification");
  closeBtn.textContent = "✕";

  const removeToast = () => {
    if (toast.isConnected) {
      toast.remove();
    }
  };

  closeBtn.addEventListener("click", removeToast);
  toast.append(text, closeBtn);
  dom.toastStack.appendChild(toast);

  setTimeout(removeToast, 5000);
}

function syncSkeletons() {
  const loading = state.isInitialLoad;
  dom.kpiGrid.classList.toggle("is-loading", loading);
  dom.donutSkeleton.hidden = !loading;
  dom.deptSkeleton.hidden = !loading;
  dom.tableSkeleton.hidden = !loading;
  if (loading) {
    dom.donutContainer.hidden = true;
    dom.donutEmpty.hidden = true;
    dom.deptBars.hidden = true;
    dom.deptEmpty.hidden = true;
  }
}

function syncDemoControls() {
  dom.clearDemoBtn.hidden = !state.isDemoMode;
  dom.loadDemoBtn.textContent = state.isDemoMode ? "Reload demo" : "Load demo data";
}

function renderAll(shouldFitBounds = false) {
  syncSkeletons();
  syncDemoControls();
  renderPipeline(state.tickets);
  renderKPIs(state.tickets);

  if (!state.isInitialLoad) {
    renderCategoryDonut(state.tickets);
    renderDepartmentBars(state.tickets);
  }

  const visible = getVisibleTickets();
  renderTable(visible);
  renderMapMarkers(visible, shouldFitBounds);
}

function setConnectionStatus(mode, message) {
  dom.statusDot.classList.remove("is-live", "is-demo", "is-error");
  if (mode === "live") dom.statusDot.classList.add("is-live");
  else if (mode === "demo") dom.statusDot.classList.add("is-demo");
  else if (mode === "error") dom.statusDot.classList.add("is-error");
  dom.pollLabel.textContent = message;
}

function activateDemoMode() {
  state.isDemoMode = true;
  state.isInitialLoad = false;
  state.tickets = buildDemoTickets();
  dom.errorBanner.hidden = true;
  setConnectionStatus("demo", "Demo mode · 12 sample tickets");
  renderCategoryOptions(state.tickets);
  renderAll(true);
  showToast("Loaded 12 client-side Bengaluru demo tickets.");
}

function clearDemoMode() {
  state.isDemoMode = false;
  state.tickets = [];
  state.knownTicketIds = null;
  state.hasFitInitialBounds = false;
  closeTicketDrawer();
  renderAll(false);
  fetchTickets({ fitMap: true });
}

async function fetchTickets({ fitMap = false } = {}) {
  if (state.isDemoMode) return;

  try {
    const response = await fetch(API_URL, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error("Unexpected API response format (expected an array)");
    }

    const sorted = [...payload].sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      return tb - ta;
    });

    const incomingIds = new Set(sorted.map((t) => t.ticket_id).filter(Boolean));
    if (state.knownTicketIds !== null) {
      const newlyAdded = [...incomingIds].filter((id) => !state.knownTicketIds.has(id));
      if (newlyAdded.length > 0) {
        const preview = newlyAdded.slice(0, 3).join(", ");
        const extra = newlyAdded.length > 3 ? ` +${newlyAdded.length - 3} more` : "";
        showToast(
          `${newlyAdded.length} new ticket${newlyAdded.length === 1 ? "" : "s"} arrived: ${preview}${extra}`
        );
      }
    }
    state.knownTicketIds = incomingIds;

    state.tickets = sorted;
    state.isInitialLoad = false;
    state.apiReachable = true;
    dom.errorBanner.hidden = true;

    const nowLabel = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());
    setConnectionStatus("live", `Live · Updated ${nowLabel}`);

    renderCategoryOptions(state.tickets);
    renderAll(fitMap);
  } catch (error) {
    state.isInitialLoad = false;
    state.apiReachable = false;
    dom.errorBanner.hidden = false;
    dom.errorMessage.textContent = `Could not load ${API_URL}: ${error.message}`;
    setConnectionStatus("error", "API unreachable");
    renderAll(false);
  }
}

dom.categoryFilter.addEventListener("change", (event) => {
  state.selectedCategory = event.target.value;
  renderAll(true);
});

dom.sortSelect.addEventListener("change", (event) => {
  state.sortBy = event.target.value;
  renderAll(false);
});

dom.searchInput.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderAll(false);
});

dom.refreshBtn.addEventListener("click", () => {
  if (state.isDemoMode) {
    renderAll(true);
  } else {
    fetchTickets({ fitMap: true });
  }
});

dom.retryBtn.addEventListener("click", () => {
  fetchTickets({ fitMap: true });
});

dom.loadDemoBtn.addEventListener("click", activateDemoMode);
dom.emptyDemoBtn.addEventListener("click", activateDemoMode);
dom.errorDemoBtn.addEventListener("click", activateDemoMode);
dom.clearDemoBtn.addEventListener("click", clearDemoMode);

dom.themeToggleBtn.addEventListener("click", () => {
  applyTheme(state.theme === "dark" ? "light" : "dark");
});

dom.drawerCloseBtn.addEventListener("click", closeTicketDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dom.drawer.classList.contains("is-open")) {
    closeTicketDrawer();
  }
});

applyTheme("dark");
initMap();
renderAll(false);
fetchTickets({ fitMap: true });

setInterval(() => {
  fetchTickets({ fitMap: false });
}, POLL_INTERVAL_MS);
