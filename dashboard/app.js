const CONFIG = window.CIVICLENS_CONFIG || {};
const DATA = window.CivicData;

const POLL_INTERVAL_MS = Number(CONFIG.POLL_INTERVAL_MS || 10000);
const MOCK_ARRIVAL_INTERVAL_MS = Number(CONFIG.MOCK_ARRIVAL_INTERVAL_MS || 20000);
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
  road_damage: { label: "Road Damage", icon: "construction", color: "#38BDF8" },
  garbage: { label: "Garbage", icon: "trash", color: "#22C55E" },
  waterlogging: { label: "Waterlogging", icon: "droplets", color: "#3B82F6" },
  public_assets: { label: "Public Assets", icon: "lightbulb", color: "#F59E0B" },
  other: { label: "Other", icon: "tag", color: "#94A3B8" },
};

const LUCIDE_PATHS = {
  sun: [
    ["circle", { cx: "12", cy: "12", r: "4" }],
    ["path", { d: "M12 2v2" }],
    ["path", { d: "M12 20v2" }],
    ["path", { d: "m4.93 4.93 1.41 1.41" }],
    ["path", { d: "m17.66 17.66 1.41 1.41" }],
    ["path", { d: "M2 12h2" }],
    ["path", { d: "M20 12h2" }],
    ["path", { d: "m6.34 17.66-1.41 1.41" }],
    ["path", { d: "m19.07 4.93-1.41 1.41" }],
  ],
  moon: [
    ["path", { d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" }],
  ],
  x: [
    ["path", { d: "M18 6 6 18" }],
    ["path", { d: "m6 6 12 12" }],
  ],
  camera: [
    ["path", { d: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" }],
    ["circle", { cx: "12", cy: "13", r: "3" }],
  ],
  construction: [
    ["rect", { x: "2", y: "6", width: "20", height: "8", rx: "1" }],
    ["path", { d: "M17 14v7" }],
    ["path", { d: "M7 14v7" }],
    ["path", { d: "M17 3v3" }],
    ["path", { d: "M7 3v3" }],
    ["path", { d: "M10 14 2.3 6.3" }],
    ["path", { d: "m14 6 7.7 7.7" }],
    ["path", { d: "m8 6 8 8" }],
  ],
  trash: [
    ["path", { d: "M3 6h18" }],
    ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }],
    ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" }],
  ],
  droplets: [
    ["path", { d: "M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" }],
    ["path", { d: "M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" }],
  ],
  lightbulb: [
    ["path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" }],
    ["path", { d: "M9 18h6" }],
    ["path", { d: "M10 22h4" }],
  ],
  tag: [
    ["path", { d: "M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" }],
    ["circle", { cx: "7.5", cy: "7.5", r: ".5", fill: "currentColor" }],
  ],
  mapPin: [
    ["path", { d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" }],
    ["circle", { cx: "12", cy: "10", r: "3" }],
  ],
};

function createLucideIcon(name, extraClass = "") {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", extraClass ? `icon ${extraClass}` : "icon");

  const shapes = LUCIDE_PATHS[name] || LUCIDE_PATHS.tag;
  for (const [tag, attrs] of shapes) {
    const el = document.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    svg.appendChild(el);
  }
  return svg;
}

const MONITORED_AGENTS = [
  {
    key: "INTAKE",
    order: 1,
    responsibility: "Citizen submission intake",
    aliases: ["INTAKE", "TELEGRAM", "WF-01"],
  },
  {
    key: "ATLAS",
    order: 2,
    responsibility: "Workflow coordination",
    aliases: ["ATLAS", "COORDINATOR", "WF-02"],
  },
  {
    key: "VISION",
    order: 3,
    responsibility: "Image classification",
    aliases: ["VISION", "CLASSIFY", "WF-03"],
  },
  {
    key: "SCOUT",
    order: 4,
    responsibility: "Geographic resolution",
    aliases: ["SCOUT", "GEOCODE", "NOMINATIM", "WF-04"],
  },
  {
    key: "SENTINEL",
    order: 5,
    responsibility: "Severity assessment",
    aliases: ["SENTINEL", "SEVERITY", "WF-05"],
  },
  {
    key: "VERITAS",
    order: 6,
    responsibility: "Validation and duplicate detection",
    aliases: ["VERITAS", "DEDUP", "VERIFY", "WF-06"],
  },
  {
    key: "ROUTER",
    order: 7,
    responsibility: "Department routing and ticket creation",
    aliases: ["ROUTER", "DISPATCH", "TICKET", "WF-07"],
  },
];

const NAV_META = {
  live: { title: "Live Operations", view: "live" },
  map: { title: "Incident Map", view: "map" },
  aiIntel: { title: "AI Intelligence", view: "aiIntel" },
  agents: { title: "AI Agent Monitoring", view: "agents" },
  review: { title: "Review Queue", view: "review" },
  analytics: { title: "Analytics & Insights", view: "analytics" },
  track: { title: "Ticket Tracking", view: "track" },
  settings: {
    title: "Settings & Operational Readiness",
    view: "settings",
  },
};

const state = {
  theme: "dark", // Kept strictly in JS memory
  activeNav: "live",
  liveSubview: "overview",
  sidebarCollapsed: false,
  selectedCity: "Bengaluru",
  lastSyncText: "Awaiting sync",
  lastSuccessSyncText: null,
  lastHealthResult: null,
  isFetchingLive: false,
  issues: [],
  notifications: [],
  unreadNotifications: 0,
  isMockMode: false,
  mockTimerId: null,
  mockAdvanceTimerId: null,
  mockSeq: 0,
  isInitialLoad: true,
  apiReachable: false,
  selectedCategory: "all",
  searchQuery: "",
  sortBy: "newest",
  intel: {
    search: "",
    severity: "all",
    category: "all",
    status: "all",
    department: "all",
    dateRange: "all",
    sortBy: "time_desc",
    priorityCard: null,
    page: 1,
    pageSize: 10,
  },
  mapView: {
    search: "",
    severity: "all",
    category: "all",
    status: "all",
    department: "all",
    clusteringEnabled: true,
    densityEnabled: false,
    previewIssueId: null,
    noticeMessage: "",
  },
  selectedAgentKey: "INTAKE",
  agentsFilter: {
    search: "",
    status: "all",
    agent: "all",
    dateRange: "all",
  },
  reviewView: {
    search: "",
    severity: "all",
    category: "all",
    reason: "all",
    dupFilter: "all",
    department: "all",
    dateRange: "all",
    selectedIssueId: null,
    pendingDecision: null,
  },
  analytics: {
    range: "30d",
    customStart: "",
    customEnd: "",
  },
  track: {
    trackedTicketId: "",
    trackedIssue: null,
    pendingStatus: null,
    isLoading: false,
    errorMsg: "",
  },
  selectedIssueId: null,
  drawerIssueId: null,
  drawerPendingAction: null,
  knownIssueIds: null,
  newArrivalIds: new Set(),
  kpiDisplayed: { total: 0, high: 0, duplicates: 0, review: 0, avg: 0 },
  map: null,
  markersLayer: null,
  densityLayer: null,
  markersByIssueId: new Map(),
  renderedMapNodes: new Map(),
  hasFitInitialBounds: false,
  lastFocusedRow: null,
  ai: {
    overview: null,
    queueItems: [],
    riskSummary: null,
    cityInsights: null,
    statusFilter: "all",
    riskFilter: "all",
    operatorToken: "",
    currentIssueAnalyses: null,
    isBusy: false,
  },
};

const dom = {
  appLayout: document.getElementById("app-layout"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  sidebarCollapseBtn: document.getElementById("sidebar-collapse-btn"),
  sidebarMobileClose: document.getElementById("sidebar-mobile-close"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  sidebarLinks: [...document.querySelectorAll(".sidebar-link")],
  reviewNavBadge: document.getElementById("review-nav-badge"),
  breadcrumbCurrent: document.getElementById("breadcrumb-current"),
  topbarPageTitle: document.getElementById("topbar-page-title"),
  citySelector: document.getElementById("city-selector"),
  lastUpdatedLabel: document.getElementById("last-updated-label"),
  notificationsBtn: document.getElementById("notifications-btn"),
  notifBadge: document.getElementById("notif-badge"),
  notificationsPopover: document.getElementById("notifications-popover"),
  notifList: document.getElementById("notif-list"),
  notifClearBtn: document.getElementById("notif-clear-btn"),
  viewLive: document.getElementById("view-live"),
  subtabOverview: document.getElementById("subtab-overview"),
  subtabIntel: document.getElementById("subtab-intel"),
  subtabIntelCount: document.getElementById("subtab-intel-count"),
  liveSubviewOverview: document.getElementById("live-subview-overview"),
  liveSubviewIntel: document.getElementById("live-subview-intelligence"),
  openIntelShortcut: document.getElementById("open-intel-shortcut"),
  intelCity: document.getElementById("intel-city"),
  intelModeBadge: document.getElementById("intel-mode-badge"),
  intelSync: document.getElementById("intel-sync"),
  intelVisibleCount: document.getElementById("intel-visible-count"),
  intelFilterCount: document.getElementById("intel-filter-count"),
  prioCritical: document.getElementById("prio-critical"),
  prioCriticalCount: document.getElementById("prio-critical-count"),
  prioHigh: document.getElementById("prio-high"),
  prioHighCount: document.getElementById("prio-high-count"),
  prioPending: document.getElementById("prio-pending"),
  prioPendingCount: document.getElementById("prio-pending-count"),
  prioReceived: document.getElementById("prio-received"),
  prioReceivedCount: document.getElementById("prio-received-count"),
  intelTableSubtitle: document.getElementById("intel-table-subtitle"),
  intelClearFiltersBtn: document.getElementById("intel-clear-filters-btn"),
  intelSearchInput: document.getElementById("intel-search-input"),
  intelSeverityFilter: document.getElementById("intel-severity-filter"),
  intelCategoryFilter: document.getElementById("intel-category-filter"),
  intelStatusFilter: document.getElementById("intel-status-filter"),
  intelDepartmentFilter: document.getElementById("intel-department-filter"),
  intelDateFilter: document.getElementById("intel-date-filter"),
  intelSortSelect: document.getElementById("intel-sort-select"),
  intelSkeleton: document.getElementById("intel-skeleton"),
  intelErrorState: document.getElementById("intel-error-state"),
  intelErrorCopy: document.getElementById("intel-error-copy"),
  intelErrorMockBtn: document.getElementById("intel-error-mock-btn"),
  intelErrorRetryBtn: document.getElementById("intel-error-retry-btn"),
  intelEmptyState: document.getElementById("intel-empty-state"),
  intelEmptyCopy: document.getElementById("intel-empty-copy"),
  intelEmptyClearBtn: document.getElementById("intel-empty-clear-btn"),
  intelEmptyMockBtn: document.getElementById("intel-empty-mock-btn"),
  intelTableWrapper: document.getElementById("intel-table-wrapper"),
  intelTbody: document.getElementById("intel-tbody"),
  intelPagination: document.getElementById("intel-pagination"),
  intelPageInfo: document.getElementById("intel-page-info"),
  intelPageSize: document.getElementById("intel-page-size"),
  intelPrevBtn: document.getElementById("intel-prev-btn"),
  intelPageLabel: document.getElementById("intel-page-label"),
  intelNextBtn: document.getElementById("intel-next-btn"),
  viewReview: document.getElementById("view-review"),
  viewAnalytics: document.getElementById("view-analytics"),
  viewMap: document.getElementById("view-map"),
  anModeBadge: document.getElementById("an-mode-badge"),
  anRangeSelect: document.getElementById("an-range-select"),
  anCustomRange: document.getElementById("an-custom-range"),
  anDateStart: document.getElementById("an-date-start"),
  anDateEnd: document.getElementById("an-date-end"),
  anApplyCustomBtn: document.getElementById("an-apply-custom-btn"),
  anPeriodLabel: document.getElementById("an-period-label"),
  anDeltaLabel: document.getElementById("an-delta-label"),
  anTsCoverage: document.getElementById("an-ts-coverage"),
  anSync: document.getElementById("an-sync"),
  anDemoBanner: document.getElementById("an-demo-banner"),
  anErrorBanner: document.getElementById("an-error-banner"),
  anKpiTotal: document.getElementById("an-kpi-total"),
  anKpiTotalMeta: document.getElementById("an-kpi-total-meta"),
  anKpiHighsev: document.getElementById("an-kpi-highsev"),
  anKpiHighsevMeta: document.getElementById("an-kpi-highsev-meta"),
  anKpiReviewed: document.getElementById("an-kpi-reviewed"),
  anKpiReviewedMeta: document.getElementById("an-kpi-reviewed-meta"),
  anKpiDuprate: document.getElementById("an-kpi-duprate"),
  anKpiDuprateMeta: document.getElementById("an-kpi-duprate-meta"),
  anKpiAvgsev: document.getElementById("an-kpi-avgsev"),
  anKpiAvgsevMeta: document.getElementById("an-kpi-avgsev-meta"),
  anKpiDepts: document.getElementById("an-kpi-depts"),
  anKpiDeptsMeta: document.getElementById("an-kpi-depts-meta"),
  anVolumeReadout: document.getElementById("an-volume-readout"),
  anVolumeEmpty: document.getElementById("an-volume-empty"),
  anVolumeWrap: document.getElementById("an-volume-wrap"),
  anVolumeSvg: document.getElementById("an-volume-svg"),
  anHourlyReadout: document.getElementById("an-hourly-readout"),
  anHourlyEmpty: document.getElementById("an-hourly-empty"),
  anHourlyWrap: document.getElementById("an-hourly-wrap"),
  anHourlySvg: document.getElementById("an-hourly-svg"),
  anCatEmpty: document.getElementById("an-cat-empty"),
  anCatList: document.getElementById("an-cat-list"),
  anGeoSubtitle: document.getElementById("an-geo-subtitle"),
  anOpenMapBtn: document.getElementById("an-open-map-btn"),
  anGeoNote: document.getElementById("an-geo-note"),
  anGeoClusters: document.getElementById("an-geo-clusters"),
  anInsightsList: document.getElementById("an-insights-list"),
  anDeptEmpty: document.getElementById("an-dept-empty"),
  anDeptTableWrapper: document.getElementById("an-dept-table-wrapper"),
  anDeptTbody: document.getElementById("an-dept-tbody"),
  viewAgents: document.getElementById("view-agents"),
  viewAiIntel: document.getElementById("view-ai-intel"),
  aiModeBadge: document.getElementById("ai-mode-badge"),
  aiModelBadge: document.getElementById("ai-model-badge"),
  aiSourceBadge: document.getElementById("ai-source-badge"),
  aiRefreshBtn: document.getElementById("ai-refresh-btn"),
  aiBatchBtn: document.getElementById("ai-batch-btn"),
  aiStatusBanner: document.getElementById("ai-status-banner"),
  aiTokenInput: document.getElementById("ai-token-input"),
  aiTokenApplyBtn: document.getElementById("ai-token-apply-btn"),
  aiAuthState: document.getElementById("ai-auth-state"),
  aiKpiAnalyzed: document.getElementById("ai-kpi-analyzed"),
  aiKpiPending: document.getElementById("ai-kpi-pending"),
  aiKpiCompleted: document.getElementById("ai-kpi-completed"),
  aiKpiFailed: document.getElementById("ai-kpi-failed"),
  aiKpiHighRisk: document.getElementById("ai-kpi-high-risk"),
  aiKpiConfidence: document.getElementById("ai-kpi-confidence"),
  aiQueueStatusFilter: document.getElementById("ai-queue-status-filter"),
  aiQueueRiskFilter: document.getElementById("ai-queue-risk-filter"),
  aiRiskCritical: document.getElementById("ai-risk-critical"),
  aiRiskHigh: document.getElementById("ai-risk-high"),
  aiRiskMedium: document.getElementById("ai-risk-medium"),
  aiRiskLow: document.getElementById("ai-risk-low"),
  aiRiskVerify: document.getElementById("ai-risk-verify"),
  aiQueueEmpty: document.getElementById("ai-queue-empty"),
  aiQueueEmptyCopy: document.getElementById("ai-queue-empty-copy"),
  aiQueueList: document.getElementById("ai-queue-list"),
  aiCityRefreshBtn: document.getElementById("ai-city-refresh-btn"),
  aiCitySample: document.getElementById("ai-city-sample"),
  aiCityRange: document.getElementById("ai-city-range"),
  aiCityNarrative: document.getElementById("ai-city-narrative"),
  aiRecommendationsList: document.getElementById("ai-recommendations-list"),
  aiChatMessages: document.getElementById("ai-chat-messages"),
  aiChatForm: document.getElementById("ai-chat-form"),
  aiChatInput: document.getElementById("ai-chat-input"),
  aiChatSendBtn: document.getElementById("ai-chat-send-btn"),
  viewTrack: document.getElementById("view-track"),
  viewSettings: document.getElementById("view-settings"),
  settingsModeBadge: document.getElementById("settings-mode-badge"),
  settingsRecheckBtn: document.getElementById("settings-recheck-btn"),
  settingsThemeDark: document.getElementById("settings-theme-dark"),
  settingsThemeLight: document.getElementById("settings-theme-light"),
  settingsDemoToggleBtn: document.getElementById("settings-demo-toggle-btn"),
  settingsCitySelect: document.getElementById("settings-city-select"),
  settingsPollInterval: document.getElementById("settings-poll-interval"),
  settingsHealthChecked: document.getElementById("settings-health-checked"),
  settingsTicketApiUrl: document.getElementById("settings-ticket-api-url"),
  settingsTicketApiStatus: document.getElementById("settings-ticket-api-status"),
  settingsSupabaseConfig: document.getElementById("settings-supabase-config"),
  settingsSupabaseStatus: document.getElementById("settings-supabase-status"),
  settingsWebhookConfig: document.getElementById("settings-webhook-config"),
  settingsWebhookStatus: document.getElementById("settings-webhook-status"),
  settingsN8nStatus: document.getElementById("settings-n8n-status"),
  settingsActiveSource: document.getElementById("settings-active-source"),
  settingsLastSuccessSync: document.getElementById("settings-last-success-sync"),
  agentsScopePill: document.getElementById("agents-scope-pill"),
  agentsModeBadge: document.getElementById("agents-mode-badge"),
  agentsN8nApiState: document.getElementById("agents-n8n-api-state"),
  agentsDataSource: document.getElementById("agents-data-source"),
  agentsSync: document.getElementById("agents-sync"),
  agentsKpiTotal: document.getElementById("agents-kpi-total"),
  agentsKpiScopeNote: document.getElementById("agents-kpi-scope-note"),
  agentsKpiSuccess: document.getElementById("agents-kpi-success"),
  agentsKpiFailed: document.getElementById("agents-kpi-failed"),
  agentsKpiRate: document.getElementById("agents-kpi-rate"),
  agentsKpiDuration: document.getElementById("agents-kpi-duration"),
  agentsKpiDurationNote: document.getElementById("agents-kpi-duration-note"),
  agentsFlowList: document.getElementById("agents-flow-list"),
  agentsCardsGrid: document.getElementById("agents-cards-grid"),
  agentDetailStep: document.getElementById("agent-detail-step"),
  agentDetailName: document.getElementById("agent-detail-name"),
  agentDetailStatus: document.getElementById("agent-detail-status"),
  agentDetailRole: document.getElementById("agent-detail-role"),
  agentDetailExecs: document.getElementById("agent-detail-execs"),
  agentDetailSuccess: document.getElementById("agent-detail-success"),
  agentDetailFailed: document.getElementById("agent-detail-failed"),
  agentDetailDuration: document.getElementById("agent-detail-duration"),
  agentDetailLast: document.getElementById("agent-detail-last"),
  agentDetailError: document.getElementById("agent-detail-error"),
  agentDetailIncidents: document.getElementById("agent-detail-incidents"),
  agentDetailEvents: document.getElementById("agent-detail-events"),
  agentsExecCount: document.getElementById("agents-exec-count"),
  agentsExecActive: document.getElementById("agents-exec-active"),
  agentsExecClearBtn: document.getElementById("agents-exec-clear-btn"),
  agentsExecSearch: document.getElementById("agents-exec-search"),
  agentsExecStatus: document.getElementById("agents-exec-status"),
  agentsExecAgent: document.getElementById("agents-exec-agent"),
  agentsExecDate: document.getElementById("agents-exec-date"),
  agentsExecEmpty: document.getElementById("agents-exec-empty"),
  agentsExecEmptyCopy: document.getElementById("agents-exec-empty-copy"),
  agentsExecTableWrapper: document.getElementById("agents-exec-table-wrapper"),
  agentsExecTbody: document.getElementById("agents-exec-tbody"),
  viewPlaceholder: document.getElementById("view-placeholder"),
  overviewMapSlot: document.getElementById("overview-map-slot"),
  mapFrame: document.getElementById("map-frame"),
  mapviewMapSlot: document.getElementById("mapview-map-slot"),
  mapviewCity: document.getElementById("mapview-city"),
  mapviewModeBadge: document.getElementById("mapview-mode-badge"),
  mapviewSync: document.getElementById("mapview-sync"),
  mapviewPlottedCount: document.getElementById("mapview-plotted-count"),
  mapviewExcludedCount: document.getElementById("mapview-excluded-count"),
  mapClusterToggle: document.getElementById("map-cluster-toggle"),
  mapDensityToggle: document.getElementById("map-density-toggle"),
  mapFitBtn: document.getElementById("map-fit-btn"),
  mapResultCount: document.getElementById("map-result-count"),
  mapActiveFilters: document.getElementById("map-active-filters"),
  mapClearFiltersBtn: document.getElementById("map-clear-filters-btn"),
  mapSearchInput: document.getElementById("map-search-input"),
  mapSeverityFilter: document.getElementById("map-severity-filter"),
  mapCategoryFilter: document.getElementById("map-category-filter"),
  mapStatusFilter: document.getElementById("map-status-filter"),
  mapDepartmentFilter: document.getElementById("map-department-filter"),
  mapviewZoomReadout: document.getElementById("mapview-zoom-readout"),
  mapNoticeBanner: document.getElementById("map-notice-banner"),
  mapNoticeText: document.getElementById("map-notice-text"),
  mapNoticeClearBtn: document.getElementById("map-notice-clear-btn"),
  mapPreviewCard: document.getElementById("map-preview-card"),
  previewId: document.getElementById("preview-id"),
  previewCloseBtn: document.getElementById("preview-close-btn"),
  previewSeverity: document.getElementById("preview-severity"),
  previewSeverityLabel: document.getElementById("preview-severity-label"),
  previewStatus: document.getElementById("preview-status"),
  previewDescription: document.getElementById("preview-description"),
  previewCategory: document.getElementById("preview-category"),
  previewTicketId: document.getElementById("preview-ticket-id"),
  previewAddress: document.getElementById("preview-address"),
  previewDepartment: document.getElementById("preview-department"),
  previewTime: document.getElementById("preview-time"),
  previewInspectBtn: document.getElementById("preview-inspect-btn"),
  previewZoomBtn: document.getElementById("preview-zoom-btn"),
  geoValidCount: document.getElementById("geo-valid-count"),
  geoCriticalCount: document.getElementById("geo-critical-count"),
  geoTopCategory: document.getElementById("geo-top-category"),
  geoExcludedCount: document.getElementById("geo-excluded-count"),
  geoSummaryCopy: document.getElementById("geo-summary-copy"),
  geoClusterList: document.getElementById("geo-cluster-list"),
  geoUnlocatedNote: document.getElementById("geo-unlocated-note"),
  placeholderTitle: document.getElementById("placeholder-title"),
  placeholderDescription: document.getElementById("placeholder-description"),
  placeholderDetails: document.getElementById("placeholder-details"),
  placeholderReturnBtn: document.getElementById("placeholder-return-btn"),
  overviewCity: document.getElementById("overview-city"),
  overviewDate: document.getElementById("overview-date"),
  overviewMonitoring: document.getElementById("overview-monitoring"),
  overviewSync: document.getElementById("overview-sync"),
  healthCheckedAt: document.getElementById("health-checked-at"),
  healthN8nBadge: document.getElementById("health-n8n-badge"),
  healthN8nDetail: document.getElementById("health-n8n-detail"),
  healthSupabaseBadge: document.getElementById("health-supabase-badge"),
  healthSupabaseDetail: document.getElementById("health-supabase-detail"),
  healthTicketApiBadge: document.getElementById("health-ticketapi-badge"),
  healthTicketApiDetail: document.getElementById("health-ticketapi-detail"),
  statusDot: document.getElementById("status-dot"),
  pollLabel: document.getElementById("poll-label"),
  loadDemoBtn: document.getElementById("load-demo-btn"),
  loadDemoLabel: document.getElementById("load-demo-label"),
  clearDemoBtn: document.getElementById("clear-demo-btn"),
  emptyDemoBtn: document.getElementById("empty-demo-btn"),
  errorDemoBtn: document.getElementById("error-demo-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  retryBtn: document.getElementById("retry-btn"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  themeIcon: document.getElementById("theme-icon"),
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
  reviewSubtitle: document.getElementById("review-subtitle"),
  reviewModeBadge: document.getElementById("review-mode-badge"),
  reviewWebhookPill: document.getElementById("review-webhook-pill"),
  reviewDemoNote: document.getElementById("review-demo-note"),
  reviewKpiPending: document.getElementById("review-kpi-pending"),
  reviewKpiHighsev: document.getElementById("review-kpi-highsev"),
  reviewKpiDuplicates: document.getElementById("review-kpi-duplicates"),
  reviewKpiIncomplete: document.getElementById("review-kpi-incomplete"),
  reviewKpiReviewed: document.getElementById("review-kpi-reviewed"),
  reviewResultCount: document.getElementById("review-result-count"),
  reviewActiveFilters: document.getElementById("review-active-filters"),
  reviewClearFiltersBtn: document.getElementById("review-clear-filters-btn"),
  reviewSearch: document.getElementById("review-search"),
  reviewSeverity: document.getElementById("review-severity"),
  reviewCategory: document.getElementById("review-category"),
  reviewReason: document.getElementById("review-reason"),
  reviewDupFilter: document.getElementById("review-dup-filter"),
  reviewDepartment: document.getElementById("review-department"),
  reviewDate: document.getElementById("review-date"),
  reviewEmpty: document.getElementById("review-empty"),
  reviewEmptyCopy: document.getElementById("review-empty-copy"),
  reviewTableWrapper: document.getElementById("review-table-wrapper"),
  reviewTbody: document.getElementById("review-tbody"),
  rvEmptySelection: document.getElementById("rv-empty-selection"),
  rvDetailBody: document.getElementById("rv-detail-body"),
  rvId: document.getElementById("rv-id"),
  rvHumanBadge: document.getElementById("rv-human-badge"),
  rvOpenDrawerBtn: document.getElementById("rv-open-drawer-btn"),
  rvLocateBtn: document.getElementById("rv-locate-btn"),
  rvSeverity: document.getElementById("rv-severity"),
  rvSeveritySource: document.getElementById("rv-severity-source"),
  rvStatus: document.getElementById("rv-status"),
  rvConfidenceBadge: document.getElementById("rv-confidence-badge"),
  rvMedia: document.getElementById("rv-media"),
  rvDescription: document.getElementById("rv-description"),
  rvAiClass: document.getElementById("rv-ai-class"),
  rvDepartment: document.getElementById("rv-department"),
  rvSeverityReason: document.getElementById("rv-severity-reason"),
  rvCoords: document.getElementById("rv-coords"),
  rvWarningsList: document.getElementById("rv-warnings-list"),
  rvDupStatus: document.getElementById("rv-dup-status"),
  rvDupParent: document.getElementById("rv-dup-parent"),
  rvDupComparison: document.getElementById("rv-dup-comparison"),
  rvDupInspectBtn: document.getElementById("rv-dup-inspect-btn"),
  rvWorkflowEvents: document.getElementById("rv-workflow-events"),
  rvDecisionModeTag: document.getElementById("rv-decision-mode-tag"),
  rvCategorySelect: document.getElementById("rv-category-select"),
  rvBtnApprove: document.getElementById("rv-btn-approve"),
  rvBtnRequestInfo: document.getElementById("rv-btn-request-info"),
  rvBtnReject: document.getElementById("rv-btn-reject"),
  rvBtnConfirmDup: document.getElementById("rv-btn-confirm-dup"),
  rvBtnEscalate: document.getElementById("rv-btn-escalate"),
  rvDecisionNote: document.getElementById("rv-decision-note"),
  rvConfirmBox: document.getElementById("rv-confirm-box"),
  rvConfirmText: document.getElementById("rv-confirm-text"),
  rvConfirmCancel: document.getElementById("rv-confirm-cancel"),
  rvConfirmProceed: document.getElementById("rv-confirm-proceed"),
  rvActionStatus: document.getElementById("rv-action-status"),
  rvAuditList: document.getElementById("rv-audit-list"),
  trackCity: document.getElementById("track-city"),
  trackModeBadge: document.getElementById("track-mode-badge"),
  trackApiBadge: document.getElementById("track-api-badge"),
  trackSync: document.getElementById("track-sync"),
  trackDemoBanner: document.getElementById("track-demo-banner"),
  trackForm: document.getElementById("track-form"),
  trackInput: document.getElementById("track-input"),
  trackClearBtn: document.getElementById("track-clear-btn"),
  trackSubmitBtn: document.getElementById("track-submit-btn"),
  trackDirectoryHint: document.getElementById("track-directory-hint"),
  trackSamples: document.getElementById("track-samples"),
  trackLoading: document.getElementById("track-loading"),
  trackError: document.getElementById("track-error"),
  trackErrorCopy: document.getElementById("track-error-copy"),
  trackEmpty: document.getElementById("track-empty"),
  trackNotFound: document.getElementById("track-not-found"),
  trackNotFoundCopy: document.getElementById("track-not-found-copy"),
  trackResult: document.getElementById("track-result"),
  trackTicketId: document.getElementById("track-ticket-id"),
  trackStatusBadge: document.getElementById("track-status-badge"),
  trackSeverityBadge: document.getElementById("track-severity-badge"),
  trackCitizenBanner: document.getElementById("track-citizen-banner"),
  trackCitizenStage: document.getElementById("track-citizen-stage"),
  trackCitizenCopy: document.getElementById("track-citizen-copy"),
  trackDepartment: document.getElementById("track-department"),
  trackCategory: document.getElementById("track-category"),
  trackSubmittedAt: document.getElementById("track-submitted-at"),
  trackUpdatedAt: document.getElementById("track-updated-at"),
  trackSeverityReason: document.getElementById("track-severity-reason"),
  trackAddress: document.getElementById("track-address"),
  trackDescription: document.getElementById("track-description"),
  trackTimelineSource: document.getElementById("track-timeline-source"),
  trackTimeline: document.getElementById("track-timeline"),
  trackTimelineNote: document.getElementById("track-timeline-note"),
  trackOperatorPanel: document.getElementById("track-operator-panel"),
  trackOpModeNote: document.getElementById("track-op-mode-note"),
  trackOpIncidentRef: document.getElementById("track-op-incident-ref"),
  trackOpReviewState: document.getElementById("track-op-review-state"),
  trackOpRawStatus: document.getElementById("track-op-raw-status"),
  trackOpRefreshBtn: document.getElementById("track-op-refresh-btn"),
  trackOpDrawerBtn: document.getElementById("track-op-drawer-btn"),
  trackOpMapBtn: document.getElementById("track-op-map-btn"),
  trackOpReviewBtn: document.getElementById("track-op-review-btn"),
  trackOpStatusGroup: document.getElementById("track-op-status-group"),
  trackOpStatusSelect: document.getElementById("track-op-status-select"),
  trackOpStatusBtn: document.getElementById("track-op-status-btn"),
  trackOpApiNote: document.getElementById("track-op-api-note"),
  trackOpConfirmBox: document.getElementById("track-op-confirm-box"),
  trackOpConfirmText: document.getElementById("track-op-confirm-text"),
  trackOpConfirmCancel: document.getElementById("track-op-confirm-cancel"),
  trackOpConfirmProceed: document.getElementById("track-op-confirm-proceed"),
  trackOpStatusMsg: document.getElementById("track-op-status-msg"),
  drawer: document.getElementById("ticket-drawer"),
  drawerCloseBtn: document.getElementById("drawer-close-btn"),
  drawerModeChip: document.getElementById("drawer-mode-chip"),
  drawerTicketId: document.getElementById("drawer-ticket-id"),
  drawerFullId: document.getElementById("drawer-full-id"),
  drawerReportedTime: document.getElementById("drawer-reported-time"),
  drawerSeverityBadge: document.getElementById("drawer-severity-badge"),
  drawerSeveritySource: document.getElementById("drawer-severity-source"),
  drawerStatusBadge: document.getElementById("drawer-status-badge"),
  drawerCategoryChip: document.getElementById("drawer-category-chip"),
  drawerCopyIdBtn: document.getElementById("drawer-copy-id-btn"),
  drawerLocateBtn: document.getElementById("drawer-locate-btn"),
  drawerTicketFetchBtn: document.getElementById("drawer-ticket-fetch-btn"),
  drawerStatusSelect: document.getElementById("drawer-status-select"),
  drawerStatusApplyBtn: document.getElementById("drawer-status-apply-btn"),
  drawerTicketApiNote: document.getElementById("drawer-ticket-api-note"),
  drawerReviewApproveBtn: document.getElementById("drawer-review-approve-btn"),
  drawerReviewFlagBtn: document.getElementById("drawer-review-flag-btn"),
  drawerWebhookNote: document.getElementById("drawer-webhook-note"),
  drawerConfirmBox: document.getElementById("drawer-confirm-box"),
  drawerConfirmText: document.getElementById("drawer-confirm-text"),
  drawerConfirmCancel: document.getElementById("drawer-confirm-cancel"),
  drawerConfirmProceed: document.getElementById("drawer-confirm-proceed"),
  drawerActionStatus: document.getElementById("drawer-action-status"),
  drawerLiveTicketCard: document.getElementById("drawer-live-ticket-card"),
  drawerLiveTicketState: document.getElementById("drawer-live-ticket-state"),
  drawerLiveTicketDetail: document.getElementById("drawer-live-ticket-detail"),
  drawerMedia: document.getElementById("drawer-media"),
  drawerDescCategory: document.getElementById("drawer-desc-category"),
  drawerCategoryLabel: document.getElementById("drawer-category-label"),
  drawerConfidencePct: document.getElementById("drawer-confidence-pct"),
  drawerConfidenceFill: document.getElementById("drawer-confidence-fill"),
  drawerVisionClass: document.getElementById("drawer-vision-class"),
  drawerAiSeverity: document.getElementById("drawer-ai-severity"),
  drawerAiSummary: document.getElementById("drawer-ai-summary"),
  drawerGeminiCard: document.getElementById("drawer-gemini-card"),
  drawerAiBadge: document.getElementById("drawer-ai-badge"),
  drawerAiAnalyzeBtn: document.getElementById("drawer-ai-analyze-btn"),
  drawerAiReanalyzeBtn: document.getElementById("drawer-ai-reanalyze-btn"),
  drawerAiConflictBanner: document.getElementById("drawer-ai-conflict-banner"),
  drawerAiBody: document.getElementById("drawer-ai-body"),
  drawerAiIncSummary: document.getElementById("drawer-ai-inc-summary"),
  drawerAiProblem: document.getElementById("drawer-ai-problem"),
  drawerAiRootCause: document.getElementById("drawer-ai-root-cause"),
  drawerAiImpact: document.getElementById("drawer-ai-impact"),
  drawerAiRisk: document.getElementById("drawer-ai-risk"),
  drawerAiPriority: document.getElementById("drawer-ai-priority"),
  drawerAiDept: document.getElementById("drawer-ai-dept"),
  drawerAiUrgency: document.getElementById("drawer-ai-urgency"),
  drawerAiConf: document.getElementById("drawer-ai-conf"),
  drawerAiMeta: document.getElementById("drawer-ai-meta"),
  drawerAiImageWrap: document.getElementById("drawer-ai-image-wrap"),
  drawerAiImageObs: document.getElementById("drawer-ai-image-obs"),
  drawerAiActionsList: document.getElementById("drawer-ai-actions-list"),
  drawerAiMissingList: document.getElementById("drawer-ai-missing-list"),
  drawerAiStatusMsg: document.getElementById("drawer-ai-status-msg"),
  drawerAiHistoryList: document.getElementById("drawer-ai-history-list"),
  drawerDepartment: document.getElementById("drawer-department"),
  drawerTicketRef: document.getElementById("drawer-ticket-ref"),
  drawerSeverityReason: document.getElementById("drawer-severity-reason"),
  drawerAddress: document.getElementById("drawer-address"),
  drawerDescription: document.getElementById("drawer-description"),
  drawerCoords: document.getElementById("drawer-coords"),
  drawerCoordsStatus: document.getElementById("drawer-coords-status"),
  drawerGeoAddress: document.getElementById("drawer-geo-address"),
  drawerGeoLocateBtn: document.getElementById("drawer-geo-locate-btn"),
  drawerDupFlag: document.getElementById("drawer-dup-flag"),
  drawerDupRef: document.getElementById("drawer-dup-ref"),
  drawerReviewFlag: document.getElementById("drawer-review-flag"),
  drawerVerifiedInfo: document.getElementById("drawer-verified-info"),
  drawerWarningsList: document.getElementById("drawer-warnings-list"),
  drawerDeptDetail: document.getElementById("drawer-dept-detail"),
  drawerTicketMetaId: document.getElementById("drawer-ticket-meta-id"),
  drawerTicketStatus: document.getElementById("drawer-ticket-status"),
  drawerCreatedExact: document.getElementById("drawer-created-exact"),
  drawerTicketHistoryNote: document.getElementById("drawer-ticket-history-note"),
  drawerTelegramMsg: document.getElementById("drawer-telegram-msg"),
  drawerTelegramMeta: document.getElementById("drawer-telegram-meta"),
  drawerTimeline: document.getElementById("drawer-timeline"),
  toastStack: document.getElementById("toast-stack"),
};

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
  dom.themeIcon.replaceChildren(createLucideIcon(isLight ? "moon" : "sun"));
  if (dom.settingsThemeDark && dom.settingsThemeLight) {
    dom.settingsThemeDark.classList.toggle("is-active", !isLight);
    dom.settingsThemeDark.setAttribute("aria-pressed", String(!isLight));
    dom.settingsThemeLight.classList.toggle("is-active", isLight);
    dom.settingsThemeLight.setAttribute("aria-pressed", String(isLight));
  }
}

function setMobileNavOpen(open) {
  dom.appLayout.classList.toggle("is-mobile-nav-open", open);
  dom.sidebarBackdrop.hidden = !open;
  dom.mobileMenuBtn.setAttribute("aria-expanded", String(open));
}

function toggleSidebarCollapse() {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  dom.appLayout.classList.toggle("is-sidebar-collapsed", state.sidebarCollapsed);
  dom.sidebarCollapseBtn.setAttribute("aria-expanded", String(!state.sidebarCollapsed));
  const label = state.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar";
  dom.sidebarCollapseBtn.setAttribute("aria-label", label);
  dom.sidebarCollapseBtn.setAttribute("data-tooltip", label);
  if (state.map) {
    setTimeout(() => state.map.invalidateSize(), 200);
  }
}

function renderPlaceholderView(navKey) {
  const meta = NAV_META[navKey] || NAV_META.map;
  dom.placeholderTitle.textContent = meta.title;
  dom.placeholderDescription.textContent = meta.description || "";
  dom.placeholderDetails.replaceChildren();

  const items =
    navKey === "settings"
      ? [
          { label: "Ticket API URL", value: CONFIG.TICKET_API_URL || "Not set" },
          { label: "Poll Interval", value: `${Math.round(POLL_INTERVAL_MS / 1000)}s` },
          { label: "Review Webhook", value: CONFIG.REVIEW_WEBHOOK_URL ? "Configured" : "Not configured" },
          { label: "Active City (Mock)", value: state.selectedCity },
        ]
      : [
          { label: "Target Release", value: "Milestone 03" },
          { label: "Current Incidents", value: String(state.issues.length) },
          { label: "Data Mode", value: state.isMockMode ? "DEMO / SIMULATED" : "Live Polling" },
        ];

  for (const item of items) {
    const box = document.createElement("div");
    box.className = "placeholder-kv";
    const span = document.createElement("span");
    span.textContent = item.label;
    const strong = document.createElement("strong");
    strong.textContent = item.value;
    box.append(span, strong);
    dom.placeholderDetails.appendChild(box);
  }
}

function syncMapContainerHost() {
  if (!dom.mapFrame || !dom.overviewMapSlot || !dom.mapviewMapSlot) return;
  const targetSlot = state.activeNav === "map" ? dom.mapviewMapSlot : dom.overviewMapSlot;
  if (dom.mapFrame.parentElement !== targetSlot) {
    targetSlot.appendChild(dom.mapFrame);
  }
  if (state.map) {
    requestAnimationFrame(() => {
      state.map.invalidateSize();
      renderActiveMapLayer(false);
    });
  }
}

function maskEndpointForDisplay(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const cleanPath = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "";
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return trimmed.split("?")[0];
  }
}

function renderSettingsView() {
  if (!dom.viewSettings) return;

  const hasTicketApi = Boolean((CONFIG.TICKET_API_URL || "").trim());
  const hasSupabase = Boolean((CONFIG.SUPABASE_URL || "").trim() && (CONFIG.SUPABASE_ANON_KEY || "").trim());
  const hasWebhook = Boolean((CONFIG.REVIEW_WEBHOOK_URL || "").trim());
  const isLight = state.theme === "light";

  if (dom.settingsModeBadge) {
    if (state.isMockMode) {
      dom.settingsModeBadge.textContent = "DEMO / SIMULATED";
      dom.settingsModeBadge.className = "intel-meta-chip is-demo";
    } else if (state.apiReachable) {
      dom.settingsModeBadge.textContent = "Live Monitoring";
      dom.settingsModeBadge.className = "intel-meta-chip is-live";
    } else {
      dom.settingsModeBadge.textContent = state.isInitialLoad ? "Connecting…" : "API Disconnected";
      dom.settingsModeBadge.className = `intel-meta-chip${state.isInitialLoad ? "" : " is-error"}`;
    }
  }

  if (dom.settingsThemeDark && dom.settingsThemeLight) {
    dom.settingsThemeDark.classList.toggle("is-active", !isLight);
    dom.settingsThemeDark.setAttribute("aria-pressed", String(!isLight));
    dom.settingsThemeLight.classList.toggle("is-active", isLight);
    dom.settingsThemeLight.setAttribute("aria-pressed", String(isLight));
  }

  if (dom.settingsDemoToggleBtn) {
    dom.settingsDemoToggleBtn.textContent = state.isMockMode ? "Exit Demo Mode" : "Enable Demo Mode";
  }

  if (dom.settingsCitySelect && dom.settingsCitySelect.value !== state.selectedCity) {
    dom.settingsCitySelect.value = state.selectedCity;
  }

  if (dom.settingsPollInterval) {
    const pollSec = Math.round(POLL_INTERVAL_MS / 1000);
    const mockSec = Math.round(MOCK_ARRIVAL_INTERVAL_MS / 1000);
    dom.settingsPollInterval.textContent = `${pollSec}s live poll / ${mockSec}s mock stream`;
  }

  if (dom.settingsTicketApiUrl) {
    dom.settingsTicketApiUrl.textContent = hasTicketApi
      ? maskEndpointForDisplay(CONFIG.TICKET_API_URL)
      : "Not configured in dashboard/config.js";
  }

  if (dom.settingsSupabaseConfig) {
    dom.settingsSupabaseConfig.textContent = hasSupabase
      ? `${maskEndpointForDisplay(CONFIG.SUPABASE_URL)} (anon key hidden)`
      : CONFIG.SUPABASE_URL
        ? `${maskEndpointForDisplay(CONFIG.SUPABASE_URL)} (missing anon key)`
        : "Not configured in dashboard/config.js";
  }

  if (dom.settingsWebhookConfig) {
    dom.settingsWebhookConfig.textContent = hasWebhook
      ? `${maskEndpointForDisplay(CONFIG.REVIEW_WEBHOOK_URL)} (POST webhook)`
      : "Not configured in dashboard/config.js";
  }

  if (dom.settingsWebhookStatus) {
    dom.settingsWebhookStatus.className = `health-badge ${hasWebhook ? "is-unverified" : "is-unverified"}`;
    dom.settingsWebhookStatus.textContent = state.isMockMode
      ? "Simulated"
      : hasWebhook
        ? "Configured"
        : "Unconfigured";
  }

  const health = state.lastHealthResult;
  const applySettingsHealth = (el, info) => {
    if (!el || !info) return;
    const statusMap = {
      ok: "is-ok",
      demo: "is-demo",
      warn: "is-warn",
      down: "is-down",
      unverified: "is-unverified",
    };
    el.className = `health-badge ${statusMap[info.status] || "is-unverified"}`;
    el.textContent = info.label;
  };
  if (health) {
    applySettingsHealth(dom.settingsTicketApiStatus, health.ticketApi);
    applySettingsHealth(dom.settingsSupabaseStatus, health.supabase);
    applySettingsHealth(dom.settingsN8nStatus, health.n8n);
  }

  if (dom.settingsHealthChecked && dom.healthCheckedAt) {
    dom.settingsHealthChecked.textContent = dom.healthCheckedAt.textContent || "Checking…";
  }

  if (dom.settingsActiveSource) {
    if (state.isMockMode) {
      dom.settingsActiveSource.textContent = "Simulated Client Dataset";
    } else if (hasSupabase) {
      const tbl = DATA.getActiveSupabaseTable ? DATA.getActiveSupabaseTable() : null;
      dom.settingsActiveSource.textContent = tbl
        ? `Supabase REST API (${tbl})`
        : "Supabase REST API (civic_reports / issues)";
    } else if (hasTicketApi) {
      dom.settingsActiveSource.textContent = "FastAPI Ticket API (/tickets)";
    } else {
      dom.settingsActiveSource.textContent = "No live backend configured";
    }
  }

  if (dom.settingsLastSuccessSync) {
    dom.settingsLastSuccessSync.textContent =
      state.lastSuccessSyncText || "No live sync completed yet";
  }
}

function getHashForRoute(navKey, subview = state.liveSubview) {
  if (navKey === "live") {
    return subview === "intelligence" ? "#live/intelligence" : "#live";
  }
  if (navKey === "aiIntel") {
    return "#ai-intel";
  }
  return NAV_META[navKey] ? `#${navKey}` : "#live";
}

function parseHashRoute(hashStr = window.location.hash) {
  const cleaned = String(hashStr || "").replace(/^#/, "").trim().toLowerCase();
  if (!cleaned || cleaned === "live" || cleaned === "overview") {
    return { nav: "live", sub: "overview" };
  }
  if (cleaned === "live/intelligence" || cleaned === "intelligence") {
    return { nav: "live", sub: "intelligence" };
  }
  if (cleaned === "ai-intel" || cleaned === "aiintel") {
    return { nav: "aiIntel", sub: state.liveSubview };
  }
  if (NAV_META[cleaned]) {
    return { nav: cleaned, sub: state.liveSubview };
  }
  return { nav: "live", sub: "overview" };
}

function syncRouteHash(navKey, subview = state.liveSubview) {
  const targetHash = getHashForRoute(navKey, subview);
  if (window.location.hash !== targetHash) {
    try {
      history.pushState({ nav: navKey, sub: subview }, "", targetHash);
    } catch {
      window.location.hash = targetHash;
    }
  }
}

function navigateTo(navKey, { updateHash = true } = {}) {
  const resolvedKey = NAV_META[navKey] ? navKey : "live";
  const meta = NAV_META[resolvedKey];
  state.activeNav = resolvedKey;

  for (const link of dom.sidebarLinks) {
    const active = link.dataset.nav === resolvedKey;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  dom.breadcrumbCurrent.textContent = meta.title;
  dom.topbarPageTitle.textContent = meta.title;

  dom.viewLive.hidden = meta.view !== "live";
  dom.viewMap.hidden = meta.view !== "map";
  if (dom.viewAiIntel) dom.viewAiIntel.hidden = meta.view !== "aiIntel";
  dom.viewAgents.hidden = meta.view !== "agents";
  dom.viewReview.hidden = meta.view !== "review";
  dom.viewAnalytics.hidden = meta.view !== "analytics";
  dom.viewTrack.hidden = meta.view !== "track";
  if (dom.viewSettings) dom.viewSettings.hidden = meta.view !== "settings";
  dom.viewPlaceholder.hidden = meta.view !== "placeholder";

  if (meta.view === "aiIntel") {
    loadAiIntelligenceView();
  }

  if (meta.view === "placeholder") {
    renderPlaceholderView(resolvedKey);
  }

  if (meta.view === "settings") {
    renderSettingsView();
  }

  if (meta.view === "agents") {
    renderAgentMonitoringView();
  }

  if (meta.view === "analytics") {
    renderAnalyticsView();
  }

  if (meta.view === "track") {
    renderTrackViewMeta();
  }

  if (meta.view === "live") {
    if (state.liveSubview === "intelligence") {
      dom.breadcrumbCurrent.textContent = "Incident Intelligence";
      dom.topbarPageTitle.textContent = "Incident Intelligence";
    }
    if (state.liveSubview === "overview") {
      syncMapContainerHost();
    }
  }

  if (meta.view === "map") {
    renderMapView();
    syncMapContainerHost();
  }

  if (updateHash) {
    syncRouteHash(resolvedKey, state.liveSubview);
  }

  setMobileNavOpen(false);
}

function switchLiveSubview(subview, { updateHash = true } = {}) {
  state.liveSubview = subview === "intelligence" ? "intelligence" : "overview";
  const isIntel = state.liveSubview === "intelligence";

  dom.liveSubviewOverview.hidden = isIntel;
  dom.liveSubviewIntel.hidden = !isIntel;

  dom.subtabOverview.classList.toggle("is-active", !isIntel);
  dom.subtabOverview.setAttribute("aria-selected", String(!isIntel));
  dom.subtabIntel.classList.toggle("is-active", isIntel);
  dom.subtabIntel.setAttribute("aria-selected", String(isIntel));

  if (state.activeNav === "live") {
    const label = isIntel ? "Incident Intelligence" : "Live Operations";
    dom.breadcrumbCurrent.textContent = label;
    dom.topbarPageTitle.textContent = label;
    if (updateHash) {
      syncRouteHash("live", state.liveSubview);
    }
  }

  if (!isIntel && state.activeNav === "live") {
    syncMapContainerHost();
  }
}

function updateOverviewMetadata({ syncText } = {}) {
  dom.overviewCity.textContent = state.selectedCity;
  dom.overviewDate.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  if (state.isMockMode) {
    dom.overviewMonitoring.textContent = "DEMO / SIMULATED";
  } else if (state.apiReachable) {
    dom.overviewMonitoring.textContent = "Live Monitoring";
  } else if (state.isInitialLoad) {
    dom.overviewMonitoring.textContent = "Connecting…";
  } else {
    dom.overviewMonitoring.textContent = "API Disconnected";
  }

  if (syncText) {
    state.lastSyncText = syncText;
    dom.overviewSync.textContent = syncText;
    dom.lastUpdatedLabel.textContent = `Last sync: ${syncText}`;
  }
  dom.intelCity.textContent = state.selectedCity;
  dom.intelSync.textContent = state.lastSyncText;
  if (dom.mapviewCity) dom.mapviewCity.textContent = state.selectedCity;
  if (dom.mapviewSync) dom.mapviewSync.textContent = state.lastSyncText;
}

function applyHealthBadge(badgeEl, detailEl, info) {
  badgeEl.className = "health-badge";
  const statusMap = {
    ok: "is-ok",
    demo: "is-demo",
    warn: "is-warn",
    down: "is-down",
    unverified: "is-unverified",
  };
  badgeEl.classList.add(statusMap[info.status] || "is-unverified");
  badgeEl.textContent = info.label;
  detailEl.textContent = info.detail;
}

async function refreshSystemHealth() {
  if (!DATA || typeof DATA.checkSystemHealth !== "function") return;
  const result = await DATA.checkSystemHealth({ isMockMode: state.isMockMode });
  if (!state.isMockMode && result.supabase?.status === "ok") {
    const syncPart = state.lastSuccessSyncText ? `Sync ${state.lastSuccessSyncText}` : "Probe ok";
    result.supabase = {
      ...result.supabase,
      detail: `Read success · ${state.issues.length} records · ${syncPart}`,
    };
  }
  state.lastHealthResult = result;
  applyHealthBadge(dom.healthN8nBadge, dom.healthN8nDetail, result.n8n);
  applyHealthBadge(dom.healthSupabaseBadge, dom.healthSupabaseDetail, result.supabase);
  applyHealthBadge(dom.healthTicketApiBadge, dom.healthTicketApiDetail, result.ticketApi);
  dom.healthCheckedAt.textContent = `Last checked: ${new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date())}`;
  renderSettingsView();
}

function pushNotification(text) {
  state.notifications.unshift({
    text,
    time: new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date()),
  });
  if (state.notifications.length > 20) {
    state.notifications.length = 20;
  }
  state.unreadNotifications += 1;
  renderNotifications();
}

function renderNotifications() {
  dom.notifBadge.textContent = String(state.unreadNotifications);
  dom.notifBadge.hidden = state.unreadNotifications === 0;

  dom.notifList.replaceChildren();
  if (state.notifications.length === 0) {
    const li = document.createElement("li");
    li.className = "notif-empty";
    li.textContent = "No recent alerts.";
    dom.notifList.appendChild(li);
    return;
  }

  for (const item of state.notifications) {
    const li = document.createElement("li");
    li.className = "notif-item";
    const msg = document.createElement("span");
    msg.textContent = item.text;
    const ts = document.createElement("span");
    ts.className = "notif-item-time";
    ts.textContent = item.time;
    li.append(msg, ts);
    dom.notifList.appendChild(li);
  }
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

  state.densityLayer = L.layerGroup().addTo(state.map);
  state.markersLayer = L.layerGroup().addTo(state.map);

  state.map.on("zoomend", () => {
    if (dom.mapviewZoomReadout) {
      dom.mapviewZoomReadout.textContent = `Zoom: ${state.map.getZoom()}`;
    }
    if (state.issues.length > 0) {
      renderActiveMapLayer(false);
    }
  });
}

function getCategoryMeta(category) {
  const key = String(category || "other").toLowerCase();
  if (CATEGORY_META[key]) {
    return CATEGORY_META[key];
  }
  const formatted = key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: formatted, icon: "tag", color: "#94A3B8" };
}

function createCategoryBadgeContent(category) {
  const meta = getCategoryMeta(category);
  const span = document.createElement("span");
  span.className = "category-cell";
  span.append(createLucideIcon(meta.icon, "category-icon"), document.createTextNode(meta.label));
  return span;
}

function clampSeverity(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.min(5, Math.max(1, Math.round(num)));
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

  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function formatAbsoluteTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function findOriginalIssue(duplicateIssue) {
  if (duplicateIssue.duplicate_of) {
    const byId = state.issues.find((item) => item.id === duplicateIssue.duplicate_of);
    if (byId) return byId;
  }
  if (duplicateIssue.ticket_id) {
    const byTicket = state.issues.find(
      (item) =>
        item.id !== duplicateIssue.id &&
        !item.is_duplicate &&
        item.ticket_id === duplicateIssue.ticket_id
    );
    if (byTicket) return byTicket;
  }
  return null;
}

function buildStatusBadge(issue, { interactiveDuplicate = true } = {}) {
  const status = issue.status || "received";
  const pill = document.createElement("span");
  pill.className = `status-pill status-${status}`;

  if (status === "received") {
    const spinner = document.createElement("span");
    spinner.className = "status-spinner";
    spinner.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = "Processing";
    pill.append(spinner, label);
    return pill;
  }

  if (status === "ticketed") {
    pill.textContent = "Ticketed";
    return pill;
  }

  if (status === "needs_review") {
    pill.textContent = "Needs Review";
    return pill;
  }

  if (status === "failed") {
    pill.textContent = "Failed";
    return pill;
  }

  if (status === "duplicate") {
    const original = findOriginalIssue(issue);
    const refTicketId = original?.ticket_id || issue.ticket_id;

    if (refTicketId && original && interactiveDuplicate) {
      const prefix = document.createElement("span");
      prefix.textContent = "Duplicate of ";
      const linkBtn = document.createElement("button");
      linkBtn.type = "button";
      linkBtn.className = "dup-link";
      linkBtn.textContent = refTicketId;
      linkBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        jumpToIssue(original.id);
      });
      pill.append(prefix, linkBtn);
    } else if (refTicketId) {
      pill.textContent = `Duplicate of ${refTicketId}`;
    } else {
      pill.textContent = "Duplicate";
    }
    return pill;
  }

  pill.textContent = status.replace(/_/g, " ");
  return pill;
}

function normalizeAgentStepStatus(rawStatus) {
  const s = String(rawStatus || "").trim().toLowerCase();
  if (["done", "ok", "completed", "complete", "success"].includes(s)) return "done";
  if (["active", "running", "processing", "in_progress"].includes(s)) return "active";
  return "waiting";
}

function extractAgentStateMap(issue) {
  const map = new Map();
  for (const agent of AGENTS) {
    map.set(agent, "waiting");
  }

  if (!issue || !Array.isArray(issue.workflow_log)) {
    return map;
  }

  for (const entry of issue.workflow_log) {
    const rawAgent = String(entry.agent || "").toUpperCase();
    const matchedAgent = AGENTS.find((name) => rawAgent.includes(name));
    if (matchedAgent) {
      map.set(matchedAgent, normalizeAgentStepStatus(entry.status));
    }
  }
  return map;
}

function countAgentCompletions(issues) {
  const counts = new Map(AGENTS.map((a) => [a, 0]));
  for (const issue of issues) {
    if (!Array.isArray(issue.workflow_log)) continue;
    for (const entry of issue.workflow_log) {
      const rawAgent = String(entry.agent || "").toUpperCase();
      const matched = AGENTS.find((name) => rawAgent.includes(name));
      if (matched && normalizeAgentStepStatus(entry.status) === "done") {
        counts.set(matched, (counts.get(matched) || 0) + 1);
      }
    }
  }
  return counts;
}

function renderPipeline(issues) {
  const focusIssue =
    (state.selectedIssueId && issues.find((i) => i.id === state.selectedIssueId)) ||
    issues[0] ||
    null;

  const agentStates = extractAgentStateMap(focusIssue);
  const completionCounts = countAgentCompletions(issues);

  dom.pipelineNodes.replaceChildren();
  AGENTS.forEach((agent, index) => {
    const agentState = agentStates.get(agent) || "waiting";

    const li = document.createElement("li");
    li.className = "pipeline-item";

    const chip = document.createElement("span");
    chip.className = `pipeline-chip is-${agentState}`;
    chip.setAttribute("data-tooltip", `${agent}: ${agentState}`);

    const dot = document.createElement("span");
    dot.className = `pipeline-dot is-${agentState}`;
    dot.setAttribute("aria-hidden", "true");

    const name = document.createElement("span");
    name.textContent = agent;

    const count = document.createElement("span");
    count.className = "pipeline-count";
    count.textContent = String(completionCounts.get(agent) || 0);

    chip.append(dot, name, count);
    li.appendChild(chip);

    if (index < AGENTS.length - 1) {
      const nextAgent = AGENTS[index + 1];
      const nextState = agentStates.get(nextAgent) || "waiting";
      const connector = document.createElement("span");
      connector.className = "pipeline-connector";
      connector.setAttribute("aria-hidden", "true");

      if (agentState === "done" && nextState === "done") {
        connector.classList.add("is-done");
      } else if (agentState === "done" && nextState === "active") {
        connector.classList.add("is-active");
      } else if (agentState === "active") {
        connector.classList.add("is-active");
      }

      const fill = document.createElement("span");
      fill.className = "pipeline-connector-fill";
      connector.appendChild(fill);
      li.appendChild(connector);
    }

    dom.pipelineNodes.appendChild(li);
  });

  if (!focusIssue) {
    dom.pipelineSummary.textContent = "7 agents standing by for incoming Telegram reports";
  } else if (!Array.isArray(focusIssue.workflow_log)) {
    dom.pipelineSummary.textContent = `Tracking ${focusIssue.ticket_id || focusIssue.id} (workflow_log unavailable)`;
  } else {
    const doneCount = AGENTS.filter((a) => agentStates.get(a) === "done").length;
    const activeAgent = AGENTS.find((a) => agentStates.get(a) === "active");
    const label = focusIssue.ticket_id || focusIssue.id.slice(0, 8);
    dom.pipelineSummary.textContent = activeAgent
      ? `${label}: ${activeAgent} active (${doneCount}/7 complete)`
      : `${label}: ${doneCount}/7 agents completed`;
  }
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

function renderKPIs(issues) {
  const total = issues.length;
  const high = issues.filter((i) => clampSeverity(i.severity_score) >= 4).length;
  const duplicates = issues.filter((i) => i.is_duplicate || i.status === "duplicate").length;
  const review = issues.filter((i) => i.needs_review || i.status === "needs_review").length;
  const scored = issues.filter((i) => Number.isFinite(Number(i.severity_score)));
  const avg =
    scored.length > 0
      ? scored.reduce((sum, i) => sum + clampSeverity(i.severity_score), 0) / scored.length
      : 0;

  animateValue(dom.kpiTotal, "total", total, 0);
  animateValue(dom.kpiHigh, "high", high, 0);
  animateValue(dom.kpiDuplicates, "duplicates", duplicates, 0);
  animateValue(dom.kpiReview, "review", review, 0);
  animateValue(dom.kpiAvg, "avg", avg, 1);

  dom.kpiTotalMeta.textContent = state.isMockMode
    ? "Mock stream (report / 20s)"
    : `${total} live incident${total === 1 ? "" : "s"}`;
  dom.kpiHighMeta.textContent =
    total === 0 ? "Severity 4–5 / HIGH+" : `${Math.round((high / total) * 100)}% of active queue`;
  dom.kpiDuplicatesMeta.textContent =
    duplicates === 0 ? "No duplicates flagged" : "Linked to parent ticket";
  dom.kpiReviewMeta.textContent =
    review === 0 ? "All triage clear" : "Visible in Review Queue";
  dom.kpiAvgMeta.textContent =
    scored.length === 0 ? "1–5 normalized scale" : avg >= 3.5 ? "Elevated city load" : "Nominal severity";

  dom.reviewNavBadge.textContent = String(review);
  dom.reviewNavBadge.hidden = review === 0;
}

function renderCategoryDonut(issues) {
  dom.categoryDonut.replaceChildren();
  dom.donutLegend.replaceChildren();

  if (issues.length === 0) {
    dom.donutContainer.hidden = true;
    dom.donutEmpty.hidden = false;
    return;
  }

  dom.donutContainer.hidden = false;
  dom.donutEmpty.hidden = true;

  const counts = new Map();
  for (const issue of issues) {
    const key = String(issue.category || "other").toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = issues.length;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const svgNS = "http://www.w3.org/2000/svg";

  const track = document.createElementNS(svgNS, "circle");
  track.setAttribute("cx", "90");
  track.setAttribute("cy", "90");
  track.setAttribute("r", String(radius));
  track.setAttribute("fill", "none");
  track.setAttribute("stroke", "var(--bg-secondary)");
  track.setAttribute("stroke-width", "20");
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
    seg.setAttribute("stroke-width", "20");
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
    label.textContent = meta.label;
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
  centerLabel.textContent = "Issues";

  dom.categoryDonut.append(centerVal, centerLabel);
}

function renderDepartmentBars(issues) {
  dom.deptBars.replaceChildren();

  if (issues.length === 0) {
    dom.deptBars.hidden = true;
    dom.deptEmpty.hidden = false;
    return;
  }

  dom.deptBars.hidden = false;
  dom.deptEmpty.hidden = true;

  const counts = new Map();
  for (const issue of issues) {
    const dept = issue.department || "Unassigned";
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

function renderCategoryOptions(issues) {
  const categories = [...new Set(issues.map((i) => i.category).filter(Boolean))].sort();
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
    opt.textContent = meta.label;
    dom.categoryFilter.appendChild(opt);
  }

  if (previous !== "all" && categories.includes(previous)) {
    dom.categoryFilter.value = previous;
  } else {
    state.selectedCategory = "all";
    dom.categoryFilter.value = "all";
  }
}

function getVisibleIssues() {
  const q = state.searchQuery.trim().toLowerCase();

  let list = state.issues.filter((issue) => {
    if (state.selectedCategory !== "all" && issue.category !== state.selectedCategory) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      issue.id,
      issue.ticket_id,
      issue.category,
      issue.department,
      issue.address,
      issue.description,
      issue.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  list = [...list].sort((a, b) => {
    if (state.sortBy === "severity_desc") {
      const diff = clampSeverity(b.severity_score) - clampSeverity(a.severity_score);
      if (diff !== 0) return diff;
    } else if (state.sortBy === "severity_asc") {
      const diff = clampSeverity(a.severity_score) - clampSeverity(b.severity_score);
      if (diff !== 0) return diff;
    }
    const ta = new Date(a.created_at || 0).getTime();
    const tb = new Date(b.created_at || 0).getTime();
    return tb - ta;
  });

  return list;
}

function renderTable(visibleIssues) {
  const totalCount = state.issues.length;
  dom.tableCount.textContent =
    visibleIssues.length === totalCount
      ? `${totalCount} issue${totalCount === 1 ? "" : "s"}`
      : `${visibleIssues.length} of ${totalCount} issues`;

  dom.ticketsTbody.replaceChildren();

  if (state.isInitialLoad) {
    dom.tableWrapper.hidden = true;
    dom.emptyState.hidden = true;
    return;
  }

  if (visibleIssues.length === 0) {
    dom.tableWrapper.hidden = true;
    dom.emptyState.hidden = false;
    dom.emptyDemoBtn.hidden = state.isMockMode;

    if (totalCount === 0) {
      dom.emptyDescription.textContent =
        "Polling for incoming civic issues. Submit a report or turn on mock mode to watch live arrivals every 20s.";
    } else {
      dom.emptyDescription.textContent =
        "No issues match the current search or category filter.";
    }
    return;
  }

  dom.tableWrapper.hidden = false;
  dom.emptyState.hidden = true;

  const fragment = document.createDocumentFragment();
  for (const issue of visibleIssues) {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    row.dataset.issueId = issue.id;

    if (state.selectedIssueId && issue.id === state.selectedIssueId) {
      row.classList.add("is-selected");
    }
    if (state.newArrivalIds.has(issue.id)) {
      row.classList.add("is-new-arrival");
    }

    const activateRow = () => handleIssueSelect(issue, row);
    row.addEventListener("click", activateRow);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activateRow();
      }
    });

    const idHeader = document.createElement("th");
    idHeader.scope = "row";
    idHeader.textContent = issue.ticket_id || issue.id.slice(0, 8);

    const categoryCell = document.createElement("td");
    categoryCell.appendChild(createCategoryBadgeContent(issue.category));

    const deptCell = document.createElement("td");
    deptCell.textContent = issue.department || "—";

    const sev = clampSeverity(issue.severity_score);
    const sevCell = document.createElement("td");
    const sevBadge = document.createElement("span");
    sevBadge.className = `badge badge-sev-${sev}`;
    sevBadge.textContent = SEVERITY_LABELS[sev];
    sevCell.appendChild(sevBadge);

    const addressCell = document.createElement("td");
    addressCell.className = "address-cell";
    addressCell.title = issue.address || "";
    addressCell.textContent = issue.address || "—";

    const statusCell = document.createElement("td");
    statusCell.appendChild(buildStatusBadge(issue, { interactiveDuplicate: true }));

    const timeCell = document.createElement("td");
    timeCell.className = "time-cell";
    timeCell.textContent = formatRelativeTime(issue.created_at);
    timeCell.title = formatAbsoluteTime(issue.created_at);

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

function isValidIssueCoords(issue) {
  if (!issue) return null;
  if (DATA && typeof DATA.validateCoordinates === "function") {
    const res = DATA.validateCoordinates(issue.latitude, issue.longitude);
    return res.valid ? { lat: res.lat, lng: res.lng } : null;
  }
  const lat = Number(issue.latitude);
  const lng = Number(issue.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (Math.abs(lat) < 1e-6 && Math.abs(lng) < 1e-6) return null;
  return { lat, lng };
}

function buildPopupElement(issue, severity) {
  const meta = getCategoryMeta(issue.category);
  const wrapper = document.createElement("div");
  wrapper.className = "map-popup";

  const title = document.createElement("strong");
  title.textContent = `${issue.ticket_id || issue.id.slice(0, 8)} · ${meta.label}`;

  const sev = document.createElement("span");
  sev.textContent = `Severity: ${SEVERITY_LABELS[severity]}`;

  const dept = document.createElement("span");
  dept.textContent = `Department: ${issue.department || "—"}`;

  const addr = document.createElement("span");
  addr.textContent = issue.address || "No address";

  const inspectBtn = document.createElement("button");
  inspectBtn.type = "button";
  inspectBtn.className = "btn btn-secondary btn-row-action";
  inspectBtn.textContent = "Inspect incident";
  inspectBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    state.selectedIssueId = issue.id;
    openIssueDrawer(issue);
  });

  wrapper.append(title, sev, dept, addr, inspectBtn);
  return wrapper;
}

function spreadOverlappingPoints(entries, map, zoom) {
  const resolved = [];
  const used = new Array(entries.length).fill(false);

  for (let i = 0; i < entries.length; i += 1) {
    if (used[i]) continue;
    used[i] = true;
    const base = entries[i];
    const group = [base];

    for (let j = i + 1; j < entries.length; j += 1) {
      if (used[j]) continue;
      const other = entries[j];
      const dx = other.point.x - base.point.x;
      const dy = other.point.y - base.point.y;
      if (dx * dx + dy * dy <= 144) {
        used[j] = true;
        group.push(other);
      }
    }

    if (group.length === 1) {
      resolved.push({
        type: "issue",
        key: `issue:${base.issue.id}`,
        issue: base.issue,
        lat: base.coords.lat,
        lng: base.coords.lng,
      });
      continue;
    }

    const sortedGroup = [...group].sort((a, b) => a.issue.id.localeCompare(b.issue.id));
    const radiusPx = Math.min(30, 14 + sortedGroup.length * 2.5);
    sortedGroup.forEach((entry, idx) => {
      const angle = (2 * Math.PI * idx) / sortedGroup.length - Math.PI / 2;
      const offsetPt = L.point(
        base.point.x + radiusPx * Math.cos(angle),
        base.point.y + radiusPx * Math.sin(angle)
      );
      const latLng = map.unproject(offsetPt, zoom);
      resolved.push({
        type: "issue",
        key: `issue:${entry.issue.id}`,
        issue: entry.issue,
        lat: latLng.lat,
        lng: latLng.lng,
      });
    });
  }

  return resolved;
}

function buildMapNodes(validIssues, map, zoom, clusteringEnabled) {
  const deduped = DATA && DATA.deduplicateIssues ? DATA.deduplicateIssues(validIssues) : validIssues;
  const entries = [];
  for (const issue of deduped) {
    const coords = isValidIssueCoords(issue);
    if (!coords) continue;
    entries.push({
      issue,
      coords,
      point: map.project([coords.lat, coords.lng], zoom),
    });
  }

  if (!clusteringEnabled || zoom >= 17) {
    return spreadOverlappingPoints(entries, map, zoom);
  }

  const radiusPx = zoom <= 11 ? 56 : zoom <= 14 ? 44 : 34;
  const radiusSq = radiusPx * radiusPx;
  const used = new Array(entries.length).fill(false);
  const singletons = [];
  const clusters = [];

  for (let i = 0; i < entries.length; i += 1) {
    if (used[i]) continue;
    used[i] = true;
    const seed = entries[i];
    const members = [seed];

    for (let j = i + 1; j < entries.length; j += 1) {
      if (used[j]) continue;
      const cand = entries[j];
      const dx = cand.point.x - seed.point.x;
      const dy = cand.point.y - seed.point.y;
      if (dx * dx + dy * dy <= radiusSq) {
        used[j] = true;
        members.push(cand);
      }
    }

    if (members.length === 1) {
      singletons.push(seed);
      continue;
    }

    let sumLat = 0;
    let sumLng = 0;
    let maxSeverity = 1;
    const memberIds = [];
    for (const m of members) {
      sumLat += m.coords.lat;
      sumLng += m.coords.lng;
      maxSeverity = Math.max(maxSeverity, clampSeverity(m.issue.severity_score));
      memberIds.push(m.issue.id);
    }
    memberIds.sort();

    clusters.push({
      type: "cluster",
      key: `cluster:${memberIds.join(",")}`,
      lat: sumLat / members.length,
      lng: sumLng / members.length,
      items: members.map((m) => m.issue),
      maxSeverity,
    });
  }

  return [...clusters, ...spreadOverlappingPoints(singletons, map, zoom)];
}

function buildSingleMarkerIcon(issue, severity, isSelected, isNew) {
  const size = severity === 5 ? 19 : severity === 4 ? 17 : severity === 3 ? 15 : 14;
  const classes = [
    "map-marker",
    `sev-${severity}`,
    severity >= 4 ? "is-pulsing" : "",
    isSelected ? "is-selected" : "",
    isNew ? "is-bouncing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return L.divIcon({
    className: "map-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span class="${classes}"></span>`,
  });
}

function buildClusterMarkerIcon(count, maxSeverity) {
  return L.divIcon({
    className: "map-cluster-icon",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<span class="map-cluster sev-${maxSeverity}">${count}</span>`,
  });
}

function handleSingleMarkerActivation(issue, marker) {
  state.selectedIssueId = issue.id;
  if (state.activeNav === "map") {
    if (state.map) state.map.closePopup();
    state.mapView.previewIssueId = issue.id;
    renderMapPreviewCard(issue);
    renderActiveMapLayer(false);
    return;
  }
  renderActiveMapLayer(false);
  marker.openPopup();
}

function handleClusterActivation(clusterNode) {
  if (!state.map || !clusterNode.items.length) return;
  const coordsList = clusterNode.items
    .map((item) => isValidIssueCoords(item))
    .filter(Boolean)
    .map((c) => [c.lat, c.lng]);

  if (coordsList.length === 0) return;
  const bounds = L.latLngBounds(coordsList);
  const span =
    Math.abs(bounds.getNorth() - bounds.getSouth()) +
    Math.abs(bounds.getEast() - bounds.getWest());

  if (span < 0.0002) {
    state.map.flyTo(bounds.getCenter(), 17, { duration: 0.45 });
  } else {
    state.map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: Math.min(17, Math.max(state.map.getZoom() + 2, 14)),
    });
  }
}

function renderDensityZones(validIssues) {
  if (!state.densityLayer) return;
  state.densityLayer.clearLayers();

  if (state.activeNav !== "map" || !state.mapView.densityEnabled || validIssues.length < 2) {
    return;
  }

  const buckets = computeSpatialBuckets(validIssues);
  for (const bucket of buckets) {
    if (bucket.items.length < 2) continue;
    const isCritical = bucket.maxSeverity >= 5;
    const circle = L.circle([bucket.lat, bucket.lng], {
      radius: Math.min(1100, 420 + bucket.items.length * 140),
      color: isCritical ? "#EF4444" : "#38BDF8",
      weight: 1,
      opacity: 0.55,
      fillColor: isCritical ? "#EF4444" : "#38BDF8",
      fillOpacity: Math.min(0.28, 0.09 + bucket.items.length * 0.03),
      interactive: false,
    });
    circle.addTo(state.densityLayer);
  }
}

function renderMapMarkers(issuesForMap, shouldFitBounds = false, { enableClustering = false } = {}) {
  if (!state.map || !state.markersLayer) return;

  const zoom = state.map.getZoom();
  const validIssues = [];
  const bounds = [];

  for (const issue of issuesForMap) {
    const coords = isValidIssueCoords(issue);
    if (!coords) continue;
    validIssues.push(issue);
    bounds.push([coords.lat, coords.lng]);
  }

  const nodes = buildMapNodes(validIssues, state.map, zoom, enableClustering);
  const desiredByKey = new Map();
  for (const node of nodes) {
    desiredByKey.set(node.key, node);
  }

  for (const [key, entry] of state.renderedMapNodes.entries()) {
    if (!desiredByKey.has(key)) {
      state.markersLayer.removeLayer(entry.marker);
      state.renderedMapNodes.delete(key);
    }
  }

  state.markersByIssueId.clear();

  for (const node of nodes) {
    if (node.type === "cluster") {
      const sig = `C|${node.lat.toFixed(6)}|${node.lng.toFixed(6)}|${node.items.length}|${node.maxSeverity}`;
      const existing = state.renderedMapNodes.get(node.key);

      if (existing && existing.signature === sig) {
        existing.nodeData = node;
        for (const item of node.items) {
          state.markersByIssueId.set(item.id, existing.marker);
        }
        continue;
      }

      const icon = buildClusterMarkerIcon(node.items.length, node.maxSeverity);
      const label = `Cluster of ${node.items.length} incidents (highest severity ${node.maxSeverity}/5). Click to zoom in.`;

      if (existing) {
        existing.marker.setLatLng([node.lat, node.lng]);
        existing.marker.setIcon(icon);
        existing.marker.setTooltipContent(label);
        existing.signature = sig;
        existing.nodeData = node;
        for (const item of node.items) {
          state.markersByIssueId.set(item.id, existing.marker);
        }
      } else {
        const marker = L.marker([node.lat, node.lng], {
          icon,
          title: label,
          alt: label,
          keyboard: true,
        });
        marker.bindTooltip(label, { direction: "top", offset: [0, -14] });
        const record = { marker, signature: sig, nodeData: node };
        marker.on("click", () => handleClusterActivation(record.nodeData));
        marker.addTo(state.markersLayer);
        state.renderedMapNodes.set(node.key, record);
        for (const item of node.items) {
          state.markersByIssueId.set(item.id, marker);
        }
      }
      continue;
    }

    const issue = node.issue;
    const sev = clampSeverity(issue.severity_score);
    const isSelected = Boolean(state.selectedIssueId && issue.id === state.selectedIssueId);
    const isNew = state.newArrivalIds.has(issue.id);
    const displayId = issue.ticket_id || issue.id.slice(0, 8);
    const catLabel = getCategoryMeta(issue.category).label;
    const sig = [
      "I",
      node.lat.toFixed(6),
      node.lng.toFixed(6),
      sev,
      issue.status,
      isSelected ? 1 : 0,
      isNew ? 1 : 0,
      issue.department || "",
      issue.address || "",
      displayId,
    ].join("|");

    const existing = state.renderedMapNodes.get(node.key);
    const tooltipText = `${displayId} · ${catLabel} · ${SEVERITY_LABELS[sev]}`;

    if (existing && existing.signature === sig) {
      existing.nodeData = node;
      state.markersByIssueId.set(issue.id, existing.marker);
      continue;
    }

    const icon = buildSingleMarkerIcon(issue, sev, isSelected, isNew);

    if (existing) {
      existing.marker.setLatLng([node.lat, node.lng]);
      existing.marker.setIcon(icon);
      existing.marker.setTooltipContent(tooltipText);
      existing.marker.setPopupContent(buildPopupElement(issue, sev));
      existing.signature = sig;
      existing.nodeData = node;
      state.markersByIssueId.set(issue.id, existing.marker);
    } else {
      const marker = L.marker([node.lat, node.lng], {
        icon,
        title: tooltipText,
        alt: tooltipText,
        keyboard: true,
      });
      marker.bindTooltip(tooltipText, { direction: "top", offset: [0, -10] });
      marker.bindPopup(buildPopupElement(issue, sev));
      const record = { marker, signature: sig, nodeData: node };
      marker.on("click", () => handleSingleMarkerActivation(record.nodeData.issue, marker));
      marker.addTo(state.markersLayer);
      state.renderedMapNodes.set(node.key, record);
      state.markersByIssueId.set(issue.id, marker);
    }
  }

  renderDensityZones(validIssues);

  dom.mapCount.textContent = `${bounds.length} marker${bounds.length === 1 ? "" : "s"} plotted`;
  dom.mapEmptyOverlay.textContent =
    issuesForMap.length > 0 && bounds.length === 0
      ? "Filtered incidents have missing or invalid coordinates."
      : "No geolocated incidents for the current filter.";
  dom.mapEmptyOverlay.hidden = bounds.length > 0;

  if (bounds.length > 0 && (shouldFitBounds || !state.hasFitInitialBounds)) {
    state.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    state.hasFitInitialBounds = true;
  }
}

function renderActiveMapLayer(shouldFitBounds = false) {
  if (state.activeNav === "map") {
    const filtered = getFilteredMapIssues();
    renderMapMarkers(filtered, shouldFitBounds, {
      enableClustering: state.mapView.clusteringEnabled,
    });
    return;
  }
  const visible = getVisibleIssues();
  renderMapMarkers(visible, shouldFitBounds, { enableClustering: false });
}

function renderImageOrPlaceholder(container, imageUrl, labelText = "No photo attached") {
  container.replaceChildren();

  const makePlaceholder = (msg) => {
    const box = document.createElement("div");
    box.className = "drawer-image-placeholder";
    box.append(createLucideIcon("camera"), document.createTextNode(msg));
    return box;
  };

  const trimmed = String(imageUrl || "").trim();
  let isSafe = false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    isSafe = true;
  } else if (
    trimmed.startsWith("data:image/svg+xml;charset=utf-8,%3Csvg") &&
    !/(<script|onload=|onerror=)/i.test(trimmed)
  ) {
    isSafe = true;
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      isSafe =
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        !parsed.username &&
        !parsed.password;
    } catch {
      isSafe = false;
    }
  }

  if (!trimmed || !isSafe) {
    container.appendChild(makePlaceholder(labelText));
    return;
  }

  const img = document.createElement("img");
  img.src = trimmed;
  img.alt = "Reported civic issue photo";
  img.addEventListener("error", () => {
    container.replaceChildren(makePlaceholder("Photo unavailable"));
  });
  container.appendChild(img);
}

function renderTimelineList(listElement, workflowLog) {
  listElement.replaceChildren();

  if (!Array.isArray(workflowLog) || workflowLog.length === 0) {
    const p = document.createElement("p");
    p.className = "timeline-empty";
    p.textContent = "No workflow_log events recorded for this incident.";
    listElement.appendChild(p);
    return;
  }

  for (const step of workflowLog) {
    const stepStatus = normalizeAgentStepStatus(step.status);
    const li = document.createElement("li");
    li.className = `timeline-step is-${stepStatus}`;

    const head = document.createElement("div");
    head.className = "timeline-step-head";

    const agent = document.createElement("span");
    agent.className = "timeline-step-agent";
    agent.textContent = step.agent || "Workflow Event";

    const time = document.createElement("span");
    time.className = "timeline-step-time";
    if (step.timestamp) {
      time.textContent = formatRelativeTime(step.timestamp);
      time.title = formatAbsoluteTime(step.timestamp);
    } else {
      time.textContent = stepStatus;
    }

    head.append(agent, time);

    const detail = document.createElement("p");
    detail.className = "timeline-step-detail";
    detail.textContent = step.detail || stepStatus;

    li.append(head, detail);
    listElement.appendChild(li);
  }
}

function setDrawerActionStatus(message, tone = "info") {
  if (!dom.drawerActionStatus) return;
  if (!message) {
    dom.drawerActionStatus.hidden = true;
    dom.drawerActionStatus.textContent = "";
    dom.drawerActionStatus.className = "drawer-action-status mono-meta";
    return;
  }
  dom.drawerActionStatus.textContent = message;
  dom.drawerActionStatus.className = "drawer-action-status mono-meta";
  if (tone === "success") dom.drawerActionStatus.classList.add("is-success");
  else if (tone === "error") dom.drawerActionStatus.classList.add("is-error");
  dom.drawerActionStatus.hidden = false;
}

function clearDrawerConfirmation() {
  state.drawerPendingAction = null;
  if (dom.drawerConfirmBox) dom.drawerConfirmBox.hidden = true;
}

function getCurrentDrawerIssue() {
  return state.issues.find((i) => i.id === (state.drawerIssueId || state.selectedIssueId)) || null;
}

function buildRecordWarnings(issue) {
  const warnings = [];
  if (!isValidIssueCoords(issue)) {
    warnings.push(
      issue.coordinate_reason
        ? `Coordinates unavailable (${issue.coordinate_reason})`
        : "Coordinates missing or invalid — excluded from map plotting"
    );
  }
  if (!issue.image_url) {
    warnings.push("No image attachment present on this report");
  }
  if (issue.severity_score === null) {
    warnings.push("Numeric severity_score is missing");
  }
  if (!issue.severity_reason) {
    warnings.push("Severity reasoning was not provided by backend");
  }
  if (issue.vision_confidence === null) {
    warnings.push("Vision confidence metric unavailable");
  }
  if (!issue.department) {
    warnings.push("No municipal department assigned yet");
  }
  if (!Array.isArray(issue.workflow_log) || issue.workflow_log.length === 0) {
    warnings.push("Workflow log history is absent");
  }
  if (issue.is_duplicate && !issue.duplicate_of) {
    warnings.push("Marked as duplicate without a duplicate_of parent ID");
  }
  if (issue.needs_review && issue.status === "ticketed") {
    warnings.push("Ticketed while needs_review remains true");
  }
  return warnings;
}

function syncDrawerCapabilities(issue) {
  const hasTicketId = Boolean(issue.ticket_id);
  const hasApiUrl = Boolean(String(CONFIG.TICKET_API_URL || "").trim());
  const hasSupabase = Boolean(
    String(CONFIG.SUPABASE_URL || "").trim() && String(CONFIG.SUPABASE_ANON_KEY || "").trim()
  );
  const canFetchTicket = !state.isMockMode && hasTicketId && (hasApiUrl || hasSupabase);
  const canUseTicketApi = !state.isMockMode && hasTicketId && hasApiUrl;

  if (dom.drawerTicketFetchBtn) {
    dom.drawerTicketFetchBtn.setAttribute("aria-disabled", String(!canFetchTicket));
  }
  if (dom.drawerStatusApplyBtn) {
    dom.drawerStatusApplyBtn.setAttribute("aria-disabled", String(!canUseTicketApi));
  }
  if (dom.drawerTicketApiNote) {
    dom.drawerTicketApiNote.className = "drawer-capability-note mono-meta";
    if (state.isMockMode) {
      dom.drawerTicketApiNote.textContent =
        "Unavailable in mock mode (demo data does not persist to Ticket API).";
    } else if (!hasApiUrl) {
      dom.drawerTicketApiNote.textContent =
        "Unavailable — TICKET_API_URL is not configured in config.js.";
    } else if (!hasTicketId) {
      dom.drawerTicketApiNote.textContent =
        "Unavailable — no ticket_id has been issued for this incident.";
    } else {
      dom.drawerTicketApiNote.textContent = `Ready — PATCH ${CONFIG.TICKET_API_URL}/${issue.ticket_id}/status`;
      dom.drawerTicketApiNote.classList.add("is-available");
    }
  }

  const webhookUrl = String(CONFIG.REVIEW_WEBHOOK_URL || "").trim();
  const canUseWebhook = !state.isMockMode && Boolean(webhookUrl);
  if (dom.drawerReviewApproveBtn) {
    dom.drawerReviewApproveBtn.setAttribute("aria-disabled", String(!canUseWebhook));
  }
  if (dom.drawerReviewFlagBtn) {
    dom.drawerReviewFlagBtn.setAttribute("aria-disabled", String(!canUseWebhook));
  }
  if (dom.drawerWebhookNote) {
    dom.drawerWebhookNote.className = "drawer-capability-note mono-meta";
    if (state.isMockMode) {
      dom.drawerWebhookNote.textContent =
        "Unavailable in mock mode (configure live REVIEW_WEBHOOK_URL for production actions).";
    } else if (!webhookUrl) {
      dom.drawerWebhookNote.textContent =
        "Unavailable — REVIEW_WEBHOOK_URL is not configured in dashboard/config.js (no direct Supabase writes).";
    } else {
      dom.drawerWebhookNote.textContent = "Connected to configured n8n REVIEW_WEBHOOK_URL.";
      dom.drawerWebhookNote.classList.add("is-available");
    }
  }
}

function buildCitizenMessage(issue) {
  const desc = issue.description || "Civic issue report";
  const sev = clampSeverity(issue.severity_score);
  const ticketRef = issue.ticket_id || "pending";
  const dept = issue.department || "Municipal Operations";

  switch (issue.status) {
    case "received":
      return `Report received: ${desc}. Processing your photo and GPS coordinates now…`;
    case "ticketed":
      return `Report received: ${desc}. Priority ${sev}/5. Ticket ${ticketRef} sent to ${dept}.`;
    case "duplicate": {
      const original = findOriginalIssue(issue);
      const origTicket = original?.ticket_id || ticketRef;
      return `Report received: ${desc}. Linked to existing ticket ${origTicket} already assigned to ${dept}.`;
    }
    case "needs_review":
      return `Report received: ${desc}. Priority ${sev}/5. Queued for operator verification before dispatch.`;
    case "failed":
      return `Unable to process report: ${desc}. Please resend a clear photo with your location pin on Telegram.`;
    default:
      return `Report received: ${desc}. Priority ${sev}/5. Ticket ${ticketRef} sent to ${dept}.`;
  }
}

function openIssueDrawer(issue) {
  const isDifferentIssue = state.drawerIssueId !== issue.id;
  state.drawerIssueId = issue.id;

  if (isDifferentIssue) {
    clearDrawerConfirmation();
    setDrawerActionStatus("");
    if (dom.drawerLiveTicketCard) dom.drawerLiveTicketCard.hidden = true;
  }

  const displayId = issue.ticket_id || (issue.id ? issue.id.slice(0, 10) : "PENDING");
  const catMeta = getCategoryMeta(issue.category);

  // A. Incident Header
  if (dom.drawerModeChip) {
    dom.drawerModeChip.className = "intel-mode-pill mono-meta";
    dom.drawerModeChip.textContent = state.isMockMode ? "DEMO / SIMULATED" : "LIVE";
    dom.drawerModeChip.classList.add(state.isMockMode ? "is-demo" : "is-live");
  }

  dom.drawerTicketId.textContent = displayId;
  if (dom.drawerFullId) {
    dom.drawerFullId.textContent = `ID: ${issue.id || "Unknown"}`;
  }
  if (dom.drawerReportedTime) {
    dom.drawerReportedTime.textContent = formatRelativeTime(issue.created_at);
    dom.drawerReportedTime.title = formatAbsoluteTime(issue.created_at);
  }

  if (issue.severity_score === null) {
    dom.drawerSeverityBadge.className = "drawer-sev-badge badge-sev-1";
    dom.drawerSeverityBadge.textContent = "Severity Unscored";
  } else {
    const sev = clampSeverity(issue.severity_score);
    dom.drawerSeverityBadge.className = `drawer-sev-badge badge-sev-${sev}`;
    dom.drawerSeverityBadge.textContent = `Severity ${SEVERITY_LABELS[sev]}`;
  }

  if (dom.drawerSeveritySource) {
    if (issue.severity_label) {
      dom.drawerSeveritySource.textContent = `Source: ${issue.severity_label}`;
      dom.drawerSeveritySource.hidden = false;
    } else {
      dom.drawerSeveritySource.hidden = true;
    }
  }

  if (dom.drawerCategoryChip) {
    dom.drawerCategoryChip.replaceChildren(createCategoryBadgeContent(issue.category));
  }

  if (dom.drawerLocateBtn) {
    const hasCoords = Boolean(isValidIssueCoords(issue));
    dom.drawerLocateBtn.title = hasCoords
      ? "Center this incident on the Incident Map"
      : "No valid geographic coordinates for this incident";
  }

  dom.drawerStatusBadge.replaceWith(buildStatusBadge(issue, { interactiveDuplicate: true }));
  dom.drawerStatusBadge = dom.drawer.querySelector(".drawer-badges .status-pill");

  syncDrawerCapabilities(issue);

  // B. Incident Description
  renderImageOrPlaceholder(dom.drawerMedia, issue.image_url);
  dom.drawerDescription.textContent = issue.description || "No original description provided.";
  if (dom.drawerDescCategory) dom.drawerDescCategory.textContent = catMeta.label;
  dom.drawerTicketRef.textContent = issue.ticket_id || "Not issued";
  dom.drawerDepartment.textContent = issue.department || "Unassigned";
  dom.drawerAddress.textContent = formatLocationDisplay(issue);

  // C. AI Intelligence
  const confPct =
    issue.vision_confidence !== null && Number.isFinite(issue.vision_confidence)
      ? Math.round(Math.min(1, Math.max(0, issue.vision_confidence)) * 100)
      : null;

  dom.drawerCategoryLabel.replaceChildren(createCategoryBadgeContent(issue.category));
  dom.drawerConfidencePct.textContent = confPct !== null ? `${confPct}% confidence` : "Unavailable";
  dom.drawerConfidenceFill.style.width = `${confPct !== null ? confPct : 0}%`;

  if (dom.drawerVisionClass) {
    dom.drawerVisionClass.textContent = issue.vision_classification
      ? issue.vision_classification
      : `${catMeta.label} (normalized category; distinct vision label not supplied)`;
  }
  if (dom.drawerAiSeverity) {
    dom.drawerAiSeverity.textContent =
      issue.severity_score !== null
        ? `${clampSeverity(issue.severity_score)} / 5${issue.severity_label ? ` (${issue.severity_label})` : ""}`
        : issue.severity_label
          ? `Unscored numeric (${issue.severity_label})`
          : "Unavailable";
  }
  dom.drawerSeverityReason.textContent =
    issue.severity_reason || "Unavailable — not supplied by backend.";
  if (dom.drawerAiSummary) {
    dom.drawerAiSummary.textContent =
      issue.ai_summary || "Unavailable — backend does not supply a separate AI summary.";
  }

  // D. Geographic Information
  const coords = isValidIssueCoords(issue);
  if (dom.drawerCoords) {
    dom.drawerCoords.textContent = coords
      ? `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`
      : "Unavailable";
  }
  if (dom.drawerCoordsStatus) {
    dom.drawerCoordsStatus.textContent = coords
      ? "Valid WGS84"
      : issue.coordinate_reason || "Missing / invalid";
  }
  if (dom.drawerGeoAddress) {
    dom.drawerGeoAddress.textContent = formatLocationDisplay(issue);
  }

  // E. Verification & Duplicate Intelligence
  if (dom.drawerDupFlag) {
    dom.drawerDupFlag.textContent = issue.is_duplicate ? "Duplicate report" : "Unique report";
  }
  if (dom.drawerDupRef) {
    dom.drawerDupRef.replaceChildren();
    if (issue.duplicate_of) {
      const parent = findOriginalIssue(issue);
      if (parent) {
        const jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "dup-link";
        jumpBtn.textContent = parent.ticket_id || issue.duplicate_of;
        jumpBtn.addEventListener("click", () => jumpToIssue(parent.id));
        dom.drawerDupRef.appendChild(jumpBtn);
      } else {
        dom.drawerDupRef.textContent = issue.duplicate_of;
      }
    } else {
      dom.drawerDupRef.textContent = "None";
    }
  }
  if (dom.drawerReviewFlag) {
    dom.drawerReviewFlag.textContent = issue.needs_review
      ? "True (Pending human review)"
      : "False";
  }
  if (dom.drawerVerifiedInfo) {
    if (issue.verified_by || issue.verified_at) {
      dom.drawerVerifiedInfo.textContent = [issue.verified_by, issue.verified_at ? formatAbsoluteTime(issue.verified_at) : null]
        .filter(Boolean)
        .join(" · ");
    } else {
      dom.drawerVerifiedInfo.textContent = "Not recorded in payload";
    }
  }

  if (dom.drawerWarningsList) {
    const warnings = buildRecordWarnings(issue);
    dom.drawerWarningsList.replaceChildren();
    if (warnings.length === 0) {
      dom.drawerWarningsList.hidden = true;
    } else {
      for (const warnText of warnings) {
        const li = document.createElement("li");
        li.className = "drawer-warning-item";
        li.textContent = warnText;
        dom.drawerWarningsList.appendChild(li);
      }
      dom.drawerWarningsList.hidden = false;
    }
  }

  // F. Department & Ticket Information
  if (dom.drawerDeptDetail) {
    dom.drawerDeptDetail.textContent = issue.department || "Unassigned";
  }
  if (dom.drawerTicketMetaId) {
    dom.drawerTicketMetaId.textContent = issue.ticket_id || "Not issued";
  }
  if (dom.drawerTicketStatus) {
    dom.drawerTicketStatus.textContent = issue.ticket_id
      ? issue.ticket_status || issue.source_status || issue.status
      : "No ticket issued";
  }
  if (dom.drawerCreatedExact) {
    dom.drawerCreatedExact.textContent = formatAbsoluteTime(issue.created_at);
  }
  if (dom.drawerTicketHistoryNote) {
    dom.drawerTicketHistoryNote.textContent = issue.ticket_id
      ? "Assignment history timeline is not tracked by the Ticket API schema."
      : "No ticket record has been issued for this incident yet.";
  }

  // Citizen message & G. Workflow Activity
  dom.drawerTelegramMsg.textContent = buildCitizenMessage(issue);
  dom.drawerTelegramMeta.textContent = `${formatRelativeTime(issue.created_at)} · ✓✓`;

  renderTimelineList(dom.drawerTimeline, issue.workflow_log);
  loadDrawerAiAnalysis(issue);

  dom.drawer.classList.add("is-open");
  dom.drawer.setAttribute("aria-hidden", "false");
  dom.drawerCloseBtn.focus();
}

function closeIssueDrawer() {
  if (!dom.drawer.classList.contains("is-open")) return;
  dom.drawer.classList.remove("is-open");
  dom.drawer.setAttribute("aria-hidden", "true");
  state.drawerIssueId = null;
  clearDrawerConfirmation();
  renderPipeline(state.issues);
  renderTable(getVisibleIssues());

  if (state.lastFocusedRow && state.lastFocusedRow.isConnected) {
    state.lastFocusedRow.focus();
  }
  state.lastFocusedRow = null;
}

async function handleCopyIncidentId() {
  const issue = getCurrentDrawerIssue();
  if (!issue) return;
  const valueToCopy = issue.id || issue.ticket_id || "";
  if (!valueToCopy) {
    setDrawerActionStatus("No incident ID available to copy.", "error");
    return;
  }
  try {
    await navigator.clipboard.writeText(valueToCopy);
    setDrawerActionStatus(`Copied incident ID: ${valueToCopy}`, "success");
  } catch {
    setDrawerActionStatus(`Clipboard permission denied (ID: ${valueToCopy}).`, "error");
  }
}

async function handleFetchLiveTicket() {
  const issue = getCurrentDrawerIssue();
  if (!issue) return;
  const hasApiUrl = Boolean(String(CONFIG.TICKET_API_URL || "").trim());
  const hasSupabase = Boolean(
    String(CONFIG.SUPABASE_URL || "").trim() && String(CONFIG.SUPABASE_ANON_KEY || "").trim()
  );
  if (dom.drawerTicketFetchBtn.getAttribute("aria-disabled") === "true") {
    setDrawerActionStatus(
      state.isMockMode
        ? "Live ticket lookup unavailable in mock mode."
        : "Live ticket lookup requires an issued ticket_id and configured backend.",
      "error"
    );
    return;
  }

  dom.drawerTicketFetchBtn.setAttribute("aria-disabled", "true");
  setDrawerActionStatus(`Looking up ${issue.ticket_id}…`);
  try {
    let ticket = null;
    let sourceLabel = "Ticket API";

    if (hasApiUrl && !hasSupabase) {
      ticket = await DATA.fetchTicketDetails(issue.ticket_id);
    } else if (hasSupabase) {
      if (hasApiUrl) {
        try {
          ticket = await DATA.fetchTicketDetails(issue.ticket_id);
        } catch {
          ticket = null;
        }
      }
      if (!ticket) {
        ticket = await DATA.lookupTicketById(issue.ticket_id);
        sourceLabel = "Supabase";
      }
    }

    if (!ticket) {
      throw new Error(`No live record found for ${issue.ticket_id}.`);
    }

    const displayStatus = ticket.ticket_status || ticket.status || "—";
    const displaySev = ticket.severity ?? ticket.severity_score ?? "—";
    const createdText = ticket.has_source_timestamp && ticket.created_at
      ? formatAbsoluteTime(ticket.created_at)
      : "Timestamp unavailable";

    if (dom.drawerLiveTicketCard) {
      dom.drawerLiveTicketState.textContent = displayStatus;
      dom.drawerLiveTicketDetail.textContent = `${ticket.department || "—"} · Severity ${displaySev} · ${createdText}`;
      dom.drawerLiveTicketCard.hidden = false;
    }
    if (dom.drawerTicketStatus) dom.drawerTicketStatus.textContent = displayStatus;
    setDrawerActionStatus(`Loaded live ${sourceLabel} record for ${issue.ticket_id}.`, "success");
  } catch (error) {
    setDrawerActionStatus(error.message || "Failed to fetch live ticket details.", "error");
  } finally {
    syncDrawerCapabilities(issue);
  }
}

function requestDrawerConfirmation(actionSpec) {
  state.drawerPendingAction = actionSpec;
  if (!dom.drawerConfirmBox || !dom.drawerConfirmText) return;

  if (actionSpec.type === "status") {
    dom.drawerConfirmText.textContent = `Confirm updating Ticket ${actionSpec.ticketId} status to "${actionSpec.nextStatus}" via Ticket API PATCH?`;
  } else {
    dom.drawerConfirmText.textContent = `Confirm sending "${actionSpec.label}" (${actionSpec.reviewAction}) to configured REVIEW_WEBHOOK_URL?`;
  }
  dom.drawerConfirmBox.hidden = false;
  dom.drawerConfirmCancel.focus();
}

async function executeDrawerConfirmation() {
  const pending = state.drawerPendingAction;
  const issue = getCurrentDrawerIssue();
  clearDrawerConfirmation();
  if (!pending || !issue) return;

  if (pending.type === "status") {
    setDrawerActionStatus(`Updating ${pending.ticketId} status to "${pending.nextStatus}"…`);
    try {
      const updated = await DATA.updateTicketStatus({
        ticketId: pending.ticketId,
        status: pending.nextStatus,
      });
      issue.ticket_status = updated.status || pending.nextStatus;
      if (dom.drawerTicketStatus) dom.drawerTicketStatus.textContent = issue.ticket_status;
      setDrawerActionStatus(
        `Ticket ${pending.ticketId} status updated to "${issue.ticket_status}".`,
        "success"
      );
      showToast(`Ticket ${pending.ticketId} updated to ${issue.ticket_status}`);
    } catch (error) {
      const hasSupabase = Boolean(
        String(CONFIG.SUPABASE_URL || "").trim() && String(CONFIG.SUPABASE_ANON_KEY || "").trim()
      );
      const errMsg = String(error.message || "Failed to update ticket status.");
      const hint =
        hasSupabase && /not found|404/i.test(errMsg)
          ? ` (${pending.ticketId} is stored in Supabase, not local SQLite ticket-api.)`
          : "";
      setDrawerActionStatus(`${errMsg}${hint}`, "error");
    }
    return;
  }

  if (pending.type === "review") {
    setDrawerActionStatus(`Submitting "${pending.reviewAction}" to review webhook…`);
    try {
      await DATA.submitReviewAction({
        issue_id: pending.issueId,
        action: pending.reviewAction,
        category: pending.category,
      });
      setDrawerActionStatus(
        `Review webhook accepted "${pending.reviewAction}" for ${pending.issueId.slice(0, 8)}.`,
        "success"
      );
      fetchLive({ fitMap: false });
    } catch (error) {
      setDrawerActionStatus(error.message || "Review webhook request failed.", "error");
    }
  }
}

function locateIssueOnMap(issue, { openDrawer = false, navigateToMap = false, rowElement = null } = {}) {
  if (!issue) return;
  state.selectedIssueId = issue.id;
  if (rowElement) state.lastFocusedRow = rowElement;

  const coords = isValidIssueCoords(issue);
  const displayId = issue.ticket_id || (issue.id ? issue.id.slice(0, 8) : "Incident");

  if (!coords) {
    if (navigateToMap) {
      state.mapView.previewIssueId = null;
      state.mapView.noticeMessage = `Incident ${displayId} cannot be located on the map (missing or invalid coordinates).`;
      navigateTo("map");
    }
    showToast(`Incident ${displayId} has no valid geographic coordinates to plot.`);
    renderTable(getVisibleIssues());
    renderIncidentIntelligence();
    if (openDrawer) openIssueDrawer(issue);
    return;
  }

  state.mapView.noticeMessage = "";

  if (navigateToMap) {
    const filteredBefore = getFilteredMapIssues();
    if (!filteredBefore.some((item) => item.id === issue.id)) {
      clearAllMapFilters({ render: false });
      state.mapView.noticeMessage = `Cleared active map filters to locate ${displayId}.`;
    }
    closeIssueDrawer();
    state.selectedIssueId = issue.id;
    state.mapView.previewIssueId = issue.id;
    navigateTo("map");
    if (state.map) {
      requestAnimationFrame(() => {
        state.map.flyTo([coords.lat, coords.lng], Math.max(state.map.getZoom(), 16), { duration: 0.55 });
        renderActiveMapLayer(false);
      });
    }
    return;
  }

  renderPipeline(state.issues);
  renderTable(getVisibleIssues());
  renderIncidentIntelligence();
  renderActiveMapLayer(false);

  if (state.map && state.activeNav === "live" && state.liveSubview === "overview") {
    state.map.flyTo([coords.lat, coords.lng], 15, { duration: 0.65 });
    const marker = state.markersByIssueId.get(issue.id);
    if (marker) marker.openPopup();
  }

  if (openDrawer) {
    openIssueDrawer(issue);
  }
}

function handleIssueSelect(issue, rowElement) {
  locateIssueOnMap(issue, { openDrawer: true, navigateToMap: false, rowElement });
}

function jumpToIssue(issueId) {
  const target = state.issues.find((item) => item.id === issueId);
  if (!target) {
    showToast("Original issue is not in the current list.");
    return;
  }

  navigateTo("live");
  state.newArrivalIds.add(target.id);
  setTimeout(() => state.newArrivalIds.delete(target.id), 2800);

  const row = dom.ticketsTbody.querySelector(`tr[data-issue-id="${CSS.escape(target.id)}"]`);
  if (row) {
    row.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  handleIssueSelect(target, row || null);
}

const REVIEW_REASON_LABELS = {
  flagged_needs_review: "Flagged needs_review",
  low_ai_confidence: "Low AI confidence (<70%)",
  potential_duplicate: "Potential duplicate",
  incomplete_record: "Incomplete fields",
  processing_exception: "Workflow exception",
};

function getReviewEligibility(issue) {
  const reasons = [];
  if (issue.needs_review) reasons.push("flagged_needs_review");
  if (issue.vision_confidence !== null && Number.isFinite(issue.vision_confidence) && issue.vision_confidence < 0.7) {
    reasons.push("low_ai_confidence");
  }
  if (issue.is_duplicate || issue.duplicate_of) {
    reasons.push("potential_duplicate");
  }
  const missingCritical =
    !isValidIssueCoords(issue) ||
    !issue.image_url ||
    !issue.department ||
    issue.severity_score === null ||
    !issue.description;
  if (missingCritical) {
    reasons.push("incomplete_record");
  }
  if ((issue.status === "needs_review" || issue.status === "failed") && !reasons.includes("flagged_needs_review")) {
    reasons.push("processing_exception");
  }

  const primaryReason = reasons[0] || null;
  const sev = issue.severity_score !== null ? clampSeverity(issue.severity_score) : 1;
  const priorityScore =
    (issue.needs_review ? 100 : 0) +
    sev * 10 +
    (reasons.includes("processing_exception") ? 8 : 0) +
    (reasons.includes("low_ai_confidence") ? 5 : 0) +
    (reasons.includes("potential_duplicate") ? 3 : 0);

  return {
    issue,
    eligible: reasons.length > 0,
    reasons,
    primaryReason,
    primaryReasonLabel: primaryReason ? REVIEW_REASON_LABELS[primaryReason] : "Standard",
    isIncomplete: missingCritical,
    priorityScore,
  };
}

function hasActualReviewHistory(issue) {
  if (!issue) return false;
  if (Array.isArray(issue.review_history) && issue.review_history.length > 0) return true;
  return Boolean(issue.verified_at || issue.verified_by || issue.review_decision);
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, a))));
}

function renderReviewDepartmentOptions(issues) {
  if (!dom.reviewDepartment) return;
  const prev = state.reviewView.department;
  const depts = [...new Set(issues.map((i) => i.department).filter(Boolean))].sort();

  dom.reviewDepartment.replaceChildren();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All departments";
  dom.reviewDepartment.appendChild(allOpt);

  for (const d of depts) {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    dom.reviewDepartment.appendChild(opt);
  }
  dom.reviewDepartment.value = depts.includes(prev) ? prev : "all";
  if (dom.reviewDepartment.value !== prev) state.reviewView.department = "all";
}

function countActiveReviewFilters() {
  let c = 0;
  if (state.reviewView.search.trim()) c += 1;
  if (state.reviewView.severity !== "all") c += 1;
  if (state.reviewView.category !== "all") c += 1;
  if (state.reviewView.reason !== "all") c += 1;
  if (state.reviewView.dupFilter !== "all") c += 1;
  if (state.reviewView.department !== "all") c += 1;
  if (state.reviewView.dateRange !== "all") c += 1;
  return c;
}

function getFilteredReviewEntries(eligibleEntries) {
  const search = state.reviewView.search.trim().toLowerCase();
  const filtered = eligibleEntries.filter((entry) => {
    const issue = entry.issue;
    if (!matchesSeverityFilter(issue, state.reviewView.severity)) return false;

    if (state.reviewView.category !== "all") {
      if (String(issue.category || "other").toLowerCase() !== state.reviewView.category) return false;
    }
    if (state.reviewView.reason !== "all" && !entry.reasons.includes(state.reviewView.reason)) {
      return false;
    }
    if (state.reviewView.dupFilter === "duplicate_only" && !issue.is_duplicate && !issue.duplicate_of) {
      return false;
    }
    if (state.reviewView.dupFilter === "non_duplicate" && (issue.is_duplicate || issue.duplicate_of)) {
      return false;
    }
    if (state.reviewView.department !== "all" && issue.department !== state.reviewView.department) {
      return false;
    }
    if (!matchesDateRange(issue, state.reviewView.dateRange)) return false;

    if (search) {
      const hay = [issue.id, issue.ticket_id, issue.description, issue.address, issue.department, entry.primaryReasonLabel]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return new Date(b.issue.created_at || 0).getTime() - new Date(a.issue.created_at || 0).getTime();
  });
  return filtered;
}

function setReviewActionStatus(message, tone = "info") {
  if (!dom.rvActionStatus) return;
  if (!message) {
    dom.rvActionStatus.hidden = true;
    dom.rvActionStatus.textContent = "";
    dom.rvActionStatus.className = "drawer-action-status mono-meta";
    return;
  }
  dom.rvActionStatus.textContent = message;
  dom.rvActionStatus.className = "drawer-action-status mono-meta";
  if (tone === "success") dom.rvActionStatus.classList.add("is-success");
  else if (tone === "error") dom.rvActionStatus.classList.add("is-error");
  dom.rvActionStatus.hidden = false;
}

function clearReviewConfirmation() {
  state.reviewView.pendingDecision = null;
  if (dom.rvConfirmBox) dom.rvConfirmBox.hidden = true;
}

function renderReviewInspector(entry) {
  if (!dom.rvDetailBody || !dom.rvEmptySelection) return;
  if (!entry) {
    dom.rvEmptySelection.hidden = false;
    dom.rvDetailBody.hidden = true;
    return;
  }

  const issue = entry.issue;
  const isDifferent = state.reviewView.selectedIssueId !== issue.id;
  state.reviewView.selectedIssueId = issue.id;
  if (isDifferent) {
    clearReviewConfirmation();
    setReviewActionStatus("");
  }

  dom.rvEmptySelection.hidden = true;
  dom.rvDetailBody.hidden = false;

  const displayId = issue.ticket_id || issue.id.slice(0, 10) || "PENDING";
  const catMeta = getCategoryMeta(issue.category);
  const reviewed = hasActualReviewHistory(issue);

  dom.rvId.textContent = displayId;
  dom.rvHumanBadge.textContent = reviewed
    ? "Human Review Audit Recorded"
    : "AI-Flagged · Awaiting Human Verification";
  dom.rvHumanBadge.classList.toggle("is-verified", reviewed);

  if (issue.severity_score === null) {
    dom.rvSeverity.className = "drawer-sev-badge badge-sev-1";
    dom.rvSeverity.textContent = "Unscored";
  } else {
    const sev = clampSeverity(issue.severity_score);
    dom.rvSeverity.className = `drawer-sev-badge badge-sev-${sev}`;
    dom.rvSeverity.textContent = `Severity ${SEVERITY_LABELS[sev]}`;
  }

  if (issue.severity_label) {
    dom.rvSeveritySource.textContent = `Source: ${issue.severity_label}`;
    dom.rvSeveritySource.hidden = false;
  } else {
    dom.rvSeveritySource.hidden = true;
  }

  dom.rvStatus.replaceWith(buildStatusBadge(issue, { interactiveDuplicate: true }));
  dom.rvStatus = dom.rvDetailBody.querySelector(".drawer-badges .status-pill");

  const confPct =
    issue.vision_confidence !== null && Number.isFinite(issue.vision_confidence)
      ? Math.round(Math.min(1, Math.max(0, issue.vision_confidence)) * 100)
      : null;
  dom.rvConfidenceBadge.textContent = confPct !== null ? `AI Conf: ${confPct}%` : "AI Conf: N/A";

  renderImageOrPlaceholder(dom.rvMedia, issue.image_url, "No photo uploaded");
  dom.rvDescription.textContent = issue.description || "No original citizen description provided.";
  dom.rvAiClass.textContent = issue.vision_classification
    ? `${issue.vision_classification} (AI)`
    : `${catMeta.label} (category label)`;
  dom.rvDepartment.textContent = issue.department || "Unassigned";
  dom.rvSeverityReason.textContent = issue.severity_reason || "Not provided by AI pipeline";

  const coords = isValidIssueCoords(issue);
  dom.rvCoords.textContent = coords
    ? `${formatLocationDisplay(issue)} (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`
    : `${formatLocationDisplay(issue)} · Coordinates unavailable`;

  // Missing-data warnings
  const warnings = buildRecordWarnings(issue);
  dom.rvWarningsList.replaceChildren();
  if (warnings.length === 0) {
    const okLi = document.createElement("li");
    okLi.className = "drawer-capability-note mono-meta is-available";
    okLi.textContent = "No missing metadata warnings detected.";
    dom.rvWarningsList.appendChild(okLi);
  } else {
    for (const w of warnings) {
      const li = document.createElement("li");
      li.className = "drawer-warning-item";
      li.textContent = w;
      dom.rvWarningsList.appendChild(li);
    }
  }

  // Duplicate investigation
  if (issue.is_duplicate || issue.duplicate_of) {
    dom.rvDupStatus.textContent = issue.is_duplicate
      ? "Flagged as potential duplicate"
      : "Parent reference attached";
    const parent = findOriginalIssue(issue);
    dom.rvDupParent.textContent = parent ? parent.ticket_id || parent.id : issue.duplicate_of || "Unspecified";

    if (parent) {
      const parentCoords = isValidIssueCoords(parent);
      const distText =
        coords && parentCoords
          ? `${haversineMeters(coords.lat, coords.lng, parentCoords.lat, parentCoords.lng)} m apart`
          : "Distance unavailable";
      const tDiffMin = Math.round(
        Math.abs(new Date(issue.created_at || 0).getTime() - new Date(parent.created_at || 0).getTime()) / 60000
      );
      const timeText = Number.isFinite(tDiffMin) ? `${tDiffMin} min delta` : "Time delta unavailable";
      dom.rvDupComparison.textContent = `${parent.address || "Parent address unavailable"} · ${distText} · ${timeText}`;
      dom.rvDupInspectBtn.hidden = false;
    } else {
      dom.rvDupComparison.textContent =
        "Referenced parent issue is not in the currently loaded dataset.";
      dom.rvDupInspectBtn.hidden = true;
    }
  } else {
    dom.rvDupStatus.textContent = "Not flagged as duplicate";
    dom.rvDupParent.textContent = "None";
    dom.rvDupComparison.textContent = "No duplicate claim in current backend record.";
    dom.rvDupInspectBtn.hidden = true;
  }

  // Existing workflow history
  dom.rvWorkflowEvents.replaceChildren();
  if (!Array.isArray(issue.workflow_log) || issue.workflow_log.length === 0) {
    const li = document.createElement("li");
    li.className = "agent-detail-event-item";
    const p = document.createElement("p");
    p.className = "agent-detail-event-text panel-subtitle";
    p.textContent = "No workflow_log events recorded by backend.";
    li.appendChild(p);
    dom.rvWorkflowEvents.appendChild(li);
  } else {
    for (const step of issue.workflow_log.slice(0, 8)) {
      const li = document.createElement("li");
      li.className = "agent-detail-event-item";
      const head = document.createElement("div");
      head.className = "agent-detail-event-head mono-meta";
      head.append(
        Object.assign(document.createElement("span"), { textContent: step.agent || "Workflow Event" }),
        Object.assign(document.createElement("span"), {
          textContent: step.timestamp ? formatRelativeTime(step.timestamp) : normalizeAgentStepStatus(step.status),
        })
      );
      const p = document.createElement("p");
      p.className = "agent-detail-event-text";
      p.textContent = step.detail || step.status;
      li.append(head, p);
      dom.rvWorkflowEvents.appendChild(li);
    }
  }

  // Category override & Decisions capability gating
  const normalizedCat = String(issue.category || "other").toLowerCase();
  dom.rvCategorySelect.value = CATEGORY_META[normalizedCat] ? normalizedCat : "other";

  const webhookUrl = String(CONFIG.REVIEW_WEBHOOK_URL || "").trim();
  const canSubmit = !state.isMockMode && Boolean(webhookUrl);
  const decisionBtns = [
    dom.rvBtnApprove,
    dom.rvBtnRequestInfo,
    dom.rvBtnReject,
    dom.rvBtnConfirmDup,
    dom.rvBtnEscalate,
  ];
  for (const btn of decisionBtns) {
    btn.setAttribute("aria-disabled", String(!canSubmit));
  }
  dom.rvCategorySelect.disabled = !canSubmit;

  dom.rvDecisionNote.className = "drawer-capability-note mono-meta";
  if (state.isMockMode) {
    dom.rvDecisionModeTag.textContent = "Demo · Read-Only";
    dom.rvDecisionNote.textContent =
      "Unavailable in mock mode — demo incidents cannot persist decisions to a backend.";
  } else if (!webhookUrl) {
    dom.rvDecisionModeTag.textContent = "Webhook Unconfigured";
    dom.rvDecisionNote.textContent =
      "Unavailable (Preview Only) — Configure REVIEW_WEBHOOK_URL in dashboard/config.js. Browser writes to Supabase are disabled.";
  } else {
    dom.rvDecisionModeTag.textContent = "Webhook Ready";
    dom.rvDecisionNote.textContent =
      "Connected to REVIEW_WEBHOOK_URL (POST { issue_id, action, category }). Requires explicit confirmation.";
    dom.rvDecisionNote.classList.add("is-available");
  }

  // Review audit history (strictly real entries only)
  dom.rvAuditList.replaceChildren();
  const auditEntries = [...(Array.isArray(issue.review_history) ? issue.review_history : [])];
  if (auditEntries.length === 0 && (issue.verified_by || issue.verified_at || issue.review_decision)) {
    auditEntries.push({
      reviewer: issue.verified_by || null,
      decision: issue.review_decision || "Verified",
      timestamp: issue.verified_at || null,
      notes: issue.review_notes || "",
      previous_status: null,
      new_status: issue.status,
    });
  }

  if (auditEntries.length === 0) {
    const li = document.createElement("li");
    li.className = "agent-detail-event-item";
    const p = document.createElement("p");
    p.className = "agent-detail-event-text panel-subtitle";
    p.textContent = "No human review audit history recorded by the backend for this incident yet.";
    li.appendChild(p);
    dom.rvAuditList.appendChild(li);
  } else {
    for (const rev of auditEntries) {
      const li = document.createElement("li");
      li.className = "agent-detail-event-item";
      const head = document.createElement("div");
      head.className = "agent-detail-event-head mono-meta";
      head.append(
        Object.assign(document.createElement("span"), {
          textContent: `${rev.decision}${rev.reviewer ? ` · ${rev.reviewer}` : ""}`,
        }),
        Object.assign(document.createElement("span"), {
          textContent: rev.timestamp ? formatAbsoluteTime(rev.timestamp) : "Timestamp unavailable",
        })
      );
      const p = document.createElement("p");
      p.className = "agent-detail-event-text";
      const transition =
        rev.previous_status || rev.new_status
          ? `[${rev.previous_status || "—"} → ${rev.new_status || "—"}] `
          : "";
      p.textContent = `${transition}${rev.notes || "No reviewer notes recorded."}`;
      li.append(head, p);
      dom.rvAuditList.appendChild(li);
    }
  }
}

function clearReviewFilters() {
  state.reviewView.search = "";
  state.reviewView.severity = "all";
  state.reviewView.category = "all";
  state.reviewView.reason = "all";
  state.reviewView.dupFilter = "all";
  state.reviewView.department = "all";
  state.reviewView.dateRange = "all";

  if (dom.reviewSearch) dom.reviewSearch.value = "";
  if (dom.reviewSeverity) dom.reviewSeverity.value = "all";
  if (dom.reviewCategory) dom.reviewCategory.value = "all";
  if (dom.reviewReason) dom.reviewReason.value = "all";
  if (dom.reviewDupFilter) dom.reviewDupFilter.value = "all";
  if (dom.reviewDepartment) dom.reviewDepartment.value = "all";
  if (dom.reviewDate) dom.reviewDate.value = "all";

  renderReviewQueue(state.issues);
}

function requestReviewDecisionConfirmation(actionKey, actionLabel) {
  const issue = state.issues.find((i) => i.id === state.reviewView.selectedIssueId);
  if (!issue) return;

  const webhookUrl = String(CONFIG.REVIEW_WEBHOOK_URL || "").trim();
  if (state.isMockMode || !webhookUrl) {
    setReviewActionStatus(
      state.isMockMode
        ? "Action unavailable in mock mode (demo incidents are read-only)."
        : "Action unavailable — configure REVIEW_WEBHOOK_URL in dashboard/config.js.",
      "error"
    );
    return;
  }

  const chosenCategory = dom.rvCategorySelect ? dom.rvCategorySelect.value : issue.category;
  state.reviewView.pendingDecision = {
    issueId: issue.id,
    displayId: issue.ticket_id || issue.id.slice(0, 8),
    action: actionKey,
    label: actionLabel,
    category: chosenCategory,
  };

  dom.rvConfirmText.textContent = `Confirm sending "${actionLabel}" (${actionKey}) with category "${chosenCategory}" for ${state.reviewView.pendingDecision.displayId} to REVIEW_WEBHOOK_URL?`;
  dom.rvConfirmBox.hidden = false;
  dom.rvConfirmCancel.focus();
}

async function executeReviewDecisionConfirmation() {
  const pending = state.reviewView.pendingDecision;
  clearReviewConfirmation();
  if (!pending) return;

  setReviewActionStatus(`Submitting "${pending.label}" to REVIEW_WEBHOOK_URL…`);
  try {
    await DATA.submitReviewAction({
      issue_id: pending.issueId,
      action: pending.action,
      category: pending.category,
    });
    setReviewActionStatus(
      `Review decision "${pending.label}" accepted by webhook for ${pending.displayId}.`,
      "success"
    );
    showToast(`Review decision sent: ${pending.label} (${pending.displayId})`);
    fetchLive({ fitMap: false });
  } catch (err) {
    setReviewActionStatus(err.message || "Review webhook submission failed.", "error");
  }
}

function renderReviewQueue(issues) {
  if (!dom.reviewTbody) return;

  const reviewWebhook = String(CONFIG.REVIEW_WEBHOOK_URL || "").trim();
  const hasWebhook = Boolean(reviewWebhook);

  dom.reviewWebhookPill.textContent = hasWebhook
    ? "Review webhook: Connected"
    : "Review webhook: Not connected";
  dom.reviewWebhookPill.classList.toggle("is-connected", hasWebhook);

  if (dom.reviewModeBadge) {
    dom.reviewModeBadge.className = "intel-mode-pill mono-meta";
    if (state.isMockMode) {
      dom.reviewModeBadge.textContent = "DEMO / SIMULATED";
      dom.reviewModeBadge.classList.add("is-demo");
    } else if (state.apiReachable) {
      dom.reviewModeBadge.textContent = "LIVE";
      dom.reviewModeBadge.classList.add("is-live");
    } else {
      dom.reviewModeBadge.textContent = "UNREACHABLE";
      dom.reviewModeBadge.classList.add("is-error");
    }
  }
  if (dom.reviewDemoNote) {
    dom.reviewDemoNote.hidden = !state.isMockMode;
  }

  renderReviewDepartmentOptions(issues);

  const eligibleEntries = issues.map(getReviewEligibility).filter((e) => e.eligible);
  const pendingCount = issues.filter((i) => i.needs_review || i.status === "needs_review").length;
  const highSevCount = eligibleEntries.filter((e) => (e.issue.severity_score || 0) >= 4).length;
  const dupCount = eligibleEntries.filter((e) => e.issue.is_duplicate || e.issue.duplicate_of).length;
  const incompleteCount = eligibleEntries.filter((e) => e.isIncomplete).length;
  const reviewedCount = issues.filter(hasActualReviewHistory).length;

  dom.reviewKpiPending.textContent = String(pendingCount);
  dom.reviewKpiHighsev.textContent = String(highSevCount);
  dom.reviewKpiDuplicates.textContent = String(dupCount);
  dom.reviewKpiIncomplete.textContent = String(incompleteCount);
  dom.reviewKpiReviewed.textContent = String(reviewedCount);

  dom.reviewSubtitle.textContent = `${eligibleEntries.length} review-eligible incident${eligibleEntries.length === 1 ? "" : "s"} (${pendingCount} flagged needs_review = true)`;

  const filtered = getFilteredReviewEntries(eligibleEntries);
  const activeFilters = countActiveReviewFilters();
  dom.reviewResultCount.textContent = `${filtered.length} / ${eligibleEntries.length} review records`;
  dom.reviewActiveFilters.textContent = `${activeFilters} active`;
  dom.reviewClearFiltersBtn.disabled = activeFilters === 0;

  dom.reviewTbody.replaceChildren();
  if (filtered.length === 0) {
    dom.reviewTableWrapper.hidden = true;
    dom.reviewEmpty.hidden = false;
    dom.reviewEmptyCopy.textContent =
      eligibleEntries.length === 0
        ? "No incidents currently require review, verification, or completeness checks."
        : "No review records match the active filters. Adjust filters or clear all.";
    state.reviewView.selectedIssueId = null;
    renderReviewInspector(null);
    return;
  }

  dom.reviewEmpty.hidden = true;
  dom.reviewTableWrapper.hidden = false;

  let activeEntry =
    filtered.find((e) => e.issue.id === state.reviewView.selectedIssueId) || filtered[0];
  state.reviewView.selectedIssueId = activeEntry.issue.id;

  const fragment = document.createDocumentFragment();
  for (const entry of filtered) {
    const issue = entry.issue;
    const tr = document.createElement("tr");
    tr.tabIndex = 0;
    if (issue.id === activeEntry.issue.id) {
      tr.classList.add("is-selected");
    }

    const selectEntry = () => {
      state.reviewView.selectedIssueId = issue.id;
      renderReviewQueue(state.issues);
    };
    tr.addEventListener("click", selectEntry);
    tr.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectEntry();
      }
    });

    const idTh = document.createElement("th");
    idTh.scope = "row";
    idTh.textContent = issue.ticket_id || issue.id.slice(0, 8);

    const descTd = document.createElement("td");
    descTd.className = "intel-desc-cell";
    const descVal = issue.description || "No description provided";
    descTd.textContent = descVal;
    descTd.title = descVal;

    const catTd = document.createElement("td");
    catTd.appendChild(createCategoryBadgeContent(issue.category));

    const sevTd = document.createElement("td");
    const sevWrap = document.createElement("span");
    sevWrap.className = "severity-cell-wrap";
    if (issue.severity_score === null) {
      sevWrap.appendChild(
        Object.assign(document.createElement("span"), {
          className: "severity-source-tag",
          textContent: issue.severity_label || "Unscored",
        })
      );
    } else {
      const sev = clampSeverity(issue.severity_score);
      sevWrap.appendChild(
        Object.assign(document.createElement("span"), {
          className: `badge badge-sev-${sev}`,
          textContent: SEVERITY_LABELS[sev],
        })
      );
      if (issue.severity_label) {
        sevWrap.appendChild(
          Object.assign(document.createElement("span"), {
            className: "severity-source-tag",
            textContent: issue.severity_label,
          })
        );
      }
    }
    sevTd.appendChild(sevWrap);

    const confTd = document.createElement("td");
    confTd.className = "mono-meta";
    const confPct =
      issue.vision_confidence !== null && Number.isFinite(issue.vision_confidence)
        ? `${Math.round(Math.min(1, Math.max(0, issue.vision_confidence)) * 100)}%`
        : "N/A";
    confTd.textContent = confPct;

    const locTd = document.createElement("td");
    locTd.className = "address-cell";
    locTd.textContent = formatLocationDisplay(issue);
    locTd.title = locTd.textContent;

    const reasonTd = document.createElement("td");
    const reasonPill = document.createElement("span");
    reasonPill.className = "review-reason-pill";
    reasonPill.textContent = entry.primaryReasonLabel;
    if (entry.reasons.length > 1) {
      reasonPill.title = entry.reasons.map((r) => REVIEW_REASON_LABELS[r]).join(", ");
    }
    reasonTd.appendChild(reasonPill);

    const dupTd = document.createElement("td");
    dupTd.className = "mono-meta";
    dupTd.textContent = issue.is_duplicate ? "Duplicate" : issue.duplicate_of ? "Linked" : "Unique";

    const timeTd = document.createElement("td");
    timeTd.className = "time-cell";
    timeTd.textContent = formatRelativeTime(issue.created_at);
    timeTd.title = formatAbsoluteTime(issue.created_at);

    const statusTd = document.createElement("td");
    statusTd.appendChild(buildStatusBadge(issue, { interactiveDuplicate: true }));

    const actionTd = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary btn-row-action";
    btn.textContent = "Inspect";
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      selectEntry();
      handleIssueSelect(issue, tr);
    });
    actionTd.appendChild(btn);

    tr.append(idTh, descTd, catTd, sevTd, confTd, locTd, reasonTd, dupTd, timeTd, statusTd, actionTd);
    fragment.appendChild(tr);
  }

  dom.reviewTbody.appendChild(fragment);
  renderReviewInspector(activeEntry);
}

function getCitizenStatusPillClass(rawStatus) {
  const s = String(rawStatus || "received").trim().toLowerCase();
  if (["open", "ticketed", "resolved", "closed"].includes(s)) return "status-ticketed";
  if (["needs_review", "under_review"].includes(s)) return "status-needs_review";
  if (s === "duplicate") return "status-duplicate";
  if (s === "failed" || s === "error") return "status-failed";
  return "status-received";
}

function getCitizenStatusInfo(rawStatus, issue = {}) {
  const raw = String(rawStatus || "received").trim().toLowerCase();
  const dept = issue?.department ? String(issue.department).trim() : "";

  if (raw === "received" || raw === "submitted") {
    return {
      key: raw,
      label: "Received",
      tone: "info",
      stage: "Report Logged & Queued",
      copy: "Your civic report has been received and queued for category verification and department routing.",
    };
  }

  if (raw === "needs_review" || raw === "under_review") {
    return {
      key: raw,
      label: "Needs Review",
      tone: "warning",
      stage: "Under Operator Verification",
      copy: "A municipal operator is verifying report details or potential overlap before field assignment.",
    };
  }

  if (raw === "ticketed" || raw === "open") {
    return {
      key: raw,
      label: raw === "open" ? "Open" : "Ticketed",
      tone: "info",
      stage: "Assigned to Municipal Department",
      copy: dept
        ? `Ticket assigned to ${dept} for field inspection and scheduling.`
        : "Ticket has been issued and queued with the responsible municipal department.",
    };
  }

  if (raw === "in_progress" || raw === "dispatched" || raw === "assigned") {
    return {
      key: raw,
      label:
        raw === "dispatched"
          ? "Dispatched"
          : raw === "assigned"
            ? "Assigned"
            : "In Progress",
      tone: "info",
      stage: "Active Field Work",
      copy: dept
        ? `${dept} has marked this ticket as active and in progress.`
        : "Municipal teams have picked up this ticket for active resolution.",
    };
  }

  if (raw === "resolved" || raw === "closed") {
    return {
      key: raw,
      label: raw === "closed" ? "Closed" : "Resolved",
      tone: "success",
      stage: raw === "closed" ? "Ticket Closed" : "Issue Resolved",
      copy:
        raw === "closed"
          ? "This municipal service ticket has been closed following completion."
          : "The responsible department has recorded this ticket as resolved.",
    };
  }

  if (raw === "duplicate") {
    return {
      key: raw,
      label: "Duplicate",
      tone: "warning",
      stage: "Linked to Primary Report",
      copy: "This submission matches an existing tracked incident and has been consolidated under the primary case.",
    };
  }

  if (raw === "failed" || raw === "error") {
    return {
      key: raw,
      label: "Failed",
      tone: "critical",
      stage: "Processing Requires Attention",
      copy: "Automated processing encountered an issue while completing intake steps. Operators can review and re-route this ticket.",
    };
  }

  const pretty = raw
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    key: raw,
    label: pretty || "Recorded",
    tone: "info",
    stage: `Current Stage: ${pretty || "Recorded"}`,
    copy: "Status update received from the municipal Ticket API. Recorded details appear below.",
  };
}

function sanitizeCitizenText(text) {
  const str = String(text || "").trim();
  if (!str) return "";
  if (/(chat_id|telegram\s*id|execution[_\s]?id|exec[_\s]?id|\+?\d{10,13}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i.test(str)) {
    return str
      .replace(/chat_id[:=\s]*\S+/gi, "[redacted]")
      .replace(/execution[_\s]?id[:=\s]*\S+/gi, "[redacted]")
      .replace(/\+?\d[\d\s-]{8,}\d/g, "[redacted]")
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted]");
  }
  return str;
}

function findIssueByStrictTicketId(query, issues = state.issues) {
  const lower = String(query || "").trim().toLowerCase();
  if (!lower) return null;
  const candidates = issues.filter(
    (item) => String(item.ticket_id || "").trim().toLowerCase() === lower
  );
  if (candidates.length === 0) return null;
  return candidates.find((item) => !item.is_duplicate) || candidates[0];
}

function findIssueByIncidentUuidOnly(query, issues = state.issues) {
  const lower = String(query || "").trim().toLowerCase();
  if (!lower) return null;
  return (
    issues.find((item) => String(item.id || "").trim().toLowerCase() === lower) ||
    null
  );
}

function mergeTrackedIssueWithLocal(apiMatch) {
  if (!apiMatch) return null;
  const localMatch = findIssueByStrictTicketId(apiMatch.ticket_id, state.issues);
  if (!localMatch) return apiMatch;
  return {
    ...localMatch,
    ...apiMatch,
    ticket_id: apiMatch.ticket_id || localMatch.ticket_id,
    status: apiMatch.status || localMatch.status,
    ticket_status: apiMatch.ticket_status || localMatch.ticket_status,
    department: apiMatch.department || localMatch.department,
    address: apiMatch.address || localMatch.address,
    description: apiMatch.description || localMatch.description,
    severity_reason: apiMatch.severity_reason || localMatch.severity_reason,
    updated_at: apiMatch.updated_at || localMatch.updated_at || null,
    resolved_at: apiMatch.resolved_at || localMatch.resolved_at || null,
    verified_at: apiMatch.verified_at || localMatch.verified_at || null,
    status_history:
      Array.isArray(apiMatch.status_history) && apiMatch.status_history.length > 0
        ? apiMatch.status_history
        : localMatch.status_history || [],
    needs_review: Boolean(localMatch.needs_review || apiMatch.needs_review),
    is_duplicate: Boolean(apiMatch.is_duplicate ?? localMatch.is_duplicate),
  };
}

function getEffectiveTrackStatus(issue) {
  return String(issue?.ticket_status || issue?.status || "received").trim();
}

function getActualLastUpdatedIso(issue) {
  const candidates = [issue?.updated_at, issue?.resolved_at, issue?.verified_at];
  for (const val of candidates) {
    if (val && !Number.isNaN(new Date(val).getTime())) {
      return val;
    }
  }
  return null;
}

function clearTrackOperatorConfirmation() {
  state.track.pendingStatus = null;
  if (dom.trackOpConfirmBox) dom.trackOpConfirmBox.hidden = true;
  if (dom.trackOpConfirmText) dom.trackOpConfirmText.textContent = "";
}

function setTrackOperatorStatusMsg(message, tone = "info") {
  if (!dom.trackOpStatusMsg) return;
  if (!message) {
    dom.trackOpStatusMsg.hidden = true;
    dom.trackOpStatusMsg.textContent = "";
    dom.trackOpStatusMsg.className = "drawer-action-status mono-meta";
    return;
  }
  dom.trackOpStatusMsg.hidden = false;
  dom.trackOpStatusMsg.textContent = message;
  dom.trackOpStatusMsg.className = `drawer-action-status mono-meta${
    tone === "success" ? " is-success" : tone === "error" ? " is-error" : ""
  }`;
}

function renderTrackViewMeta() {
  if (!dom.trackCity) return;
  dom.trackCity.textContent = state.selectedCity;
  dom.trackSync.textContent = state.lastSyncText || "Awaiting sync";

  const hasTicketApi = Boolean((window.CIVICLENS_CONFIG?.TICKET_API_URL || "").trim());

  if (state.isMockMode) {
    dom.trackModeBadge.textContent = "DEMO / SIMULATED";
    dom.trackModeBadge.className = "intel-meta-chip is-demo";
    dom.trackApiBadge.textContent = "Ticket API: Simulated";
    dom.trackApiBadge.className = "intel-meta-chip is-demo";
    if (dom.trackDemoBanner) dom.trackDemoBanner.hidden = false;
  } else if (state.apiReachable) {
    dom.trackModeBadge.textContent = "Live Monitoring";
    dom.trackModeBadge.className = "intel-meta-chip is-live";
    dom.trackApiBadge.textContent = hasTicketApi ? "Ticket API: Connected" : "Ticket API: Unconfigured";
    dom.trackApiBadge.className = `intel-meta-chip${hasTicketApi ? " is-live" : ""}`;
    if (dom.trackDemoBanner) dom.trackDemoBanner.hidden = true;
  } else {
    dom.trackModeBadge.textContent = state.isInitialLoad ? "Connecting…" : "API Disconnected";
    dom.trackModeBadge.className = `intel-meta-chip${state.isInitialLoad ? "" : " is-error"}`;
    dom.trackApiBadge.textContent = hasTicketApi ? "Ticket API: Unverified" : "Ticket API: Unconfigured";
    dom.trackApiBadge.className = "intel-meta-chip";
    if (dom.trackDemoBanner) dom.trackDemoBanner.hidden = true;
  }

  const seenTickets = new Set();
  for (const item of state.issues) {
    const tid = String(item.ticket_id || "").trim();
    if (tid) seenTickets.add(tid);
  }
  if (dom.trackDirectoryHint) {
    dom.trackDirectoryHint.textContent =
      seenTickets.size === 0
        ? "No issued tickets loaded yet"
        : `${seenTickets.size} issued ticket${seenTickets.size === 1 ? "" : "s"} in active feed`;
  }

  if (dom.trackClearBtn && dom.trackInput) {
    dom.trackClearBtn.hidden = dom.trackInput.value.trim().length === 0;
  }
}

function renderTrackSamples(issues) {
  renderTrackViewMeta();
  dom.trackSamples.replaceChildren();

  const seen = new Set();
  const uniqueTickets = [];
  for (const item of issues) {
    const tid = String(item.ticket_id || "").trim();
    if (!tid || seen.has(tid.toLowerCase())) continue;
    seen.add(tid.toLowerCase());
    uniqueTickets.push(findIssueByStrictTicketId(tid, issues) || item);
    if (uniqueTickets.length >= 6) break;
  }

  if (uniqueTickets.length === 0) {
    dom.trackSamples.hidden = true;
    return;
  }

  dom.trackSamples.hidden = false;
  const label = document.createElement("span");
  label.textContent = "Quick lookup:";
  dom.trackSamples.appendChild(label);

  const activeLower = String(state.track.trackedTicketId || "").trim().toLowerCase();

  for (const item of uniqueTickets) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "track-chip";
    if (activeLower && item.ticket_id.toLowerCase() === activeLower) {
      btn.classList.add("is-active");
    }
    btn.textContent = item.ticket_id;
    btn.addEventListener("click", () => {
      dom.trackInput.value = item.ticket_id;
      if (dom.trackClearBtn) dom.trackClearBtn.hidden = false;
      setTrackOperatorStatusMsg("");
      displayTrackedIssue(item);
    });
    dom.trackSamples.appendChild(btn);
  }
}

function renderTrackTimeline(issue, statusInfo) {
  if (!dom.trackTimeline) return;
  dom.trackTimeline.replaceChildren();

  const history = Array.isArray(issue.status_history) ? issue.status_history : [];
  const lastUpdatedIso = getActualLastUpdatedIso(issue);

  if (history.length > 0) {
    if (dom.trackTimelineSource) dom.trackTimelineSource.textContent = "Recorded History";
    if (dom.trackTimelineNote) {
      dom.trackTimelineNote.textContent =
        "Timeline entries reflect status transitions recorded by the ticket backend.";
    }

    history.forEach((entry, index) => {
      const isLast = index === history.length - 1;
      const info = getCitizenStatusInfo(entry.status, issue);
      const stepTone = isLast
        ? info.tone === "success"
          ? "is-completed"
          : info.tone === "warning"
            ? "is-warning"
            : info.tone === "critical"
              ? "is-critical"
              : "is-current"
        : "is-completed";

      const li = document.createElement("li");
      li.className = `track-timeline-item ${stepTone}`;

      const dot = document.createElement("span");
      dot.className = "track-timeline-dot";
      dot.setAttribute("aria-hidden", "true");

      const head = document.createElement("div");
      head.className = "track-timeline-step-head";

      const title = document.createElement("span");
      title.className = "track-timeline-title";
      title.textContent = info.label;

      const time = document.createElement("span");
      time.className = "track-timeline-time";
      time.textContent = entry.timestamp
        ? `${formatAbsoluteTime(entry.timestamp)} (${formatRelativeTime(entry.timestamp)})`
        : "Timestamp unavailable";

      head.append(title, time);

      const detail = document.createElement("p");
      detail.className = "track-timeline-detail";
      detail.textContent = sanitizeCitizenText(entry.summary) || info.copy;

      li.append(dot, head, detail);
      dom.trackTimeline.appendChild(li);
    });
    return;
  }

  if (dom.trackTimelineSource) dom.trackTimelineSource.textContent = "Reported & Current State";

  const submittedLi = document.createElement("li");
  submittedLi.className = "track-timeline-item is-completed";
  const submittedDot = document.createElement("span");
  submittedDot.className = "track-timeline-dot";
  submittedDot.setAttribute("aria-hidden", "true");
  const submittedHead = document.createElement("div");
  submittedHead.className = "track-timeline-step-head";
  const submittedTitle = document.createElement("span");
  submittedTitle.className = "track-timeline-title";
  submittedTitle.textContent = "Report Submitted";
  const submittedTime = document.createElement("span");
  submittedTime.className = "track-timeline-time";
  submittedTime.textContent =
    issue.has_source_timestamp && issue.created_at
      ? formatAbsoluteTime(issue.created_at)
      : "Timestamp unavailable";
  submittedHead.append(submittedTitle, submittedTime);
  const submittedDetail = document.createElement("p");
  submittedDetail.className = "track-timeline-detail";
  submittedDetail.textContent = issue.category
    ? `Civic incident submitted under ${getCategoryMeta(issue.category).label}.`
    : "Civic incident logged in the tracking system.";
  submittedLi.append(submittedDot, submittedHead, submittedDetail);

  const currentToneClass =
    statusInfo.tone === "success"
      ? "is-completed"
      : statusInfo.tone === "warning"
        ? "is-warning"
        : statusInfo.tone === "critical"
          ? "is-critical"
          : "is-current";

  const currentLi = document.createElement("li");
  currentLi.className = `track-timeline-item ${currentToneClass}`;
  const currentDot = document.createElement("span");
  currentDot.className = "track-timeline-dot";
  currentDot.setAttribute("aria-hidden", "true");
  const currentHead = document.createElement("div");
  currentHead.className = "track-timeline-step-head";
  const currentTitle = document.createElement("span");
  currentTitle.className = "track-timeline-title";
  currentTitle.textContent = `${statusInfo.label} — ${statusInfo.stage}`;
  const currentTime = document.createElement("span");
  currentTime.className = "track-timeline-time";
  currentTime.textContent = lastUpdatedIso
    ? formatAbsoluteTime(lastUpdatedIso)
    : "Update timestamp unavailable";
  currentHead.append(currentTitle, currentTime);
  const currentDetail = document.createElement("p");
  currentDetail.className = "track-timeline-detail";
  currentDetail.textContent = statusInfo.copy;
  currentLi.append(currentDot, currentHead, currentDetail);

  dom.trackTimeline.append(submittedLi, currentLi);

  if (dom.trackTimelineNote) {
    dom.trackTimelineNote.textContent =
      "Detailed intermediate status transitions are unavailable from the current ticket source; only recorded submission and current known state are displayed.";
  }
}

function syncTrackOperatorControls(issue) {
  clearTrackOperatorConfirmation();
  const hasTicketId = Boolean(String(issue?.ticket_id || "").trim());
  const hasTicketApi = Boolean((window.CIVICLENS_CONFIG?.TICKET_API_URL || "").trim());
  const canLiveApi = !state.isMockMode && hasTicketApi && hasTicketId;
  const effectiveStatus = getEffectiveTrackStatus(issue).toLowerCase();

  if (dom.trackOpIncidentRef) {
    dom.trackOpIncidentRef.textContent = issue.id
      ? `${String(issue.id).slice(0, 8)}…`
      : "Unavailable";
  }

  if (dom.trackOpReviewState) {
    if (issue.verified_at) {
      dom.trackOpReviewState.textContent = `Verified (${formatAbsoluteTime(issue.verified_at)})`;
    } else if (issue.needs_review) {
      dom.trackOpReviewState.textContent = "Pending Operator Review";
    } else if (issue.is_duplicate) {
      dom.trackOpReviewState.textContent = "Linked Duplicate";
    } else {
      dom.trackOpReviewState.textContent = "Standard Routing (No Review Flag)";
    }
  }

  if (dom.trackOpRawStatus) {
    dom.trackOpRawStatus.textContent = effectiveStatus || "—";
  }

  if (dom.trackOpModeNote) {
    if (state.isMockMode) {
      dom.trackOpModeNote.textContent = "Demo (Read-Only)";
      dom.trackOpModeNote.className = "intel-meta-chip is-demo mono-meta";
    } else if (canLiveApi) {
      dom.trackOpModeNote.textContent = "Ticket API Ready";
      dom.trackOpModeNote.className = "intel-meta-chip is-live mono-meta";
    } else {
      dom.trackOpModeNote.textContent = "API Unconnected";
      dom.trackOpModeNote.className = "intel-meta-chip mono-meta";
    }
  }

  if (dom.trackOpRefreshBtn) {
    dom.trackOpRefreshBtn.disabled = !canLiveApi;
  }

  if (dom.trackOpStatusSelect) {
    dom.trackOpStatusSelect.disabled = !canLiveApi;
    const validOptions = ["open", "in_progress", "resolved", "closed"];
    dom.trackOpStatusSelect.value = validOptions.includes(effectiveStatus)
      ? effectiveStatus
      : "in_progress";
  }

  if (dom.trackOpStatusBtn) {
    dom.trackOpStatusBtn.disabled = !canLiveApi;
  }

  if (dom.trackOpApiNote) {
    if (state.isMockMode) {
      dom.trackOpApiNote.textContent =
        "Demo mode active: live Ticket API PATCH status updates are disabled.";
    } else if (!hasTicketId) {
      dom.trackOpApiNote.textContent = "Status updates require an issued Ticket ID.";
    } else if (!hasTicketApi) {
      dom.trackOpApiNote.textContent =
        "Ticket API URL is not configured in dashboard/config.js.";
    } else {
      dom.trackOpApiNote.textContent =
        "Status changes require confirmation and send PATCH /tickets/{ticket_id}/status.";
    }
  }
}

function displayTrackedIssue(issue, { notFoundReason = "" } = {}) {
  state.track.isLoading = false;
  if (dom.trackLoading) dom.trackLoading.hidden = true;
  if (dom.trackError) dom.trackError.hidden = !state.track.errorMsg;

  if (!issue) {
    state.track.trackedIssue = null;
    state.track.trackedTicketId = "";
    dom.trackEmpty.hidden = true;
    dom.trackResult.hidden = true;
    dom.trackNotFound.hidden = Boolean(state.track.errorMsg);
    dom.trackNotFoundCopy.textContent =
      notFoundReason ||
      `No ticket with Ticket ID "${dom.trackInput.value.trim()}" was found.`;
    renderTrackSamples(state.issues);
    return;
  }

  state.track.errorMsg = "";
  if (dom.trackError) dom.trackError.hidden = true;
  state.track.trackedIssue = issue;
  state.track.trackedTicketId = issue.ticket_id || "";

  dom.trackEmpty.hidden = true;
  dom.trackNotFound.hidden = true;
  dom.trackResult.hidden = false;

  const hasSeverity =
    issue.severity_score !== null &&
    issue.severity_score !== undefined &&
    Number.isFinite(Number(issue.severity_score));
  const sev = hasSeverity ? clampSeverity(issue.severity_score) : null;
  const rawStatus = getEffectiveTrackStatus(issue);
  const statusInfo = getCitizenStatusInfo(rawStatus, issue);

  dom.trackTicketId.textContent = issue.ticket_id || "Unissued";

  const statusBadge = document.createElement("span");
  statusBadge.id = "track-status-badge";
  statusBadge.className = `status-pill ${getCitizenStatusPillClass(rawStatus)}`;
  statusBadge.textContent = statusInfo.label;
  dom.trackStatusBadge.replaceWith(statusBadge);
  dom.trackStatusBadge = statusBadge;

  if (sev !== null) {
    dom.trackSeverityBadge.className = `drawer-sev-badge badge-sev-${sev}`;
    dom.trackSeverityBadge.textContent = `Severity ${SEVERITY_LABELS[sev]}`;
  } else {
    dom.trackSeverityBadge.className = "drawer-sev-badge";
    dom.trackSeverityBadge.textContent = "Severity Unavailable";
  }

  if (dom.trackCitizenBanner) {
    dom.trackCitizenBanner.className = `track-citizen-banner is-${statusInfo.tone}`;
  }
  if (dom.trackCitizenStage) {
    dom.trackCitizenStage.textContent = statusInfo.stage;
  }
  if (dom.trackCitizenCopy) {
    dom.trackCitizenCopy.textContent = statusInfo.copy;
  }

  dom.trackDepartment.textContent = issue.department || "Unassigned";
  dom.trackCategory.replaceChildren(createCategoryBadgeContent(issue.category));

  if (dom.trackSubmittedAt) {
    dom.trackSubmittedAt.textContent =
      issue.has_source_timestamp && issue.created_at
        ? `${formatAbsoluteTime(issue.created_at)} (${formatRelativeTime(issue.created_at)})`
        : "Unavailable";
  }

  if (dom.trackUpdatedAt) {
    const actualUpdatedIso = getActualLastUpdatedIso(issue);
    dom.trackUpdatedAt.textContent = actualUpdatedIso
      ? `${formatAbsoluteTime(actualUpdatedIso)} (${formatRelativeTime(actualUpdatedIso)})`
      : "Unavailable (no update timestamp recorded)";
  }

  const safeReason = sanitizeCitizenText(issue.severity_reason);
  if (sev !== null) {
    dom.trackSeverityReason.textContent = safeReason
      ? `Level ${SEVERITY_LABELS[sev]} — ${safeReason}`
      : `Level ${SEVERITY_LABELS[sev]} (no detailed reasoning provided)`;
  } else {
    dom.trackSeverityReason.textContent = safeReason || "Unavailable (not assessed)";
  }

  dom.trackAddress.textContent =
    sanitizeCitizenText(issue.address) || "Location unavailable";
  dom.trackDescription.textContent =
    sanitizeCitizenText(issue.description) || "No description recorded.";

  renderTrackTimeline(issue, statusInfo);
  syncTrackOperatorControls(issue);
  renderTrackSamples(state.issues);
}

async function handleTrackSubmit(event) {
  event.preventDefault();
  const query = dom.trackInput.value.trim();
  state.track.errorMsg = "";
  setTrackOperatorStatusMsg("");
  clearTrackOperatorConfirmation();

  if (!query) {
    state.track.trackedIssue = null;
    state.track.trackedTicketId = "";
    if (dom.trackLoading) dom.trackLoading.hidden = true;
    if (dom.trackError) dom.trackError.hidden = true;
    dom.trackEmpty.hidden = false;
    dom.trackNotFound.hidden = true;
    dom.trackResult.hidden = true;
    renderTrackSamples(state.issues);
    return;
  }

  if (dom.trackClearBtn) dom.trackClearBtn.hidden = false;

  if (state.isMockMode) {
    const strictMatch = findIssueByStrictTicketId(query, state.issues);
    if (strictMatch) {
      displayTrackedIssue(strictMatch);
      return;
    }
    const uuidOnly = findIssueByIncidentUuidOnly(query, state.issues);
    const reason = uuidOnly
      ? uuidOnly.ticket_id
        ? `"${query}" matches an internal incident ID, not a Ticket ID. Search using Ticket ID "${uuidOnly.ticket_id}" instead.`
        : `Incident "${query}" does not have an issued Ticket ID yet (current status: ${uuidOnly.status || "received"}).`
      : "";
    displayTrackedIssue(null, { notFoundReason: reason });
    return;
  }

  const hasTicketApi = Boolean((window.CIVICLENS_CONFIG?.TICKET_API_URL || "").trim());
  let match = null;

  if (hasTicketApi) {
    state.track.isLoading = true;
    dom.trackEmpty.hidden = true;
    dom.trackNotFound.hidden = true;
    if (dom.trackError) dom.trackError.hidden = true;
    if (dom.trackLoading) dom.trackLoading.hidden = false;

    try {
      const remoteMatch = await DATA.lookupTicketById(query);
      match = remoteMatch ? mergeTrackedIssueWithLocal(remoteMatch) : null;
    } catch (err) {
      state.track.isLoading = false;
      if (dom.trackLoading) dom.trackLoading.hidden = true;
      state.track.errorMsg = err?.message || "Failed to contact Ticket API.";
      if (dom.trackErrorCopy) dom.trackErrorCopy.textContent = state.track.errorMsg;
      if (dom.trackError) dom.trackError.hidden = false;
      dom.trackResult.hidden = true;
      dom.trackNotFound.hidden = true;
      return;
    }
  } else {
    match = findIssueByStrictTicketId(query, state.issues);
  }

  if (!match) {
    const uuidOnly = findIssueByIncidentUuidOnly(query, state.issues);
    const reason = uuidOnly
      ? uuidOnly.ticket_id
        ? `"${query}" is an internal incident ID, not a Ticket ID. Search using Ticket ID "${uuidOnly.ticket_id}" instead.`
        : `Incident "${query}" has not been assigned a Ticket ID yet (status: ${uuidOnly.status || "received"}).`
      : "";
    displayTrackedIssue(null, { notFoundReason: reason });
    return;
  }

  displayTrackedIssue(match);
}

async function handleTrackRefreshClick() {
  const issue = state.track.trackedIssue;
  if (!issue || !issue.ticket_id || state.isMockMode) return;

  const hasSupabase = Boolean(
    String(CONFIG.SUPABASE_URL || "").trim() && String(CONFIG.SUPABASE_ANON_KEY || "").trim()
  );
  setTrackOperatorStatusMsg(`Refreshing ${issue.ticket_id}…`);
  try {
    const latest = hasSupabase
      ? await DATA.lookupTicketById(issue.ticket_id)
      : await DATA.fetchTicketDetails(issue.ticket_id);
    if (!latest) {
      setTrackOperatorStatusMsg(`Ticket ${issue.ticket_id} was not found.`, "error");
      return;
    }
    const merged = mergeTrackedIssueWithLocal(latest);
    const localIdx = state.issues.findIndex(
      (i) => String(i.ticket_id || "").toLowerCase() === issue.ticket_id.toLowerCase() && !i.is_duplicate
    );
    if (localIdx !== -1) {
      state.issues[localIdx] = { ...state.issues[localIdx], ...merged };
    }
    displayTrackedIssue(merged);
    setTrackOperatorStatusMsg(
      `Refreshed ${issue.ticket_id} from ${hasSupabase ? "Supabase" : "Ticket API"}.`,
      "success"
    );
  } catch (err) {
    setTrackOperatorStatusMsg(err?.message || "Failed to refresh ticket details.", "error");
  }
}

function handleTrackStatusConfirmPrompt() {
  const issue = state.track.trackedIssue;
  if (!issue || !issue.ticket_id || state.isMockMode) return;
  const hasTicketApi = Boolean((window.CIVICLENS_CONFIG?.TICKET_API_URL || "").trim());
  if (!hasTicketApi) return;

  const nextStatus = dom.trackOpStatusSelect?.value;
  if (!nextStatus) return;

  state.track.pendingStatus = nextStatus;
  if (dom.trackOpConfirmText) {
    dom.trackOpConfirmText.textContent = `Confirm status update for ${issue.ticket_id} to "${nextStatus}" via Ticket API?`;
  }
  if (dom.trackOpConfirmBox) dom.trackOpConfirmBox.hidden = false;
  if (dom.trackOpConfirmCancel) dom.trackOpConfirmCancel.focus();
}

async function executeTrackStatusUpdate() {
  const issue = state.track.trackedIssue;
  const nextStatus = state.track.pendingStatus;
  clearTrackOperatorConfirmation();
  if (!issue || !issue.ticket_id || !nextStatus) return;

  setTrackOperatorStatusMsg(`Updating ${issue.ticket_id} to "${nextStatus}"…`);
  try {
    const updated = await DATA.updateTicketStatus({
      ticketId: issue.ticket_id,
      status: nextStatus,
    });
    const confirmedStatus = updated.status || nextStatus;
    issue.ticket_status = confirmedStatus;
    if (updated.updated_at) {
      issue.updated_at = updated.updated_at;
    }
    for (const item of state.issues) {
      if (String(item.ticket_id || "").toLowerCase() === issue.ticket_id.toLowerCase()) {
        item.ticket_status = confirmedStatus;
        if (updated.updated_at) item.updated_at = updated.updated_at;
      }
    }
    displayTrackedIssue(issue);
    renderAll(false);
    setTrackOperatorStatusMsg(
      `Ticket ${issue.ticket_id} status updated to "${confirmedStatus}".`,
      "success"
    );
    showToast(`Ticket ${issue.ticket_id} updated to ${confirmedStatus}`);
  } catch (err) {
    setTrackOperatorStatusMsg(
      err?.message || `Failed to update status for ${issue.ticket_id}.`,
      "error"
    );
  }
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
  closeBtn.appendChild(createLucideIcon("x"));

  const removeToast = () => {
    if (toast.isConnected) toast.remove();
  };

  closeBtn.addEventListener("click", removeToast);
  toast.append(text, closeBtn);
  dom.toastStack.appendChild(toast);

  setTimeout(removeToast, 5500);
}

function syncSkeletons() {
  const loading = state.isInitialLoad;
  dom.kpiGrid.classList.toggle("is-loading", loading);
  dom.donutSkeleton.hidden = !loading;
  dom.deptSkeleton.hidden = !loading;
  dom.tableSkeleton.hidden = !loading;
  dom.intelSkeleton.hidden = !loading;
  if (loading) {
    dom.donutContainer.hidden = true;
    dom.donutEmpty.hidden = true;
    dom.deptBars.hidden = true;
    dom.deptEmpty.hidden = true;
    dom.intelTableWrapper.hidden = true;
    dom.intelEmptyState.hidden = true;
    dom.intelErrorState.hidden = true;
    dom.intelPagination.hidden = true;
  }
}

function syncMockControls() {
  dom.clearDemoBtn.hidden = !state.isMockMode;
  dom.loadDemoLabel.textContent = state.isMockMode ? "New mock report" : "Mock mode";
}

function isCriticalIssue(issue) {
  return (
    clampSeverity(issue.severity_score) === 5 ||
    String(issue.severity_label || "").toUpperCase() === "CRITICAL"
  );
}

function isHighPriorityIssue(issue) {
  return (
    clampSeverity(issue.severity_score) === 4 ||
    String(issue.severity_label || "").toUpperCase() === "HIGH"
  );
}

function isPendingVerificationIssue(issue) {
  return Boolean(issue.needs_review) || issue.status === "needs_review";
}

function isNewlyReceivedIssue(issue) {
  return issue.status === "received" || state.newArrivalIds.has(issue.id);
}

function matchesSeverityFilter(issue, severityFilter) {
  if (severityFilter === "all") return true;
  const sev = clampSeverity(issue.severity_score);
  const srcLabel = String(issue.severity_label || "").toUpperCase();
  if (severityFilter === "critical") return sev === 5 || srcLabel === "CRITICAL";
  if (severityFilter === "high") return sev === 4 || srcLabel === "HIGH";
  if (severityFilter === "medium") return sev === 3 || srcLabel === "MEDIUM" || srcLabel === "MODERATE";
  if (severityFilter === "low") return sev <= 2 || srcLabel === "LOW" || srcLabel === "MINOR";
  return true;
}

function matchesDateRange(issue, dateRange) {
  if (dateRange === "all") return true;
  const ms = new Date(issue.created_at || 0).getTime();
  if (Number.isNaN(ms)) return false;
  const ageMs = Date.now() - ms;
  const windows = {
    "1h": 60 * 60 * 1000,
    "24h": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000,
  };
  const limit = windows[dateRange];
  return limit ? ageMs <= limit : true;
}

function countActiveIntelFilters() {
  const f = state.intel;
  let count = 0;
  if (f.search.trim()) count += 1;
  if (f.severity !== "all") count += 1;
  if (f.category !== "all") count += 1;
  if (f.status !== "all") count += 1;
  if (f.department !== "all") count += 1;
  if (f.dateRange !== "all") count += 1;
  if (f.priorityCard === "received") count += 1;
  return count;
}

function renderIntelDepartmentOptions(issues) {
  const depts = [...new Set(issues.map((i) => i.department).filter(Boolean))].sort();
  const prev = state.intel.department;

  dom.intelDepartmentFilter.replaceChildren();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All departments";
  dom.intelDepartmentFilter.appendChild(allOpt);

  for (const dept of depts) {
    const opt = document.createElement("option");
    opt.value = dept;
    opt.textContent = dept;
    dom.intelDepartmentFilter.appendChild(opt);
  }

  if (prev !== "all" && depts.includes(prev)) {
    dom.intelDepartmentFilter.value = prev;
  } else if (prev !== "all" && !state.isInitialLoad && issues.length > 0) {
    state.intel.department = "all";
    dom.intelDepartmentFilter.value = "all";
  } else {
    dom.intelDepartmentFilter.value = prev;
  }
}

function getFilteredIntelIssues() {
  const f = state.intel;
  const q = f.search.trim().toLowerCase();

  let list = state.issues.filter((issue) => {
    if (f.priorityCard === "received" && !isNewlyReceivedIssue(issue)) {
      return false;
    }
    if (!matchesSeverityFilter(issue, f.severity)) return false;
    if (f.category !== "all" && String(issue.category || "other").toLowerCase() !== f.category) {
      return false;
    }
    if (f.status !== "all" && issue.status !== f.status) return false;
    if (f.department !== "all" && (issue.department || "Unassigned") !== f.department) {
      return false;
    }
    if (!matchesDateRange(issue, f.dateRange)) return false;

    if (q) {
      const haystack = [
        issue.id,
        issue.ticket_id,
        issue.description,
        issue.address,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  list = [...list].sort((a, b) => {
    switch (f.sortBy) {
      case "time_asc":
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      case "severity_desc": {
        const diff = clampSeverity(b.severity_score) - clampSeverity(a.severity_score);
        if (diff !== 0) return diff;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      case "severity_asc": {
        const diff = clampSeverity(a.severity_score) - clampSeverity(b.severity_score);
        if (diff !== 0) return diff;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      case "status_asc":
        return String(a.status || "").localeCompare(String(b.status || ""));
      case "status_desc":
        return String(b.status || "").localeCompare(String(a.status || ""));
      case "time_desc":
      default:
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    }
  });

  return list;
}

function renderPriorityCards() {
  const criticalCount = state.issues.filter(isCriticalIssue).length;
  const highCount = state.issues.filter(isHighPriorityIssue).length;
  const pendingCount = state.issues.filter(isPendingVerificationIssue).length;
  const receivedCount = state.issues.filter(isNewlyReceivedIssue).length;

  dom.prioCriticalCount.textContent = String(criticalCount);
  dom.prioHighCount.textContent = String(highCount);
  dom.prioPendingCount.textContent = String(pendingCount);
  dom.prioReceivedCount.textContent = String(receivedCount);

  const active = state.intel.priorityCard;
  const cardMap = [
    [dom.prioCritical, active === "critical"],
    [dom.prioHigh, active === "high"],
    [dom.prioPending, active === "pending"],
    [dom.prioReceived, active === "received"],
  ];
  for (const [btn, isOn] of cardMap) {
    btn.classList.toggle("is-active", isOn);
    btn.setAttribute("aria-pressed", String(isOn));
  }
}

function formatLocationDisplay(issue) {
  if (issue.address) return issue.address;
  if (Number.isFinite(issue.latitude) && Number.isFinite(issue.longitude)) {
    return `${issue.latitude.toFixed(4)}, ${issue.longitude.toFixed(4)}`;
  }
  return "Location unavailable";
}

function renderIncidentIntelligence() {
  dom.subtabIntelCount.textContent = String(state.issues.length);
  dom.intelCity.textContent = state.selectedCity;
  dom.intelSync.textContent = state.lastSyncText;

  dom.intelModeBadge.className = "intel-mode-pill mono-meta";
  if (state.isMockMode) {
    dom.intelModeBadge.textContent = "DEMO / SIMULATED";
    dom.intelModeBadge.classList.add("is-demo");
  } else if (state.apiReachable) {
    dom.intelModeBadge.textContent = "LIVE";
    dom.intelModeBadge.classList.add("is-live");
  } else if (state.isInitialLoad) {
    dom.intelModeBadge.textContent = "CONNECTING";
  } else {
    dom.intelModeBadge.textContent = "UNREACHABLE";
    dom.intelModeBadge.classList.add("is-error");
  }

  renderIntelDepartmentOptions(state.issues);
  renderPriorityCards();

  const filtered = getFilteredIntelIssues();
  const activeFilterCount = countActiveIntelFilters();
  dom.intelVisibleCount.textContent = `${filtered.length} / ${state.issues.length}`;
  dom.intelFilterCount.textContent = String(activeFilterCount);
  dom.intelClearFiltersBtn.disabled = activeFilterCount === 0;
  dom.intelTableSubtitle.textContent = `${filtered.length} matching incident${filtered.length === 1 ? "" : "s"}`;

  if (state.isInitialLoad) {
    return;
  }

  dom.intelTbody.replaceChildren();

  if (!state.isMockMode && !state.apiReachable && state.issues.length === 0) {
    dom.intelTableWrapper.hidden = true;
    dom.intelEmptyState.hidden = true;
    dom.intelPagination.hidden = true;
    dom.intelErrorState.hidden = false;
    return;
  }
  dom.intelErrorState.hidden = true;

  if (filtered.length === 0) {
    dom.intelTableWrapper.hidden = true;
    dom.intelPagination.hidden = true;
    dom.intelEmptyState.hidden = false;
    dom.intelEmptyClearBtn.hidden = activeFilterCount === 0;
    dom.intelEmptyMockBtn.hidden = state.isMockMode || state.issues.length > 0;
    dom.intelEmptyCopy.textContent =
      state.issues.length === 0
        ? "No incidents received yet. Enable mock mode to preview simulated live arrivals."
        : "No incidents match the active filters. Adjust criteria or clear all filters.";
    return;
  }

  dom.intelEmptyState.hidden = true;
  dom.intelTableWrapper.hidden = false;

  const totalPages = Math.max(1, Math.ceil(filtered.length / state.intel.pageSize));
  if (state.intel.page > totalPages) state.intel.page = totalPages;
  if (state.intel.page < 1) state.intel.page = 1;

  const startIdx = (state.intel.page - 1) * state.intel.pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + state.intel.pageSize);

  const fragment = document.createDocumentFragment();
  for (const issue of pageItems) {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    row.dataset.issueId = issue.id;

    if (state.selectedIssueId && issue.id === state.selectedIssueId) {
      row.classList.add("is-selected");
    }
    if (state.newArrivalIds.has(issue.id)) {
      row.classList.add("is-new-arrival");
    }

    const activate = () => handleIssueSelect(issue, row);
    row.addEventListener("click", activate);
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });

    // 1. Incident ID (+ subtle NEW badge)
    const idTh = document.createElement("th");
    idTh.scope = "row";
    const idWrap = document.createElement("span");
    idWrap.className = "intel-id-cell";
    const displayId = issue.ticket_id || (issue.id ? issue.id.slice(0, 10) : "PENDING");
    idWrap.appendChild(document.createTextNode(displayId));
    if (state.newArrivalIds.has(issue.id)) {
      const newPill = document.createElement("span");
      newPill.className = "new-arrival-pill";
      newPill.textContent = "NEW";
      idWrap.appendChild(newPill);
    }
    idTh.appendChild(idWrap);

    // 2. Incident description
    const descTd = document.createElement("td");
    descTd.className = "intel-desc-cell";
    const descText = issue.description || "No description provided";
    descTd.textContent = descText;
    descTd.title = descText;

    // 3. Category
    const catTd = document.createElement("td");
    catTd.appendChild(createCategoryBadgeContent(issue.category));

    // 4. Location
    const locTd = document.createElement("td");
    locTd.className = "address-cell";
    const locText = formatLocationDisplay(issue);
    locTd.textContent = locText;
    locTd.title = locText;

    // 5. Severity (preserving original severity_label alongside normalized score)
    const sevTd = document.createElement("td");
    const sevWrap = document.createElement("span");
    sevWrap.className = "severity-cell-wrap";
    if (issue.severity_score === null) {
      const unrated = document.createElement("span");
      unrated.className = "severity-source-tag";
      unrated.textContent = issue.severity_label || "Unscored";
      sevWrap.appendChild(unrated);
    } else {
      const sev = clampSeverity(issue.severity_score);
      const sevBadge = document.createElement("span");
      sevBadge.className = `badge badge-sev-${sev}`;
      sevBadge.textContent = SEVERITY_LABELS[sev];
      sevWrap.appendChild(sevBadge);
      if (issue.severity_label) {
        const srcTag = document.createElement("span");
        srcTag.className = "severity-source-tag";
        srcTag.title = `Source severity label: ${issue.severity_label}`;
        srcTag.textContent = issue.severity_label;
        sevWrap.appendChild(srcTag);
      }
    }
    sevTd.appendChild(sevWrap);

    // 6. Status
    const statusTd = document.createElement("td");
    statusTd.appendChild(buildStatusBadge(issue, { interactiveDuplicate: true }));

    // 7. Department
    const deptTd = document.createElement("td");
    deptTd.textContent = issue.department || "Unassigned";

    // 8. Reported time
    const timeTd = document.createElement("td");
    timeTd.className = "time-cell";
    timeTd.textContent = formatRelativeTime(issue.created_at);
    timeTd.title = formatAbsoluteTime(issue.created_at);

    // 9. Action (Inspect + Locate on Map)
    const actionTd = document.createElement("td");
    const actionWrap = document.createElement("span");
    actionWrap.className = "intel-actions-cell";

    const inspectBtn = document.createElement("button");
    inspectBtn.type = "button";
    inspectBtn.className = "btn btn-secondary btn-row-action";
    inspectBtn.textContent = "Inspect";
    inspectBtn.setAttribute("aria-label", `Inspect incident ${displayId}`);
    inspectBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      handleIssueSelect(issue, row);
    });

    const locateBtn = document.createElement("button");
    locateBtn.type = "button";
    locateBtn.className = "btn btn-secondary btn-locate-icon";
    locateBtn.title = isValidIssueCoords(issue)
      ? "Locate on Incident Map"
      : "No valid coordinates for map";
    locateBtn.setAttribute("aria-label", `Locate incident ${displayId} on map`);
    locateBtn.appendChild(createLucideIcon("mapPin"));
    locateBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      locateIssueOnMap(issue, { openDrawer: false, navigateToMap: true, rowElement: row });
    });

    actionWrap.append(inspectBtn, locateBtn);
    actionTd.appendChild(actionWrap);

    row.append(
      idTh,
      descTd,
      catTd,
      locTd,
      sevTd,
      statusTd,
      deptTd,
      timeTd,
      actionTd
    );
    fragment.appendChild(row);
  }

  dom.intelTbody.appendChild(fragment);

  dom.intelPagination.hidden = false;
  const endIdx = startIdx + pageItems.length;
  dom.intelPageInfo.textContent = `Showing ${startIdx + 1}–${endIdx} of ${filtered.length}`;
  dom.intelPageLabel.textContent = `Page ${state.intel.page} of ${totalPages}`;
  dom.intelPrevBtn.disabled = state.intel.page <= 1;
  dom.intelNextBtn.disabled = state.intel.page >= totalPages;
}

function clearAllIntelFilters() {
  state.intel.search = "";
  state.intel.severity = "all";
  state.intel.category = "all";
  state.intel.status = "all";
  state.intel.department = "all";
  state.intel.dateRange = "all";
  state.intel.priorityCard = null;
  state.intel.page = 1;

  dom.intelSearchInput.value = "";
  dom.intelSeverityFilter.value = "all";
  dom.intelCategoryFilter.value = "all";
  dom.intelStatusFilter.value = "all";
  dom.intelDepartmentFilter.value = "all";
  dom.intelDateFilter.value = "all";

  renderIncidentIntelligence();
}

function togglePriorityCard(priorityKey) {
  if (state.intel.priorityCard === priorityKey) {
    state.intel.priorityCard = null;
    if (priorityKey === "critical" || priorityKey === "high") {
      state.intel.severity = "all";
      dom.intelSeverityFilter.value = "all";
    } else if (priorityKey === "pending") {
      state.intel.status = "all";
      dom.intelStatusFilter.value = "all";
    }
  } else {
    state.intel.priorityCard = priorityKey;
    state.intel.severity = "all";
    state.intel.status = "all";
    dom.intelSeverityFilter.value = "all";
    dom.intelStatusFilter.value = "all";

    if (priorityKey === "critical") {
      state.intel.severity = "critical";
      dom.intelSeverityFilter.value = "critical";
    } else if (priorityKey === "high") {
      state.intel.severity = "high";
      dom.intelSeverityFilter.value = "high";
    } else if (priorityKey === "pending") {
      state.intel.status = "needs_review";
      dom.intelStatusFilter.value = "needs_review";
    }
  }

  state.intel.page = 1;
  renderIncidentIntelligence();
}

function computeSpatialBuckets(validIssues) {
  const buckets = new Map();
  for (const issue of validIssues) {
    const coords = isValidIssueCoords(issue);
    if (!coords) continue;
    // ~1.1 km spatial bucket (0.01 deg lat/lng) purely for summary grouping
    const latKey = Math.round(coords.lat * 100);
    const lngKey = Math.round(coords.lng * 100);
    const key = `${latKey}:${lngKey}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        items: [],
        sumLat: 0,
        sumLng: 0,
        maxSeverity: 1,
      });
    }
    const bucket = buckets.get(key);
    bucket.items.push(issue);
    bucket.sumLat += coords.lat;
    bucket.sumLng += coords.lng;
    bucket.maxSeverity = Math.max(bucket.maxSeverity, clampSeverity(issue.severity_score));
  }

  return [...buckets.values()]
    .map((b) => ({
      ...b,
      lat: b.sumLat / b.items.length,
      lng: b.sumLng / b.items.length,
    }))
    .sort((a, b) => b.items.length - a.items.length || b.maxSeverity - a.maxSeverity);
}

function countActiveMapFilters() {
  let count = 0;
  if (state.mapView.search.trim()) count += 1;
  if (state.mapView.severity !== "all") count += 1;
  if (state.mapView.category !== "all") count += 1;
  if (state.mapView.status !== "all") count += 1;
  if (state.mapView.department !== "all") count += 1;
  return count;
}

function renderMapDepartmentOptions(issues) {
  if (!dom.mapDepartmentFilter) return;
  const previous = state.mapView.department;
  const departments = [...new Set(issues.map((i) => i.department).filter(Boolean))].sort();

  dom.mapDepartmentFilter.replaceChildren();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All departments";
  dom.mapDepartmentFilter.appendChild(allOpt);

  for (const dept of departments) {
    const opt = document.createElement("option");
    opt.value = dept;
    opt.textContent = dept;
    dom.mapDepartmentFilter.appendChild(opt);
  }

  dom.mapDepartmentFilter.value = departments.includes(previous) ? previous : "all";
  if (dom.mapDepartmentFilter.value !== previous) {
    state.mapView.department = "all";
  }
}

function getFilteredMapIssues() {
  const search = state.mapView.search.trim().toLowerCase();
  return state.issues.filter((issue) => {
    if (!matchesSeverityFilter(issue, state.mapView.severity)) return false;

    if (state.mapView.category !== "all") {
      if (String(issue.category || "other").toLowerCase() !== state.mapView.category) {
        return false;
      }
    }

    if (state.mapView.status !== "all" && issue.status !== state.mapView.status) {
      return false;
    }

    if (state.mapView.department !== "all" && issue.department !== state.mapView.department) {
      return false;
    }

    if (search) {
      const hay = [
        issue.id,
        issue.ticket_id,
        issue.description,
        issue.address,
        issue.department,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }

    return true;
  });
}

function clearAllMapFilters({ render = true } = {}) {
  state.mapView.search = "";
  state.mapView.severity = "all";
  state.mapView.category = "all";
  state.mapView.status = "all";
  state.mapView.department = "all";
  state.mapView.noticeMessage = "";

  if (dom.mapSearchInput) dom.mapSearchInput.value = "";
  if (dom.mapSeverityFilter) dom.mapSeverityFilter.value = "all";
  if (dom.mapCategoryFilter) dom.mapCategoryFilter.value = "all";
  if (dom.mapStatusFilter) dom.mapStatusFilter.value = "all";
  if (dom.mapDepartmentFilter) dom.mapDepartmentFilter.value = "all";

  if (render) {
    renderMapView({ fitBounds: true });
  }
}

function renderMapPreviewCard(issueOverride = null) {
  if (!dom.mapPreviewCard) return;
  const targetId = issueOverride?.id || state.mapView.previewIssueId;
  const issue = targetId ? state.issues.find((i) => i.id === targetId) : null;

  if (!issue) {
    state.mapView.previewIssueId = null;
    dom.mapPreviewCard.hidden = true;
    return;
  }

  const displayId = issue.ticket_id || issue.id.slice(0, 10) || "PENDING";
  dom.previewId.textContent = displayId;

  if (issue.severity_score === null) {
    dom.previewSeverity.className = "drawer-sev-badge badge-sev-1";
    dom.previewSeverity.textContent = "Unscored";
  } else {
    const sev = clampSeverity(issue.severity_score);
    dom.previewSeverity.className = `drawer-sev-badge badge-sev-${sev}`;
    dom.previewSeverity.textContent = `Severity ${SEVERITY_LABELS[sev]}`;
  }

  if (issue.severity_label) {
    dom.previewSeverityLabel.textContent = issue.severity_label;
    dom.previewSeverityLabel.hidden = false;
  } else {
    dom.previewSeverityLabel.hidden = true;
  }

  dom.previewStatus.replaceWith(buildStatusBadge(issue, { interactiveDuplicate: false }));
  dom.previewStatus = dom.mapPreviewCard.querySelector(".status-pill");

  dom.previewDescription.textContent = issue.description || "No description provided.";
  dom.previewCategory.replaceChildren(createCategoryBadgeContent(issue.category));
  dom.previewTicketId.textContent = issue.ticket_id || "Pending";
  dom.previewAddress.textContent = formatLocationDisplay(issue);
  dom.previewDepartment.textContent = issue.department || "Unassigned";
  dom.previewTime.textContent = `${formatRelativeTime(issue.created_at)} (${formatAbsoluteTime(issue.created_at)})`;

  dom.mapPreviewCard.hidden = false;
}

function renderGeoIntelligence(allIssues, filteredAll, validFiltered) {
  if (!dom.geoValidCount) return;

  const allValid = allIssues.filter((i) => Boolean(isValidIssueCoords(i)));
  const totalExcluded = allIssues.length - allValid.length;
  const criticalPlotted = validFiltered.filter(isCriticalIssue).length;

  dom.geoValidCount.textContent = String(allValid.length);
  dom.geoCriticalCount.textContent = String(criticalPlotted);
  dom.geoExcludedCount.textContent = String(totalExcluded);

  if (validFiltered.length === 0) {
    dom.geoTopCategory.textContent = "—";
  } else {
    const catCounts = new Map();
    for (const issue of validFiltered) {
      const key = String(issue.category || "other").toLowerCase();
      catCounts.set(key, (catCounts.get(key) || 0) + 1);
    }
    const [topKey, topCount] = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    dom.geoTopCategory.textContent = `${getCategoryMeta(topKey).label} (${topCount})`;
  }

  dom.geoClusterList.replaceChildren();
  const multiClusters = computeSpatialBuckets(validFiltered).filter((b) => b.items.length >= 2);

  if (validFiltered.length === 0) {
    dom.geoSummaryCopy.textContent =
      filteredAll.length > 0
        ? "Filtered incidents do not have valid geographic coordinates."
        : "No geolocated incidents currently loaded.";
    return;
  }

  if (multiClusters.length === 0) {
    dom.geoSummaryCopy.textContent =
      "Insufficient spatial concentration: plotted incidents sit in distinct locations without a dense cluster.";
    return;
  }

  dom.geoSummaryCopy.textContent = `${multiClusters.length} spatial zone${multiClusters.length === 1 ? "" : "s"} contain multiple geolocated incidents.`;

  for (const bucket of multiClusters.slice(0, 4)) {
    const li = document.createElement("li");
    li.className = "geo-cluster-item";

    const sampleAddr = bucket.items.find((i) => i.address)?.address || `${bucket.lat.toFixed(3)}, ${bucket.lng.toFixed(3)}`;
    const left = document.createElement("span");
    left.textContent = sampleAddr.split(",")[0].slice(0, 32);
    left.title = sampleAddr;

    const right = document.createElement("strong");
    right.className = "mono-meta";
    right.textContent = `${bucket.items.length} · S${bucket.maxSeverity}`;

    li.append(left, right);
    dom.geoClusterList.appendChild(li);
  }

  if (totalExcluded > 0) {
    dom.geoUnlocatedNote.textContent = `${totalExcluded} incident${totalExcluded === 1 ? " has" : "s have"} missing or out-of-range coordinates and ${totalExcluded === 1 ? "is" : "are"} excluded from plotting.`;
  } else {
    dom.geoUnlocatedNote.textContent =
      "All active incidents passed coordinate range & placeholder checks.";
  }
}

function renderMapView({ fitBounds = false } = {}) {
  if (!dom.viewMap) return;

  dom.mapviewCity.textContent = state.selectedCity;
  dom.mapviewSync.textContent = state.lastSyncText;
  dom.mapviewModeBadge.className = "intel-mode-pill mono-meta";
  if (state.isMockMode) {
    dom.mapviewModeBadge.textContent = "DEMO / SIMULATED";
    dom.mapviewModeBadge.classList.add("is-demo");
  } else if (state.apiReachable) {
    dom.mapviewModeBadge.textContent = "LIVE";
    dom.mapviewModeBadge.classList.add("is-live");
  } else if (state.isInitialLoad) {
    dom.mapviewModeBadge.textContent = "CONNECTING";
  } else {
    dom.mapviewModeBadge.textContent = "UNREACHABLE";
    dom.mapviewModeBadge.classList.add("is-error");
  }

  if (dom.mapClusterToggle) {
    dom.mapClusterToggle.setAttribute("aria-pressed", String(state.mapView.clusteringEnabled));
  }
  if (dom.mapDensityToggle) {
    dom.mapDensityToggle.setAttribute("aria-pressed", String(state.mapView.densityEnabled));
  }

  renderMapDepartmentOptions(state.issues);

  const filteredAll = getFilteredMapIssues();
  const validFiltered = filteredAll.filter((i) => Boolean(isValidIssueCoords(i)));
  const totalExcluded = state.issues.filter((i) => !isValidIssueCoords(i)).length;
  const activeCount = countActiveMapFilters();

  dom.mapviewPlottedCount.textContent = `${validFiltered.length} / ${state.issues.length}`;
  dom.mapviewExcludedCount.textContent = String(totalExcluded);
  dom.mapResultCount.textContent = `${validFiltered.length} geolocated (${filteredAll.length} matching filters)`;
  dom.mapActiveFilters.textContent = `${activeCount} active`;
  dom.mapClearFiltersBtn.disabled = activeCount === 0;

  if (state.mapView.noticeMessage) {
    dom.mapNoticeText.textContent = state.mapView.noticeMessage;
    dom.mapNoticeClearBtn.hidden = activeCount === 0;
    dom.mapNoticeBanner.hidden = false;
  } else if (activeCount > 0 && validFiltered.length === 0) {
    dom.mapNoticeText.textContent = "No geolocated incidents match the active map filters.";
    dom.mapNoticeClearBtn.hidden = false;
    dom.mapNoticeBanner.hidden = false;
  } else {
    dom.mapNoticeBanner.hidden = true;
  }

  renderGeoIntelligence(state.issues, filteredAll, validFiltered);
  renderMapPreviewCard();

  if (state.activeNav === "map") {
    renderMapMarkers(filteredAll, fitBounds, {
      enableClustering: state.mapView.clusteringEnabled,
    });
  }
}

function normalizeExecutionStatus(rawStatus, hasError = false) {
  if (hasError) return "failed";
  const s = String(rawStatus || "").trim().toLowerCase();
  if (["failed", "fail", "error", "errored", "aborted", "timeout"].includes(s)) return "failed";
  if (["active", "running", "processing", "in_progress"].includes(s)) return "running";
  if (["done", "ok", "completed", "complete", "success"].includes(s)) return "success";
  return "waiting";
}

function matchMonitoredAgentKey(rawAgent) {
  const upper = String(rawAgent || "").trim().toUpperCase();
  if (!upper) return null;
  for (const agent of MONITORED_AGENTS) {
    if (agent.aliases.some((alias) => upper.includes(alias))) {
      return agent.key;
    }
  }
  return null;
}

function formatDurationMs(durationMs) {
  if (durationMs === null || durationMs === undefined || !Number.isFinite(durationMs)) {
    return "Not Available";
  }
  if (durationMs < 1000) return `${Math.round(durationMs)} ms`;
  return `${(durationMs / 1000).toFixed(2)} s`;
}

function executionStatusBadgeInfo(status) {
  switch (status) {
    case "success":
      return { label: "Success", cls: "status-ticketed" };
    case "failed":
      return { label: "Failed", cls: "status-failed" };
    case "running":
      return { label: "Running", cls: "status-received" };
    case "waiting":
      return { label: "Waiting", cls: "status-needs_review" };
    default:
      return { label: "Unverified", cls: "is-unverified" };
  }
}

function buildAgentTelemetry(issues) {
  const byAgent = new Map();
  for (const def of MONITORED_AGENTS) {
    byAgent.set(def.key, {
      ...def,
      events: [],
      incidentsMap: new Map(),
      executionCount: 0,
      successCount: 0,
      failedCount: 0,
      runningCount: 0,
      waitingCount: 0,
      durationSumMs: 0,
      durationCount: 0,
      lastTimestamp: null,
      lastTimeMs: -Infinity,
      latestError: null,
      latestErrorMs: -Infinity,
      status: "unverified",
    });
  }

  const allEvents = [];
  let totalSuccess = 0;
  let totalFailed = 0;
  let globalDurationSum = 0;
  let globalDurationCount = 0;

  for (const issue of issues) {
    if (!Array.isArray(issue.workflow_log) || issue.workflow_log.length === 0) continue;

    for (let idx = 0; idx < issue.workflow_log.length; idx += 1) {
      const entry = issue.workflow_log[idx];
      const hasError = Boolean(entry.error);
      const execStatus = normalizeExecutionStatus(entry.status, hasError);
      const matchedKey = matchMonitoredAgentKey(entry.agent);
      const agentLabel = matchedKey || (entry.agent ? String(entry.agent) : "Workflow Event");
      const timestamp = entry.timestamp || entry.started_at || entry.finished_at || issue.created_at || null;
      const parsedMs = timestamp ? new Date(timestamp).getTime() : NaN;
      const timeMs = Number.isFinite(parsedMs) ? parsedMs : 0;
      const durationMs =
        entry.duration_ms !== null && entry.duration_ms !== undefined && Number.isFinite(Number(entry.duration_ms))
          ? Number(entry.duration_ms)
          : null;
      const errorText = entry.error || (execStatus === "failed" ? entry.detail || "Execution failed" : null);

      const eventRecord = {
        execId: entry.execution_id || `LOG-${(issue.ticket_id || issue.id.slice(0, 8))}-${idx + 1}`,
        workflowName: entry.workflow_name || (issue.ticket_id ? `${issue.ticket_id} Pipeline` : `Issue ${issue.id.slice(0, 8)}`),
        issue,
        agentKey: matchedKey,
        agentLabel,
        status: execStatus,
        timestamp,
        timeMs,
        durationMs,
        detail: entry.detail || "—",
        errorText,
        failedNode: entry.failed_node || (execStatus === "failed" ? agentLabel : null),
      };

      allEvents.push(eventRecord);
      if (execStatus === "success") totalSuccess += 1;
      if (execStatus === "failed") totalFailed += 1;
      if (durationMs !== null) {
        globalDurationSum += durationMs;
        globalDurationCount += 1;
      }

      if (matchedKey && byAgent.has(matchedKey)) {
        const bucket = byAgent.get(matchedKey);
        bucket.events.push(eventRecord);
        bucket.incidentsMap.set(issue.id, issue);
        bucket.executionCount += 1;
        if (execStatus === "success") bucket.successCount += 1;
        else if (execStatus === "failed") bucket.failedCount += 1;
        else if (execStatus === "running") bucket.runningCount += 1;
        else bucket.waitingCount += 1;

        if (durationMs !== null) {
          bucket.durationSumMs += durationMs;
          bucket.durationCount += 1;
        }
        if (timestamp && timeMs >= bucket.lastTimeMs) {
          bucket.lastTimeMs = timeMs;
          bucket.lastTimestamp = timestamp;
        }
        if (errorText && timeMs >= bucket.latestErrorMs) {
          bucket.latestErrorMs = timeMs;
          bucket.latestError = errorText;
        }
      }
    }
  }

  for (const bucket of byAgent.values()) {
    bucket.events.sort((a, b) => b.timeMs - a.timeMs);
    bucket.avgDurationMs = bucket.durationCount > 0 ? bucket.durationSumMs / bucket.durationCount : null;
    if (bucket.executionCount === 0) {
      bucket.status = "unverified";
    } else if (bucket.events[0]?.status === "failed" || bucket.failedCount > 0 && bucket.events[0]?.status !== "success") {
      bucket.status = "failed";
    } else if (bucket.runningCount > 0) {
      bucket.status = "running";
    } else if (bucket.successCount > 0) {
      bucket.status = "success";
    } else {
      bucket.status = "waiting";
    }
  }

  allEvents.sort((a, b) => b.timeMs - a.timeMs);
  const completedOrFailed = totalSuccess + totalFailed;
  const successRatePct =
    completedOrFailed > 0 ? `${Math.round((totalSuccess / completedOrFailed) * 100)}%` : "Not Available";

  return {
    agents: MONITORED_AGENTS.map((d) => byAgent.get(d.key)),
    byAgent,
    allEvents,
    totals: {
      totalExecutions: allEvents.length,
      totalSuccess,
      totalFailed,
      successRate: successRatePct,
      avgDurationMs: globalDurationCount > 0 ? globalDurationSum / globalDurationCount : null,
      hasTiming: globalDurationCount > 0,
    },
  };
}

function selectMonitoredAgent(agentKey, telemetryOverride = null) {
  if (!MONITORED_AGENTS.some((a) => a.key === agentKey)) return;
  state.selectedAgentKey = agentKey;
  const telemetry = telemetryOverride || buildAgentTelemetry(state.issues);
  renderAgentPipelineFlow(telemetry);
  renderAgentCards(telemetry);
  renderAgentDetailPanel(telemetry);
}

function renderAgentPipelineFlow(telemetry) {
  if (!dom.agentsFlowList) return;
  dom.agentsFlowList.replaceChildren();

  telemetry.agents.forEach((agent, index) => {
    const isSelected = state.selectedAgentKey === agent.key;
    const badgeInfo = executionStatusBadgeInfo(agent.status);

    const li = document.createElement("li");
    li.className = "agents-flow-item";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `agents-flow-node${isSelected ? " is-selected" : ""}`;
    btn.setAttribute("aria-pressed", String(isSelected));
    btn.setAttribute(
      "aria-label",
      `Stage ${agent.order}: ${agent.key} (${agent.responsibility}) — ${badgeInfo.label}`
    );

    const dot = document.createElement("span");
    dot.className = `agents-flow-dot is-${agent.status}`;
    dot.setAttribute("aria-hidden", "true");

    const order = document.createElement("span");
    order.className = "agents-flow-order";
    order.textContent = String(agent.order).padStart(2, "0");

    const name = document.createElement("span");
    name.className = "agents-flow-name";
    name.textContent = agent.key;

    const statusTag = document.createElement("span");
    statusTag.className = "mono-meta panel-subtitle";
    statusTag.textContent = badgeInfo.label;

    btn.append(dot, order, name, statusTag);
    btn.addEventListener("click", () => selectMonitoredAgent(agent.key));
    li.appendChild(btn);

    if (index < telemetry.agents.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "agents-flow-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      li.appendChild(arrow);
    }

    dom.agentsFlowList.appendChild(li);
  });
}

function renderAgentCards(telemetry) {
  if (!dom.agentsCardsGrid) return;
  dom.agentsCardsGrid.replaceChildren();

  const fragment = document.createDocumentFragment();
  for (const agent of telemetry.agents) {
    const isSelected = state.selectedAgentKey === agent.key;
    const badgeInfo = executionStatusBadgeInfo(agent.status);

    const card = document.createElement("article");
    card.className = `agent-card${isSelected ? " is-selected" : ""}`;
    card.tabIndex = 0;
    card.dataset.agentKey = agent.key;
    card.setAttribute("aria-label", `${agent.key} agent card, status ${badgeInfo.label}`);

    const activate = () => selectMonitoredAgent(agent.key);
    card.addEventListener("click", activate);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });

    const top = document.createElement("div");
    top.className = "agent-card-top";

    const titleWrap = document.createElement("div");
    const stepEyebrow = document.createElement("span");
    stepEyebrow.className = "drawer-eyebrow";
    stepEyebrow.textContent = `Stage ${String(agent.order).padStart(2, "0")}`;

    const h4 = document.createElement("h4");
    h4.className = "agent-card-title";
    h4.textContent = agent.key;
    titleWrap.append(stepEyebrow, h4);

    const statusPill = document.createElement("span");
    statusPill.className = `status-pill ${badgeInfo.cls}`;
    statusPill.textContent = badgeInfo.label;
    top.append(titleWrap, statusPill);

    const roleP = document.createElement("p");
    roleP.className = "agent-card-role";
    roleP.textContent = agent.responsibility;

    const dl = document.createElement("dl");
    dl.className = "agent-card-stats";
    const stats = [
      ["Last Execution", agent.lastTimestamp ? formatRelativeTime(agent.lastTimestamp) : "Not Available"],
      ["Executions", String(agent.executionCount)],
      ["Success / Fail", `${agent.successCount} / ${agent.failedCount}`],
      ["Avg Duration", formatDurationMs(agent.avgDurationMs)],
    ];
    for (const [label, value] of stats) {
      const box = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      box.append(dt, dd);
      dl.appendChild(box);
    }

    const errP = document.createElement("p");
    errP.className = `agent-card-error mono-meta${agent.latestError ? "" : " is-clean"}`;
    errP.textContent = agent.latestError ? `Error: ${agent.latestError}` : "Latest error: None recorded";

    card.append(top, roleP, dl, errP);
    fragment.appendChild(card);
  }

  dom.agentsCardsGrid.appendChild(fragment);
}

function renderAgentDetailPanel(telemetry) {
  if (!dom.agentDetailName) return;
  const agent = telemetry.byAgent.get(state.selectedAgentKey) || telemetry.agents[0];
  if (!agent) return;

  const badgeInfo = executionStatusBadgeInfo(agent.status);
  dom.agentDetailStep.textContent = `STAGE ${String(agent.order).padStart(2, "0")}`;
  dom.agentDetailName.textContent = agent.key;
  dom.agentDetailRole.textContent = agent.responsibility;
  dom.agentDetailStatus.className = `status-pill ${badgeInfo.cls}`;
  dom.agentDetailStatus.textContent = badgeInfo.label;

  dom.agentDetailExecs.textContent = String(agent.executionCount);
  dom.agentDetailSuccess.textContent = String(agent.successCount);
  dom.agentDetailFailed.textContent = String(agent.failedCount);
  dom.agentDetailDuration.textContent = formatDurationMs(agent.avgDurationMs);

  dom.agentDetailLast.textContent = agent.lastTimestamp
    ? `${formatRelativeTime(agent.lastTimestamp)} (${formatAbsoluteTime(agent.lastTimestamp)})`
    : "Not Available";

  if (agent.latestError) {
    dom.agentDetailError.textContent = agent.latestError;
    dom.agentDetailError.classList.add("has-error");
  } else {
    dom.agentDetailError.textContent = "No error recorded in available telemetry.";
    dom.agentDetailError.classList.remove("has-error");
  }

  dom.agentDetailIncidents.replaceChildren();
  const associated = [...agent.incidentsMap.values()].slice(0, 8);
  if (associated.length === 0) {
    const emptyChip = document.createElement("span");
    emptyChip.className = "mono-meta panel-subtitle";
    emptyChip.textContent = "No associated incident records yet.";
    dom.agentDetailIncidents.appendChild(emptyChip);
  } else {
    for (const issue of associated) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-secondary btn-row-action mono-meta";
      btn.textContent = issue.ticket_id || issue.id.slice(0, 8);
      btn.title = `Open investigation drawer for ${issue.ticket_id || issue.id}`;
      btn.addEventListener("click", () => handleIssueSelect(issue, btn));
      dom.agentDetailIncidents.appendChild(btn);
    }
  }

  dom.agentDetailEvents.replaceChildren();
  if (agent.events.length === 0) {
    const li = document.createElement("li");
    li.className = "agent-detail-event-item";
    const msg = document.createElement("p");
    msg.className = "agent-detail-event-text panel-subtitle";
    msg.textContent = "Unavailable — no workflow_log events recorded for this agent.";
    li.appendChild(msg);
    dom.agentDetailEvents.appendChild(li);
  } else {
    for (const ev of agent.events.slice(0, 12)) {
      const evBadge = executionStatusBadgeInfo(ev.status);
      const li = document.createElement("li");
      li.className = "agent-detail-event-item";

      const head = document.createElement("div");
      head.className = "agent-detail-event-head mono-meta";
      const refSpan = document.createElement("span");
      refSpan.textContent = `${ev.issue.ticket_id || ev.issue.id.slice(0, 8)} · ${evBadge.label}`;
      const timeSpan = document.createElement("span");
      timeSpan.textContent = ev.timestamp ? formatRelativeTime(ev.timestamp) : "No timestamp";
      head.append(refSpan, timeSpan);

      const textP = document.createElement("p");
      textP.className = "agent-detail-event-text";
      textP.textContent = ev.errorText ? `${ev.detail} — Error: ${ev.errorText}` : ev.detail;

      li.append(head, textP);
      dom.agentDetailEvents.appendChild(li);
    }
  }
}

function countActiveAgentExecFilters() {
  let count = 0;
  if (state.agentsFilter.search.trim()) count += 1;
  if (state.agentsFilter.status !== "all") count += 1;
  if (state.agentsFilter.agent !== "all") count += 1;
  if (state.agentsFilter.dateRange !== "all") count += 1;
  return count;
}

function getFilteredAgentEvents(allEvents) {
  const search = state.agentsFilter.search.trim().toLowerCase();
  const now = Date.now();
  const rangeMsMap = { "1h": 3600000, "24h": 86400000, "7d": 7 * 86400000 };
  const maxAgeMs = rangeMsMap[state.agentsFilter.dateRange] || null;

  return allEvents.filter((ev) => {
    if (state.agentsFilter.status !== "all" && ev.status !== state.agentsFilter.status) {
      return false;
    }
    if (state.agentsFilter.agent !== "all" && ev.agentKey !== state.agentsFilter.agent) {
      return false;
    }
    if (maxAgeMs !== null) {
      if (!ev.timestamp || !Number.isFinite(ev.timeMs) || ev.timeMs <= 0) return false;
      if (now - ev.timeMs > maxAgeMs) return false;
    }
    if (search) {
      const hay = [
        ev.execId,
        ev.workflowName,
        ev.agentLabel,
        ev.detail,
        ev.errorText,
        ev.issue.id,
        ev.issue.ticket_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

function clearAgentExecFilters() {
  state.agentsFilter = {
    search: "",
    status: "all",
    agent: "all",
    dateRange: "all",
  };
  if (dom.agentsExecSearch) dom.agentsExecSearch.value = "";
  if (dom.agentsExecStatus) dom.agentsExecStatus.value = "all";
  if (dom.agentsExecAgent) dom.agentsExecAgent.value = "all";
  if (dom.agentsExecDate) dom.agentsExecDate.value = "all";
  renderAgentMonitoringView();
}

function renderAgentExecutionMonitor(telemetry) {
  if (!dom.agentsExecTbody) return;

  const filtered = getFilteredAgentEvents(telemetry.allEvents);
  const activeCount = countActiveAgentExecFilters();

  dom.agentsExecCount.textContent = `${filtered.length} / ${telemetry.allEvents.length} execution & workflow log record${telemetry.allEvents.length === 1 ? "" : "s"}`;
  dom.agentsExecActive.textContent = `${activeCount} active`;
  dom.agentsExecClearBtn.disabled = activeCount === 0;

  dom.agentsExecTbody.replaceChildren();
  if (filtered.length === 0) {
    dom.agentsExecTableWrapper.hidden = true;
    dom.agentsExecEmpty.hidden = false;
    dom.agentsExecEmptyCopy.textContent =
      telemetry.allEvents.length === 0
        ? "No live n8n execution endpoint or incident workflow_log events are available right now."
        : "No execution or workflow_log events match the active filters.";
    return;
  }

  dom.agentsExecEmpty.hidden = true;
  dom.agentsExecTableWrapper.hidden = false;

  const fragment = document.createDocumentFragment();
  for (const ev of filtered.slice(0, 60)) {
    const evBadge = executionStatusBadgeInfo(ev.status);
    const tr = document.createElement("tr");

    const idTh = document.createElement("th");
    idTh.scope = "row";
    idTh.textContent = ev.execId;

    const wfTd = document.createElement("td");
    wfTd.textContent = ev.workflowName;

    const agentTd = document.createElement("td");
    agentTd.className = "mono-meta";
    agentTd.textContent = ev.agentLabel;

    const statusTd = document.createElement("td");
    const statusPill = document.createElement("span");
    statusPill.className = `status-pill ${evBadge.cls}`;
    statusPill.textContent = evBadge.label;
    statusTd.appendChild(statusPill);

    const timeTd = document.createElement("td");
    timeTd.className = "time-cell";
    timeTd.textContent = ev.timestamp ? formatRelativeTime(ev.timestamp) : "Not Available";
    if (ev.timestamp) timeTd.title = formatAbsoluteTime(ev.timestamp);

    const durTd = document.createElement("td");
    durTd.className = "mono-meta";
    durTd.textContent = formatDurationMs(ev.durationMs);

    const detailTd = document.createElement("td");
    detailTd.className = "intel-desc-cell";
    const summaryText = ev.errorText ? `Error: ${ev.errorText}` : ev.detail;
    detailTd.textContent = summaryText;
    detailTd.title = summaryText;

    const actionTd = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary btn-row-action";
    btn.textContent = "Inspect";
    btn.setAttribute("aria-label", `Inspect incident for ${ev.execId}`);
    btn.addEventListener("click", () => handleIssueSelect(ev.issue, btn));
    actionTd.appendChild(btn);

    tr.append(idTh, wfTd, agentTd, statusTd, timeTd, durTd, detailTd, actionTd);
    fragment.appendChild(tr);
  }

  dom.agentsExecTbody.appendChild(fragment);
}

function renderAgentMonitoringView() {
  if (!dom.viewAgents) return;

  const isDemo = state.isMockMode;
  dom.agentsModeBadge.className = "intel-mode-pill mono-meta";
  dom.agentsScopePill.className = "intel-mode-pill mono-meta";
  if (isDemo) {
    dom.agentsModeBadge.textContent = "DEMO / SIMULATED";
    dom.agentsModeBadge.classList.add("is-demo");
    dom.agentsScopePill.textContent = "DEMO TELEMETRY ONLY";
    dom.agentsScopePill.classList.add("is-demo");
    dom.agentsDataSource.textContent = "Simulated mock workflow_log";
    dom.agentsKpiScopeNote.textContent = "DEMO / SIMULATED logs (not production stats)";
  } else if (state.apiReachable) {
    dom.agentsModeBadge.textContent = "LIVE";
    dom.agentsModeBadge.classList.add("is-live");
    dom.agentsScopePill.textContent = "LIVE TELEMETRY";
    dom.agentsScopePill.classList.add("is-live");
    dom.agentsDataSource.textContent = "Live incident workflow_log";
    dom.agentsKpiScopeNote.textContent = "Computed strictly from live incident records";
  } else {
    dom.agentsModeBadge.textContent = "LIVE · UNREACHABLE";
    dom.agentsModeBadge.classList.add("is-error");
    dom.agentsScopePill.textContent = "API DISCONNECTED";
    dom.agentsScopePill.classList.add("is-error");
    dom.agentsDataSource.textContent = "No live execution telemetry";
    dom.agentsKpiScopeNote.textContent = "Live backend disconnected";
  }

  dom.agentsSync.textContent = state.lastSyncText;
  dom.agentsN8nApiState.textContent = "Unverified (No Public Execution API)";

  const telemetry = buildAgentTelemetry(state.issues);
  dom.agentsKpiTotal.textContent = String(telemetry.totals.totalExecutions);
  dom.agentsKpiSuccess.textContent = String(telemetry.totals.totalSuccess);
  dom.agentsKpiFailed.textContent = String(telemetry.totals.totalFailed);
  dom.agentsKpiRate.textContent = telemetry.totals.successRate;
  dom.agentsKpiDuration.textContent = formatDurationMs(telemetry.totals.avgDurationMs);
  dom.agentsKpiDurationNote.textContent = telemetry.totals.hasTiming
    ? "Measured from execution duration fields"
    : "No duration_ms data in available payload";

  renderAgentPipelineFlow(telemetry);
  renderAgentCards(telemetry);
  renderAgentDetailPanel(telemetry);
  renderAgentExecutionMonitor(telemetry);
}

function parseIssueTimestampMs(issue) {
  if (!issue || issue.has_source_timestamp === false || !issue.created_at) return null;
  const ms = new Date(issue.created_at).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function getAnalyticsPeriodWindows(range, customStart, customEnd, nowMs = Date.now()) {
  const dayMs = 86400000;
  const spans = {
    "24h": { ms: dayMs, label: "Last 24 hours" },
    "7d": { ms: 7 * dayMs, label: "Last 7 days" },
    "30d": { ms: 30 * dayMs, label: "Last 30 days" },
    "90d": { ms: 90 * dayMs, label: "Last 90 days" },
  };

  if (spans[range]) {
    const { ms, label } = spans[range];
    return {
      range,
      label,
      startMs: nowMs - ms,
      endMs: nowMs,
      prevStartMs: nowMs - 2 * ms,
      prevEndMs: nowMs - ms - 1,
      validCustom: true,
    };
  }

  if (range === "custom") {
    if (!customStart || !customEnd) {
      return {
        range: "custom",
        label: "Custom range (select start & end dates)",
        startMs: null,
        endMs: null,
        prevStartMs: null,
        prevEndMs: null,
        validCustom: false,
      };
    }
    const startMs = new Date(`${customStart}T00:00:00`).getTime();
    const endDayStart = new Date(`${customEnd}T00:00:00`).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endDayStart) || endDayStart < startMs) {
      return {
        range: "custom",
        label: "Invalid custom date order",
        startMs: null,
        endMs: null,
        prevStartMs: null,
        prevEndMs: null,
        validCustom: false,
      };
    }
    const endMs = endDayStart + dayMs - 1;
    const spanMs = endMs - startMs + 1;
    return {
      range: "custom",
      label: `${customStart} to ${customEnd}`,
      startMs,
      endMs,
      prevStartMs: startMs - spanMs,
      prevEndMs: startMs - 1,
      validCustom: true,
    };
  }

  return {
    range: "all",
    label: "All available timestamps",
    startMs: null,
    endMs: null,
    prevStartMs: null,
    prevEndMs: null,
    validCustom: true,
  };
}

function partitionIssuesForPeriod(rawIssues, windowInfo) {
  const deduped = DATA && DATA.deduplicateIssues ? DATA.deduplicateIssues(rawIssues) : rawIssues;
  const validTimed = [];
  let missingTimestampCount = 0;

  for (const issue of deduped) {
    const tsMs = parseIssueTimestampMs(issue);
    if (tsMs === null) {
      missingTimestampCount += 1;
      continue;
    }
    validTimed.push({ issue, tsMs });
  }

  if (!windowInfo.validCustom) {
    return {
      dedupedTotal: deduped.length,
      validTimedCount: validTimed.length,
      missingTimestampCount,
      currentIssues: [],
      previousIssues: [],
    };
  }

  if (windowInfo.startMs === null || windowInfo.endMs === null) {
    return {
      dedupedTotal: deduped.length,
      validTimedCount: validTimed.length,
      missingTimestampCount,
      currentIssues: deduped,
      previousIssues: [],
    };
  }

  const currentIssues = validTimed
    .filter((entry) => entry.tsMs >= windowInfo.startMs && entry.tsMs <= windowInfo.endMs)
    .map((entry) => entry.issue);

  const previousIssues =
    windowInfo.prevStartMs !== null && windowInfo.prevEndMs !== null
      ? validTimed
          .filter((entry) => entry.tsMs >= windowInfo.prevStartMs && entry.tsMs <= windowInfo.prevEndMs)
          .map((entry) => entry.issue)
      : [];

  return {
    dedupedTotal: deduped.length,
    validTimedCount: validTimed.length,
    missingTimestampCount,
    currentIssues,
    previousIssues,
  };
}

function buildTimeSeriesBuckets(currentIssues, windowInfo) {
  const timed = currentIssues
    .map((issue) => ({ issue, tsMs: parseIssueTimestampMs(issue) }))
    .filter((e) => e.tsMs !== null);

  if (timed.length === 0) return [];

  let startMs = windowInfo.startMs;
  let endMs = windowInfo.endMs;
  if (startMs === null || endMs === null) {
    startMs = Math.min(...timed.map((e) => e.tsMs));
    endMs = Math.max(...timed.map((e) => e.tsMs));
    if (endMs <= startMs) {
      startMs -= 3600000;
      endMs += 3600000;
    }
  }

  const spanMs = Math.max(3600000, endMs - startMs);
  const bucketCount = windowInfo.range === "24h" ? 8 : 7;
  const stepMs = spanMs / bucketCount;
  const buckets = [];

  for (let i = 0; i < bucketCount; i += 1) {
    const bStart = startMs + i * stepMs;
    const bEnd = i === bucketCount - 1 ? endMs + 1 : startMs + (i + 1) * stepMs;
    const d = new Date(bStart);
    const label =
      spanMs <= 2 * 86400000
        ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(d)
        : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(d);

    buckets.push({
      label,
      startMs: bStart,
      endMs: bEnd,
      s5: 0,
      s4: 0,
      s3: 0,
      s12: 0,
      unscored: 0,
      total: 0,
    });
  }

  for (const { issue, tsMs } of timed) {
    const idx = Math.min(bucketCount - 1, Math.max(0, Math.floor((tsMs - startMs) / stepMs)));
    const b = buckets[idx];
    b.total += 1;
    if (issue.severity_score === null) {
      b.unscored += 1;
    } else {
      const sev = clampSeverity(issue.severity_score);
      if (sev === 5) b.s5 += 1;
      else if (sev === 4) b.s4 += 1;
      else if (sev === 3) b.s3 += 1;
      else b.s12 += 1;
    }
  }

  return buckets;
}

function renderAnalyticsVolumeChart(currentIssues, windowInfo) {
  if (!dom.anVolumeSvg) return;
  dom.anVolumeSvg.replaceChildren();

  const buckets = buildTimeSeriesBuckets(currentIssues, windowInfo);
  if (buckets.length === 0) {
    dom.anVolumeWrap.hidden = true;
    dom.anVolumeEmpty.hidden = false;
    dom.anVolumeReadout.textContent = "No timestamped incidents in selected period";
    return;
  }

  dom.anVolumeEmpty.hidden = true;
  dom.anVolumeWrap.hidden = false;
  dom.anVolumeReadout.textContent = "Hover or focus any time bin to inspect severity breakdown";

  const svgNS = "http://www.w3.org/2000/svg";
  const W = 640;
  const H = 220;
  const pad = { top: 18, right: 16, bottom: 32, left: 34 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...buckets.map((b) => b.total));

  for (let t = 0; t <= 2; t += 1) {
    const val = Math.round((maxVal * t) / 2);
    const y = pad.top + plotH - (val / maxVal) * plotH;
    const grid = document.createElementNS(svgNS, "line");
    grid.setAttribute("x1", String(pad.left));
    grid.setAttribute("x2", String(W - pad.right));
    grid.setAttribute("y1", String(y));
    grid.setAttribute("y2", String(y));
    grid.setAttribute("class", "an-svg-grid");
    dom.anVolumeSvg.appendChild(grid);

    const lbl = document.createElementNS(svgNS, "text");
    lbl.setAttribute("x", String(pad.left - 6));
    lbl.setAttribute("y", String(y + 3));
    lbl.setAttribute("text-anchor", "end");
    lbl.setAttribute("class", "an-svg-axis-label");
    lbl.textContent = String(val);
    dom.anVolumeSvg.appendChild(lbl);
  }

  const slotW = plotW / buckets.length;
  const barW = Math.max(18, Math.min(46, slotW * 0.56));
  const stackSpecs = [
    ["s12", "#38BDF8", "Low (1–2)"],
    ["s3", "#EAB308", "Medium (3)"],
    ["s4", "#F97316", "High (4)"],
    ["s5", "#EF4444", "Critical (5)"],
    ["unscored", "#64748B", "Unscored"],
  ];

  buckets.forEach((b, idx) => {
    const x = pad.left + idx * slotW + (slotW - barW) / 2;
    const group = document.createElementNS(svgNS, "g");
    group.setAttribute("class", "an-bar-hover");
    group.setAttribute("tabindex", "0");
    const descText = `${b.label}: ${b.total} total (C5:${b.s5}, H4:${b.s4}, M3:${b.s3}, L1–2:${b.s12})`;
    group.setAttribute("aria-label", descText);

    const titleEl = document.createElementNS(svgNS, "title");
    titleEl.textContent = descText;
    group.appendChild(titleEl);

    let yCursor = pad.top + plotH;
    for (const [key, color] of stackSpecs) {
      const count = b[key];
      if (!count) continue;
      const segH = Math.max(2, (count / maxVal) * plotH);
      yCursor -= segH;
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(yCursor));
      rect.setAttribute("width", String(barW));
      rect.setAttribute("height", String(segH));
      rect.setAttribute("fill", color);
      rect.setAttribute("rx", "2");
      group.appendChild(rect);
    }

    if (b.total === 0) {
      const zeroRect = document.createElementNS(svgNS, "rect");
      zeroRect.setAttribute("x", String(x));
      zeroRect.setAttribute("y", String(pad.top + plotH - 2));
      zeroRect.setAttribute("width", String(barW));
      zeroRect.setAttribute("height", "2");
      zeroRect.setAttribute("fill", "var(--border-default)");
      group.appendChild(zeroRect);
    }

    const updateReadout = () => {
      dom.anVolumeReadout.textContent = descText;
    };
    group.addEventListener("mouseenter", updateReadout);
    group.addEventListener("focus", updateReadout);

    dom.anVolumeSvg.appendChild(group);

    const xLbl = document.createElementNS(svgNS, "text");
    xLbl.setAttribute("x", String(x + barW / 2));
    xLbl.setAttribute("y", String(H - 10));
    xLbl.setAttribute("text-anchor", "middle");
    xLbl.setAttribute("class", "an-svg-axis-label");
    xLbl.textContent = b.label;
    dom.anVolumeSvg.appendChild(xLbl);
  });
}

function renderAnalyticsHourlyChart(currentIssues) {
  if (!dom.anHourlySvg) return;
  dom.anHourlySvg.replaceChildren();

  const hours = new Array(24).fill(0);
  let validCount = 0;
  for (const issue of currentIssues) {
    const tsMs = parseIssueTimestampMs(issue);
    if (tsMs === null) continue;
    const hr = new Date(tsMs).getHours();
    hours[hr] += 1;
    validCount += 1;
  }

  if (validCount === 0) {
    dom.anHourlyWrap.hidden = true;
    dom.anHourlyEmpty.hidden = false;
    dom.anHourlyReadout.textContent = "Hour pattern unavailable (no valid timestamps)";
    return;
  }

  dom.anHourlyEmpty.hidden = true;
  dom.anHourlyWrap.hidden = false;

  const maxHrCount = Math.max(1, ...hours);
  const peakHour = hours.indexOf(maxHrCount);
  dom.anHourlyReadout.textContent = `Peak local hour: ${String(peakHour).padStart(2, "0")}:00 (${maxHrCount} report${maxHrCount === 1 ? "" : "s"})`;

  const svgNS = "http://www.w3.org/2000/svg";
  const W = 640;
  const H = 220;
  const pad = { top: 18, right: 12, bottom: 32, left: 32 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  for (let t = 0; t <= 2; t += 1) {
    const val = Math.round((maxHrCount * t) / 2);
    const y = pad.top + plotH - (val / maxHrCount) * plotH;
    const grid = document.createElementNS(svgNS, "line");
    grid.setAttribute("x1", String(pad.left));
    grid.setAttribute("x2", String(W - pad.right));
    grid.setAttribute("y1", String(y));
    grid.setAttribute("y2", String(y));
    grid.setAttribute("class", "an-svg-grid");
    dom.anHourlySvg.appendChild(grid);

    const lbl = document.createElementNS(svgNS, "text");
    lbl.setAttribute("x", String(pad.left - 6));
    lbl.setAttribute("y", String(y + 3));
    lbl.setAttribute("text-anchor", "end");
    lbl.setAttribute("class", "an-svg-axis-label");
    lbl.textContent = String(val);
    dom.anHourlySvg.appendChild(lbl);
  }

  const slotW = plotW / 24;
  const barW = Math.max(8, slotW * 0.65);

  hours.forEach((cnt, hr) => {
    const x = pad.left + hr * slotW + (slotW - barW) / 2;
    const h = cnt > 0 ? Math.max(4, (cnt / maxHrCount) * plotH) : 2;
    const y = pad.top + plotH - h;
    const hourStr = `${String(hr).padStart(2, "0")}:00`;
    const readoutStr = `Hour ${hourStr}: ${cnt} incident${cnt === 1 ? "" : "s"}`;

    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", String(barW));
    rect.setAttribute("height", String(h));
    rect.setAttribute("rx", "2");
    rect.setAttribute("class", "an-bar-hover");
    rect.setAttribute("tabindex", "0");
    rect.setAttribute("aria-label", readoutStr);
    rect.setAttribute("fill", cnt === 0 ? "var(--border-default)" : hr === peakHour ? "var(--brand-accent)" : "var(--brand-primary)");

    const tEl = document.createElementNS(svgNS, "title");
    tEl.textContent = readoutStr;
    rect.appendChild(tEl);

    const onFocus = () => {
      dom.anHourlyReadout.textContent = readoutStr;
    };
    rect.addEventListener("mouseenter", onFocus);
    rect.addEventListener("focus", onFocus);
    dom.anHourlySvg.appendChild(rect);

    if (hr % 4 === 0) {
      const lbl = document.createElementNS(svgNS, "text");
      lbl.setAttribute("x", String(x + barW / 2));
      lbl.setAttribute("y", String(H - 10));
      lbl.setAttribute("text-anchor", "middle");
      lbl.setAttribute("class", "an-svg-axis-label");
      lbl.textContent = String(hr).padStart(2, "0");
      dom.anHourlySvg.appendChild(lbl);
    }
  });
}

function renderAnalyticsCategories(currentIssues) {
  if (!dom.anCatList) return;
  dom.anCatList.replaceChildren();

  if (currentIssues.length === 0) {
    dom.anCatList.hidden = true;
    dom.anCatEmpty.hidden = false;
    return;
  }

  dom.anCatEmpty.hidden = true;
  dom.anCatList.hidden = false;

  const map = new Map();
  for (const issue of currentIssues) {
    const key = String(issue.category || "other").toLowerCase();
    if (!map.has(key)) map.set(key, { total: 0, high: 0 });
    const bucket = map.get(key);
    bucket.total += 1;
    if (issue.severity_score !== null && clampSeverity(issue.severity_score) >= 4) {
      bucket.high += 1;
    }
  }

  const sorted = [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  const total = currentIssues.length;

  for (const [catKey, stats] of sorted) {
    const meta = getCategoryMeta(catKey);
    const pct = Math.round((stats.total / total) * 100);
    const highPct = Math.round((stats.high / stats.total) * 100);

    const row = document.createElement("div");
    row.className = "an-cat-row";

    const head = document.createElement("div");
    head.className = "an-cat-head";
    const left = createCategoryBadgeContent(catKey);
    const right = document.createElement("span");
    right.className = "mono-meta";
    right.textContent = `${stats.total} (${pct}%) · S4–5: ${stats.high} (${highPct}%)`;
    head.append(left, right);

    const track = document.createElement("div");
    track.className = "dept-bar-track";
    const fill = document.createElement("div");
    fill.className = "dept-bar-fill";
    fill.style.width = `${Math.max(6, pct)}%`;
    fill.style.background = meta.color;
    track.appendChild(fill);

    row.append(head, track);
    dom.anCatList.appendChild(row);
  }
}

function renderAnalyticsGeo(currentIssues) {
  if (!dom.anGeoClusters) return;
  dom.anGeoClusters.replaceChildren();

  const validGeo = currentIssues.filter((i) => Boolean(isValidIssueCoords(i)));
  dom.anGeoSubtitle.textContent = `${validGeo.length} / ${currentIssues.length} geolocated`;

  if (validGeo.length === 0) {
    const li = document.createElement("li");
    li.className = "geo-cluster-item";
    li.textContent = "No valid geographic coordinates in selected range.";
    dom.anGeoClusters.appendChild(li);
    return;
  }

  const buckets = computeSpatialBuckets(validGeo).filter((b) => b.items.length >= 2);
  if (buckets.length === 0) {
    const li = document.createElement("li");
    li.className = "geo-cluster-item";
    li.textContent = "No multi-incident coordinate proximity groups in selected period.";
    dom.anGeoClusters.appendChild(li);
    return;
  }

  for (const b of buckets.slice(0, 4)) {
    const li = document.createElement("li");
    li.className = "geo-cluster-item";
    const addr = b.items.find((i) => i.address)?.address || `${b.lat.toFixed(3)}, ${b.lng.toFixed(3)}`;
    li.append(
      Object.assign(document.createElement("span"), { textContent: addr.split(",")[0].slice(0, 34), title: addr }),
      Object.assign(document.createElement("strong"), {
        className: "mono-meta",
        textContent: `${b.items.length} reports · Max S${b.maxSeverity}`,
      })
    );
    dom.anGeoClusters.appendChild(li);
  }
}

function renderAnalyticsDepartments(currentIssues) {
  if (!dom.anDeptTbody) return;
  dom.anDeptTbody.replaceChildren();

  if (currentIssues.length === 0) {
    dom.anDeptTableWrapper.hidden = true;
    dom.anDeptEmpty.hidden = false;
    return;
  }

  dom.anDeptEmpty.hidden = true;
  dom.anDeptTableWrapper.hidden = false;

  const map = new Map();
  for (const issue of currentIssues) {
    const dept = issue.department || "Unassigned";
    if (!map.has(dept)) {
      map.set(dept, {
        dept,
        volume: 0,
        highSev: 0,
        openOrProcessing: 0,
        needsReview: 0,
        duplicates: 0,
        reviewed: 0,
        resolutionSumMs: 0,
        resolutionCount: 0,
      });
    }
    const d = map.get(dept);
    d.volume += 1;
    if (issue.severity_score !== null && clampSeverity(issue.severity_score) >= 4) d.highSev += 1;
    if (issue.status === "received" || issue.status === "ticketed") d.openOrProcessing += 1;
    if (issue.needs_review) d.needsReview += 1;
    if (issue.is_duplicate) d.duplicates += 1;
    if (hasActualReviewHistory(issue)) d.reviewed += 1;

    if (issue.resolved_at) {
      const cMs = parseIssueTimestampMs(issue);
      const rMs = new Date(issue.resolved_at).getTime();
      if (cMs !== null && Number.isFinite(rMs) && rMs >= cMs) {
        d.resolutionSumMs += rMs - cMs;
        d.resolutionCount += 1;
      }
    }
  }

  const rows = [...map.values()].sort((a, b) => b.volume - a.volume || b.highSev - a.highSev);
  const fragment = document.createDocumentFragment();
  for (const r of rows) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = r.dept;

    const avgRes =
      r.resolutionCount > 0
        ? `${Math.round(r.resolutionSumMs / r.resolutionCount / 60000)}m (${r.resolutionCount})`
        : "N/A (no resolved_at)";

    const cells = [
      String(r.volume),
      String(r.highSev),
      String(r.openOrProcessing),
      String(r.needsReview),
      String(r.duplicates),
      String(r.reviewed),
      avgRes,
    ];
    tr.appendChild(th);
    for (const val of cells) {
      const td = document.createElement("td");
      td.className = "mono-meta";
      td.textContent = val;
      tr.appendChild(td);
    }
    fragment.appendChild(tr);
  }
  dom.anDeptTbody.appendChild(fragment);
}

function renderAnalyticsInsights(currentIssues, previousIssues, windowInfo) {
  if (!dom.anInsightsList) return;
  dom.anInsightsList.replaceChildren();

  const insights = [];
  if (!windowInfo.validCustom) {
    insights.push({
      label: "Range Configuration",
      text: "Select valid start and end dates to calculate filtered insights.",
    });
  } else if (currentIssues.length === 0) {
    insights.push({
      label: "Empty Dataset",
      text: `No incident records fall inside "${windowInfo.label}". Insufficient data to generate trend insights.`,
    });
  } else {
    const total = currentIssues.length;

    // 1. Most reported category
    const catCounts = new Map();
    for (const i of currentIssues) {
      const k = String(i.category || "other").toLowerCase();
      catCounts.set(k, (catCounts.get(k) || 0) + 1);
    }
    const [topCat, topCatCnt] = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    insights.push({
      label: "Top Category",
      text: `${getCategoryMeta(topCat).label} accounts for ${topCatCnt} of ${total} incidents (${Math.round((topCatCnt / total) * 100)}%).`,
    });

    // 2. Highest workload department
    const deptCounts = new Map();
    for (const i of currentIssues) {
      const d = i.department || "Unassigned";
      deptCounts.set(d, (deptCounts.get(d) || 0) + 1);
    }
    const [topDept, topDeptCnt] = [...deptCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    insights.push({
      label: "Highest Workload",
      text: `${topDept} carries the largest share with ${topDeptCnt} incident${topDeptCnt === 1 ? "" : "s"} (${Math.round((topDeptCnt / total) * 100)}%).`,
    });

    // 3. Prior equivalent period volume comparison
    if (windowInfo.prevStartMs !== null) {
      const prevCount = previousIssues.length;
      if (prevCount === 0) {
        insights.push({
          label: "Period Volume Delta",
          text: `${total} incident${total === 1 ? "" : "s"} recorded in ${windowInfo.label} vs 0 in the prior equivalent window.`,
        });
      } else {
        const pctDiff = Math.round(((total - prevCount) / prevCount) * 100);
        const sign = pctDiff > 0 ? "+" : "";
        insights.push({
          label: "Period Volume Delta",
          text: `Volume changed by ${sign}${pctDiff}% (${total} current vs ${prevCount} in the preceding ${windowInfo.label.toLowerCase()}).`,
        });
      }
    } else {
      insights.push({
        label: "Period Comparison",
        text: "Unbounded range selected — choose 24h, 7d, 30d, 90d, or Custom to compare against a prior period.",
      });
    }

    // 4. High-severity concentration
    const highList = currentIssues.filter(
      (i) => i.severity_score !== null && clampSeverity(i.severity_score) >= 4
    );
    insights.push({
      label: "High-Severity Share",
      text: `${highList.length} of ${total} incidents (${Math.round((highList.length / total) * 100)}%) are rated High or Critical (Severity 4–5).`,
    });

    // 5. Reporting-time pattern
    const hrs = new Array(24).fill(0);
    let timedTotal = 0;
    for (const i of currentIssues) {
      const ms = parseIssueTimestampMs(i);
      if (ms === null) continue;
      hrs[new Date(ms).getHours()] += 1;
      timedTotal += 1;
    }
    if (timedTotal < 3) {
      insights.push({
        label: "Time Pattern",
        text: `Insufficient timestamped sample (${timedTotal} records) to identify an hourly peak.`,
      });
    } else {
      const maxH = Math.max(...hrs);
      const peakH = hrs.indexOf(maxH);
      insights.push({
        label: "Peak Reporting Hour",
        text: `${String(peakH).padStart(2, "0")}:00 local time saw the highest reporting frequency (${maxH} of ${timedTotal} timestamped reports).`,
      });
    }
  }

  for (const item of insights) {
    const li = document.createElement("li");
    li.className = "an-insight-item";
    const lbl = document.createElement("span");
    lbl.className = "an-insight-label";
    lbl.textContent = item.label;
    li.append(lbl, document.createTextNode(item.text));
    dom.anInsightsList.appendChild(li);
  }
}

function renderAnalyticsView() {
  if (!dom.viewAnalytics) return;

  dom.anModeBadge.className = "intel-mode-pill mono-meta";
  if (state.isMockMode) {
    dom.anModeBadge.textContent = "DEMO / SIMULATED";
    dom.anModeBadge.classList.add("is-demo");
  } else if (state.apiReachable) {
    dom.anModeBadge.textContent = "LIVE";
    dom.anModeBadge.classList.add("is-live");
  } else {
    dom.anModeBadge.textContent = "UNREACHABLE";
    dom.anModeBadge.classList.add("is-error");
  }

  dom.anDemoBanner.hidden = !state.isMockMode;
  dom.anErrorBanner.hidden = state.isMockMode || state.apiReachable || state.isInitialLoad;
  dom.anCustomRange.hidden = state.analytics.range !== "custom";
  dom.anSync.textContent = state.lastSyncText;

  const windowInfo = getAnalyticsPeriodWindows(
    state.analytics.range,
    state.analytics.customStart,
    state.analytics.customEnd
  );
  dom.anPeriodLabel.textContent = windowInfo.label;

  const { dedupedTotal, validTimedCount, missingTimestampCount, currentIssues, previousIssues } =
    partitionIssuesForPeriod(state.issues, windowInfo);

  dom.anTsCoverage.textContent =
    missingTimestampCount > 0
      ? `${validTimedCount} / ${dedupedTotal} valid (${missingTimestampCount} missing)`
      : `${validTimedCount} / ${dedupedTotal} valid`;

  if (!windowInfo.validCustom || windowInfo.prevStartMs === null) {
    dom.anDeltaLabel.textContent = "N/A (bounded window required)";
  } else if (previousIssues.length === 0) {
    dom.anDeltaLabel.textContent = `${currentIssues.length} vs 0 prior`;
  } else {
    const diffPct = Math.round(((currentIssues.length - previousIssues.length) / previousIssues.length) * 100);
    dom.anDeltaLabel.textContent = `${diffPct > 0 ? "+" : ""}${diffPct}% (${currentIssues.length} vs ${previousIssues.length})`;
  }

  const total = currentIssues.length;
  const highSev = currentIssues.filter((i) => i.severity_score !== null && clampSeverity(i.severity_score) >= 4).length;
  const reviewed = currentIssues.filter(hasActualReviewHistory).length;
  const duplicates = currentIssues.filter((i) => i.is_duplicate).length;
  const scored = currentIssues.filter((i) => i.severity_score !== null && Number.isFinite(i.severity_score));
  const depts = new Set(currentIssues.map((i) => i.department || "Unassigned"));

  dom.anKpiTotal.textContent = String(total);
  dom.anKpiTotalMeta.textContent = state.isMockMode ? "Mock incidents in window" : "Normalized records";

  dom.anKpiHighsev.textContent = String(highSev);
  dom.anKpiHighsevMeta.textContent = total > 0 ? `${Math.round((highSev / total) * 100)}% of period` : "N/A";

  dom.anKpiReviewed.textContent = String(reviewed);
  dom.anKpiReviewedMeta.textContent = reviewed > 0 ? "Audited records" : "Actual audit history only";

  dom.anKpiDuprate.textContent = total > 0 ? `${Math.round((duplicates / total) * 100)}%` : "N/A";
  dom.anKpiDuprateMeta.textContent = `${duplicates} flagged duplicate${duplicates === 1 ? "" : "s"}`;

  if (scored.length > 0) {
    const meanSev = scored.reduce((sum, i) => sum + clampSeverity(i.severity_score), 0) / scored.length;
    dom.anKpiAvgsev.textContent = meanSev.toFixed(1);
    dom.anKpiAvgsevMeta.textContent = `Based on ${scored.length} scored`;
  } else {
    dom.anKpiAvgsev.textContent = "N/A";
    dom.anKpiAvgsevMeta.textContent = "No numeric scores";
  }

  dom.anKpiDepts.textContent = String(depts.size);
  dom.anKpiDeptsMeta.textContent = `${depts.size} department bucket${depts.size === 1 ? "" : "s"}`;

  renderAnalyticsVolumeChart(currentIssues, windowInfo);
  renderAnalyticsHourlyChart(currentIssues);
  renderAnalyticsCategories(currentIssues);
  renderAnalyticsGeo(currentIssues);
  renderAnalyticsDepartments(currentIssues);
  renderAnalyticsInsights(currentIssues, previousIssues, windowInfo);
}

function renderAll(shouldFitBounds = false) {
  syncSkeletons();
  syncMockControls();
  renderPipeline(state.issues);
  renderKPIs(state.issues);

  if (!state.isInitialLoad) {
    renderCategoryDonut(state.issues);
    renderDepartmentBars(state.issues);
  }

  const visible = getVisibleIssues();
  renderTable(visible);
  renderActiveMapLayer(shouldFitBounds);
  renderMapView({ fitBounds: false });
  renderIncidentIntelligence();
  renderAgentMonitoringView();
  renderReviewQueue(state.issues);
  renderAnalyticsView();
  renderTrackSamples(state.issues);
  if (state.track.trackedTicketId && !dom.trackResult.hidden) {
    const updatedTracked = findIssueByStrictTicketId(state.track.trackedTicketId, state.issues);
    if (updatedTracked) {
      displayTrackedIssue(updatedTracked);
    }
  }
  renderSettingsView();
  if (state.activeNav === "aiIntel") {
    loadAiIntelligenceView({ includeInsights: false });
  }
}

function setConnectionStatus(mode, message) {
  dom.statusDot.classList.remove("is-live", "is-demo", "is-error");
  if (mode === "live") dom.statusDot.classList.add("is-live");
  else if (mode === "demo") dom.statusDot.classList.add("is-demo");
  else if (mode === "error") dom.statusDot.classList.add("is-error");
  dom.pollLabel.textContent = message;
}

function processIncomingIssues(nextIssues, { fitMap = false, suppressToast = false } = {}) {
  const deduped = DATA.deduplicateIssues ? DATA.deduplicateIssues(nextIssues) : nextIssues;
  const incomingIds = new Set(deduped.map((i) => i.id).filter(Boolean));
  const newlyArrived = [];

  if (state.knownIssueIds !== null) {
    for (const issue of deduped) {
      if (issue.id && !state.knownIssueIds.has(issue.id)) {
        newlyArrived.push(issue);
        state.newArrivalIds.add(issue.id);
        setTimeout(() => state.newArrivalIds.delete(issue.id), 4500);
      }
    }
  }

  state.knownIssueIds = incomingIds;
  state.issues = deduped;
  renderCategoryOptions(state.issues);
  renderAll(fitMap);

  if (!suppressToast && newlyArrived.length > 0) {
    for (const arrived of newlyArrived.slice(0, 2)) {
      const cat = getCategoryMeta(arrived.category).label;
      const addr = arrived.address || state.selectedCity;
      const msg = `New report: ${cat}, ${addr}`;
      showToast(msg);
      pushNotification(msg);
    }
    if (newlyArrived.length > 2) {
      const msg = `+${newlyArrived.length - 2} more reports arrived`;
      showToast(msg);
      pushNotification(msg);
    }
  }

  if (state.selectedIssueId) {
    const updatedSelected = state.issues.find((i) => i.id === state.selectedIssueId);
    if (updatedSelected && dom.drawer.classList.contains("is-open")) {
      openIssueDrawer(updatedSelected);
    }
  }
}

function triggerMockArrival() {
  if (!state.isMockMode) return;
  const incoming = DATA.createSimulatedIncomingReport(state.mockSeq++);
  const updated = [incoming, ...state.issues];
  processIncomingIssues(updated, { fitMap: false, suppressToast: false });

  if (incoming.status === "received") {
    clearTimeout(state.mockAdvanceTimerId);
    state.mockAdvanceTimerId = setTimeout(() => {
      if (!state.isMockMode) return;
      state.issues = state.issues.map((item) =>
        item.id === incoming.id ? DATA.advanceProcessingIssue(item, state.mockSeq) : item
      );
      renderAll(false);
      if (state.selectedIssueId === incoming.id && dom.drawer.classList.contains("is-open")) {
        const refreshed = state.issues.find((i) => i.id === incoming.id);
        if (refreshed) openIssueDrawer(refreshed);
      }
    }, 6000);
  }
}

function enableMockMode() {
  if (state.isMockMode) {
    triggerMockArrival();
    return;
  }

  state.isMockMode = true;
  state.isInitialLoad = false;
  dom.errorBanner.hidden = true;

  const initial = DATA.getInitialMockIssues();
  state.knownIssueIds = new Set(initial.map((i) => i.id));
  state.issues = initial;

  setConnectionStatus("demo", "DEMO / SIMULATED");
  updateOverviewMetadata({ syncText: "Simulated stream" });
  renderCategoryOptions(state.issues);
  renderAll(true);
  refreshSystemHealth();
  const msg = "Mock mode active: simulating a new Telegram report every 20 seconds.";
  showToast(msg);
  pushNotification(msg);

  clearInterval(state.mockTimerId);
  state.mockTimerId = setInterval(triggerMockArrival, MOCK_ARRIVAL_INTERVAL_MS);
}

function exitMockMode() {
  state.isMockMode = false;
  clearInterval(state.mockTimerId);
  clearTimeout(state.mockAdvanceTimerId);
  state.mockTimerId = null;
  state.mockAdvanceTimerId = null;
  state.issues = [];
  state.knownIssueIds = null;
  state.newArrivalIds.clear();
  state.hasFitInitialBounds = false;
  state.mapView.previewIssueId = null;
  state.mapView.noticeMessage = "";
  closeIssueDrawer();
  renderAll(false);
  fetchLive({ fitMap: true });
}

async function fetchLive({ fitMap = false } = {}) {
  if (state.isMockMode || state.isFetchingLive) return;
  state.isFetchingLive = true;

  try {
    const issues = await DATA.fetchLiveIssues();
    state.isInitialLoad = false;
    state.apiReachable = true;
    dom.errorBanner.hidden = true;

    const nowLabel = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());
    state.lastSuccessSyncText = nowLabel;
    setConnectionStatus("live", `Live · ${nowLabel}`);
    updateOverviewMetadata({ syncText: nowLabel });

    processIncomingIssues(issues, { fitMap, suppressToast: false });
    refreshSystemHealth();
  } catch (error) {
    state.isInitialLoad = false;
    state.apiReachable = false;
    dom.errorBanner.hidden = false;
    dom.errorMessage.textContent = `Could not fetch issues: ${error.message}`;
    setConnectionStatus("error", "API unreachable");
    updateOverviewMetadata({ syncText: "Sync failed" });
    renderAll(false);
    refreshSystemHealth();
  } finally {
    state.isFetchingLive = false;
  }
}

for (const link of dom.sidebarLinks) {
  link.addEventListener("click", () => navigateTo(link.dataset.nav));
}

dom.sidebarCollapseBtn.addEventListener("click", toggleSidebarCollapse);
dom.mobileMenuBtn.addEventListener("click", () => setMobileNavOpen(true));
dom.sidebarMobileClose.addEventListener("click", () => setMobileNavOpen(false));
dom.sidebarBackdrop.addEventListener("click", () => setMobileNavOpen(false));
dom.placeholderReturnBtn.addEventListener("click", () => navigateTo("live"));

dom.subtabOverview.addEventListener("click", () => switchLiveSubview("overview"));
dom.subtabIntel.addEventListener("click", () => switchLiveSubview("intelligence"));
dom.openIntelShortcut.addEventListener("click", () => switchLiveSubview("intelligence"));

dom.intelSearchInput.addEventListener("input", (event) => {
  state.intel.search = event.target.value;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelSeverityFilter.addEventListener("change", (event) => {
  state.intel.severity = event.target.value;
  if (state.intel.priorityCard === "critical" || state.intel.priorityCard === "high") {
    state.intel.priorityCard = null;
  }
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelCategoryFilter.addEventListener("change", (event) => {
  state.intel.category = event.target.value;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelStatusFilter.addEventListener("change", (event) => {
  state.intel.status = event.target.value;
  if (state.intel.priorityCard === "pending") {
    state.intel.priorityCard = null;
  }
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelDepartmentFilter.addEventListener("change", (event) => {
  state.intel.department = event.target.value;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelDateFilter.addEventListener("change", (event) => {
  state.intel.dateRange = event.target.value;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelSortSelect.addEventListener("change", (event) => {
  state.intel.sortBy = event.target.value;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelClearFiltersBtn.addEventListener("click", clearAllIntelFilters);
dom.intelEmptyClearBtn.addEventListener("click", clearAllIntelFilters);
dom.intelEmptyMockBtn.addEventListener("click", enableMockMode);
dom.intelErrorMockBtn.addEventListener("click", enableMockMode);
dom.intelErrorRetryBtn.addEventListener("click", () => fetchLive({ fitMap: true }));

for (const card of [dom.prioCritical, dom.prioHigh, dom.prioPending, dom.prioReceived]) {
  card.addEventListener("click", () => togglePriorityCard(card.dataset.priority));
}

dom.intelPageSize.addEventListener("change", (event) => {
  state.intel.pageSize = Number(event.target.value) || 10;
  state.intel.page = 1;
  renderIncidentIntelligence();
});
dom.intelPrevBtn.addEventListener("click", () => {
  if (state.intel.page > 1) {
    state.intel.page -= 1;
    renderIncidentIntelligence();
  }
});
dom.intelNextBtn.addEventListener("click", () => {
  state.intel.page += 1;
  renderIncidentIntelligence();
});

dom.mapSearchInput.addEventListener("input", (event) => {
  state.mapView.search = event.target.value;
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: false });
});
dom.mapSeverityFilter.addEventListener("change", (event) => {
  state.mapView.severity = event.target.value;
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: false });
});
dom.mapCategoryFilter.addEventListener("change", (event) => {
  state.mapView.category = event.target.value;
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: false });
});
dom.mapStatusFilter.addEventListener("change", (event) => {
  state.mapView.status = event.target.value;
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: false });
});
dom.mapDepartmentFilter.addEventListener("change", (event) => {
  state.mapView.department = event.target.value;
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: false });
});
dom.mapClearFiltersBtn.addEventListener("click", () => clearAllMapFilters({ render: true }));
dom.mapNoticeClearBtn.addEventListener("click", () => clearAllMapFilters({ render: true }));

dom.mapClusterToggle.addEventListener("click", () => {
  state.mapView.clusteringEnabled = !state.mapView.clusteringEnabled;
  renderMapView({ fitBounds: false });
});
dom.mapDensityToggle.addEventListener("click", () => {
  state.mapView.densityEnabled = !state.mapView.densityEnabled;
  renderMapView({ fitBounds: false });
});
dom.mapFitBtn.addEventListener("click", () => {
  state.mapView.noticeMessage = "";
  renderMapView({ fitBounds: true });
});

dom.previewCloseBtn.addEventListener("click", () => {
  state.mapView.previewIssueId = null;
  renderMapPreviewCard();
});
dom.previewInspectBtn.addEventListener("click", () => {
  const issue = state.issues.find((i) => i.id === state.mapView.previewIssueId);
  if (issue) openIssueDrawer(issue);
});
dom.previewZoomBtn.addEventListener("click", () => {
  const issue = state.issues.find((i) => i.id === state.mapView.previewIssueId);
  const coords = isValidIssueCoords(issue);
  if (coords && state.map) {
    state.map.flyTo([coords.lat, coords.lng], 17, { duration: 0.5 });
  }
});
dom.drawerLocateBtn.addEventListener("click", () => {
  const issue = getCurrentDrawerIssue();
  if (issue) {
    locateIssueOnMap(issue, { openDrawer: false, navigateToMap: true });
  }
});
dom.drawerGeoLocateBtn.addEventListener("click", () => {
  const issue = getCurrentDrawerIssue();
  if (issue) {
    locateIssueOnMap(issue, { openDrawer: false, navigateToMap: true });
  }
});
dom.drawerCopyIdBtn.addEventListener("click", handleCopyIncidentId);
dom.drawerTicketFetchBtn.addEventListener("click", handleFetchLiveTicket);

dom.drawerStatusApplyBtn.addEventListener("click", () => {
  const issue = getCurrentDrawerIssue();
  if (!issue) return;
  if (dom.drawerStatusApplyBtn.getAttribute("aria-disabled") === "true") {
    setDrawerActionStatus(
      dom.drawerTicketApiNote ? dom.drawerTicketApiNote.textContent : "Ticket API update unavailable.",
      "error"
    );
    return;
  }
  requestDrawerConfirmation({
    type: "status",
    issueId: issue.id,
    ticketId: issue.ticket_id,
    nextStatus: dom.drawerStatusSelect.value,
  });
});

dom.drawerReviewApproveBtn.addEventListener("click", () => {
  const issue = getCurrentDrawerIssue();
  if (!issue) return;
  if (dom.drawerReviewApproveBtn.getAttribute("aria-disabled") === "true") {
    setDrawerActionStatus(
      dom.drawerWebhookNote ? dom.drawerWebhookNote.textContent : "Review webhook unavailable.",
      "error"
    );
    return;
  }
  requestDrawerConfirmation({
    type: "review",
    issueId: issue.id,
    reviewAction: "approve",
    label: "Mark as reviewed",
    category: issue.category,
  });
});

dom.drawerReviewFlagBtn.addEventListener("click", () => {
  const issue = getCurrentDrawerIssue();
  if (!issue) return;
  if (dom.drawerReviewFlagBtn.getAttribute("aria-disabled") === "true") {
    setDrawerActionStatus(
      dom.drawerWebhookNote ? dom.drawerWebhookNote.textContent : "Review webhook unavailable.",
      "error"
    );
    return;
  }
  requestDrawerConfirmation({
    type: "review",
    issueId: issue.id,
    reviewAction: "flag_manual_verification",
    label: "Request manual verification",
    category: issue.category,
  });
});

dom.drawerConfirmCancel.addEventListener("click", () => {
  clearDrawerConfirmation();
  setDrawerActionStatus("Action cancelled.");
});
dom.drawerConfirmProceed.addEventListener("click", executeDrawerConfirmation);

dom.citySelector.addEventListener("change", (event) => {
  state.selectedCity = event.target.value;
  updateOverviewMetadata();
  renderTrackViewMeta();
  renderSettingsView();
  showToast(`Operational city display set to ${state.selectedCity}.`);
});

dom.notificationsBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const willOpen = dom.notificationsPopover.hidden;
  dom.notificationsPopover.hidden = !willOpen;
  dom.notificationsBtn.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) {
    state.unreadNotifications = 0;
    renderNotifications();
  }
});

dom.notifClearBtn.addEventListener("click", () => {
  state.notifications = [];
  state.unreadNotifications = 0;
  renderNotifications();
});

document.addEventListener("click", (event) => {
  if (
    !dom.notificationsPopover.hidden &&
    !dom.notificationsPopover.contains(event.target) &&
    !dom.notificationsBtn.contains(event.target)
  ) {
    dom.notificationsPopover.hidden = true;
    dom.notificationsBtn.setAttribute("aria-expanded", "false");
  }
});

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
  if (state.isMockMode) {
    renderAll(true);
    refreshSystemHealth();
  } else {
    fetchLive({ fitMap: true });
  }
});

dom.retryBtn.addEventListener("click", () => fetchLive({ fitMap: true }));
dom.loadDemoBtn.addEventListener("click", enableMockMode);
dom.emptyDemoBtn.addEventListener("click", enableMockMode);
dom.errorDemoBtn.addEventListener("click", enableMockMode);
dom.clearDemoBtn.addEventListener("click", exitMockMode);

dom.themeToggleBtn.addEventListener("click", () => {
  applyTheme(state.theme === "dark" ? "light" : "dark");
});

dom.drawerCloseBtn.addEventListener("click", closeIssueDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (dom.drawerConfirmBox && !dom.drawerConfirmBox.hidden) {
      clearDrawerConfirmation();
      return;
    }
    if (dom.rvConfirmBox && !dom.rvConfirmBox.hidden) {
      clearReviewConfirmation();
      return;
    }
    if (dom.trackOpConfirmBox && !dom.trackOpConfirmBox.hidden) {
      clearTrackOperatorConfirmation();
      return;
    }
    if (dom.drawer.classList.contains("is-open")) {
      closeIssueDrawer();
    } else if (dom.mapPreviewCard && !dom.mapPreviewCard.hidden) {
      state.mapView.previewIssueId = null;
      renderMapPreviewCard();
    }
    if (dom.appLayout.classList.contains("is-mobile-nav-open")) {
      setMobileNavOpen(false);
    }
    if (!dom.notificationsPopover.hidden) {
      dom.notificationsPopover.hidden = true;
      dom.notificationsBtn.setAttribute("aria-expanded", "false");
    }
  }
});

dom.trackForm.addEventListener("submit", handleTrackSubmit);
dom.trackInput.addEventListener("input", () => {
  if (dom.trackClearBtn) {
    dom.trackClearBtn.hidden = dom.trackInput.value.trim().length === 0;
  }
});
if (dom.trackClearBtn) {
  dom.trackClearBtn.addEventListener("click", () => {
    dom.trackInput.value = "";
    dom.trackClearBtn.hidden = true;
    state.track.errorMsg = "";
    state.track.trackedTicketId = "";
    state.track.trackedIssue = null;
    clearTrackOperatorConfirmation();
    setTrackOperatorStatusMsg("");
    if (dom.trackLoading) dom.trackLoading.hidden = true;
    if (dom.trackError) dom.trackError.hidden = true;
    dom.trackNotFound.hidden = true;
    dom.trackResult.hidden = true;
    dom.trackEmpty.hidden = false;
    renderTrackSamples(state.issues);
    dom.trackInput.focus();
  });
}
if (dom.trackOpRefreshBtn) {
  dom.trackOpRefreshBtn.addEventListener("click", handleTrackRefreshClick);
}
if (dom.trackOpDrawerBtn) {
  dom.trackOpDrawerBtn.addEventListener("click", () => {
    const issue = state.track.trackedIssue;
    if (issue) openIssueDrawer(issue);
  });
}
if (dom.trackOpMapBtn) {
  dom.trackOpMapBtn.addEventListener("click", () => {
    const issue = state.track.trackedIssue;
    if (issue) locateIssueOnMap(issue, { openDrawer: false, navigateToMap: true });
  });
}
if (dom.trackOpReviewBtn) {
  dom.trackOpReviewBtn.addEventListener("click", () => {
    const issue = state.track.trackedIssue;
    if (issue && getReviewEligibility(issue).eligible) {
      state.reviewView.selectedIssueId = issue.id;
    }
    navigateTo("review");
    renderReviewQueue(state.issues);
  });
}
if (dom.trackOpStatusBtn) {
  dom.trackOpStatusBtn.addEventListener("click", handleTrackStatusConfirmPrompt);
}
if (dom.trackOpConfirmCancel) {
  dom.trackOpConfirmCancel.addEventListener("click", () => {
    clearTrackOperatorConfirmation();
  });
}
if (dom.trackOpConfirmProceed) {
  dom.trackOpConfirmProceed.addEventListener("click", executeTrackStatusUpdate);
}

dom.agentsExecSearch.addEventListener("input", (event) => {
  state.agentsFilter.search = event.target.value;
  renderAgentMonitoringView();
});
dom.agentsExecStatus.addEventListener("change", (event) => {
  state.agentsFilter.status = event.target.value;
  renderAgentMonitoringView();
});
dom.agentsExecAgent.addEventListener("change", (event) => {
  state.agentsFilter.agent = event.target.value;
  renderAgentMonitoringView();
});
dom.agentsExecDate.addEventListener("change", (event) => {
  state.agentsFilter.dateRange = event.target.value;
  renderAgentMonitoringView();
});
dom.agentsExecClearBtn.addEventListener("click", clearAgentExecFilters);

dom.reviewSearch.addEventListener("input", (event) => {
  state.reviewView.search = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewSeverity.addEventListener("change", (event) => {
  state.reviewView.severity = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewCategory.addEventListener("change", (event) => {
  state.reviewView.category = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewReason.addEventListener("change", (event) => {
  state.reviewView.reason = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewDupFilter.addEventListener("change", (event) => {
  state.reviewView.dupFilter = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewDepartment.addEventListener("change", (event) => {
  state.reviewView.department = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewDate.addEventListener("change", (event) => {
  state.reviewView.dateRange = event.target.value;
  renderReviewQueue(state.issues);
});
dom.reviewClearFiltersBtn.addEventListener("click", clearReviewFilters);

dom.rvOpenDrawerBtn.addEventListener("click", () => {
  const issue = state.issues.find((i) => i.id === state.reviewView.selectedIssueId);
  if (issue) handleIssueSelect(issue, dom.rvOpenDrawerBtn);
});
dom.rvLocateBtn.addEventListener("click", () => {
  const issue = state.issues.find((i) => i.id === state.reviewView.selectedIssueId);
  if (issue) locateIssueOnMap(issue, { openDrawer: false, navigateToMap: true });
});
dom.rvDupInspectBtn.addEventListener("click", () => {
  const issue = state.issues.find((i) => i.id === state.reviewView.selectedIssueId);
  const parent = issue ? findOriginalIssue(issue) : null;
  if (parent) handleIssueSelect(parent, dom.rvDupInspectBtn);
});

dom.rvBtnApprove.addEventListener("click", () => requestReviewDecisionConfirmation("approve", "Approve / Verify"));
dom.rvBtnRequestInfo.addEventListener("click", () => requestReviewDecisionConfirmation("request_info", "Request more info"));
dom.rvBtnReject.addEventListener("click", () => requestReviewDecisionConfirmation("reject", "Reject invalid submission"));
dom.rvBtnConfirmDup.addEventListener("click", () => requestReviewDecisionConfirmation("confirm_duplicate", "Confirm duplicate"));
dom.rvBtnEscalate.addEventListener("click", () => requestReviewDecisionConfirmation("escalate", "Escalate for manual investigation"));

dom.rvConfirmCancel.addEventListener("click", () => {
  clearReviewConfirmation();
  setReviewActionStatus("Decision cancelled.");
});
dom.rvConfirmProceed.addEventListener("click", executeReviewDecisionConfirmation);

dom.anRangeSelect.addEventListener("change", (event) => {
  state.analytics.range = event.target.value;
  renderAnalyticsView();
});
dom.anApplyCustomBtn.addEventListener("click", () => {
  state.analytics.customStart = dom.anDateStart.value;
  state.analytics.customEnd = dom.anDateEnd.value;
  renderAnalyticsView();
});
dom.anOpenMapBtn.addEventListener("click", () => navigateTo("map"));

if (dom.settingsRecheckBtn) {
  dom.settingsRecheckBtn.addEventListener("click", async () => {
    await refreshSystemHealth();
    showToast("Service health status updated.");
  });
}
if (dom.settingsThemeDark) {
  dom.settingsThemeDark.addEventListener("click", () => applyTheme("dark"));
}
if (dom.settingsThemeLight) {
  dom.settingsThemeLight.addEventListener("click", () => applyTheme("light"));
}
if (dom.settingsDemoToggleBtn) {
  dom.settingsDemoToggleBtn.addEventListener("click", () => {
    if (state.isMockMode) exitMockMode();
    else enableMockMode();
    renderSettingsView();
  });
}
if (dom.settingsCitySelect) {
  dom.settingsCitySelect.addEventListener("change", (event) => {
    state.selectedCity = event.target.value;
    if (dom.citySelector) dom.citySelector.value = state.selectedCity;
    updateOverviewMetadata();
    renderTrackViewMeta();
    renderSettingsView();
    showToast(`Operational city display set to ${state.selectedCity}.`);
  });
}

// ── Gemini AI Intelligence Engine Integration ──────────────────────────────────

function setDrawerAiStatusMsg(msg, tone = "info") {
  if (!dom.drawerAiStatusMsg) return;
  if (!msg) {
    dom.drawerAiStatusMsg.hidden = true;
    dom.drawerAiStatusMsg.textContent = "";
    dom.drawerAiStatusMsg.className = "drawer-action-status mono-meta";
    return;
  }
  dom.drawerAiStatusMsg.hidden = false;
  dom.drawerAiStatusMsg.textContent = msg;
  dom.drawerAiStatusMsg.className = `drawer-action-status mono-meta${
    tone === "success" ? " is-success" : tone === "error" ? " is-error" : ""
  }`;
}

function renderDrawerAiHistory(history) {
  if (!dom.drawerAiHistoryList) return;
  dom.drawerAiHistoryList.replaceChildren();
  if (!Array.isArray(history) || history.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-copy";
    li.textContent = "No previous AI analysis runs recorded for this incident.";
    dom.drawerAiHistoryList.appendChild(li);
    return;
  }

  for (const h of history) {
    const li = document.createElement("li");
    li.className = "drawer-ai-history-item";
    const head = document.createElement("div");
    head.className = "drawer-ai-history-head";
    const ver = document.createElement("strong");
    ver.className = "mono-meta";
    ver.textContent = `v${h.analysis_version} · ${h.analysis_status}`;
    const meta = document.createElement("span");
    meta.className = "mono-meta";
    const confStr =
      h.confidence_score !== null && h.confidence_score !== undefined
        ? `${Math.round(h.confidence_score * 100)}%`
        : "N/A";
    meta.textContent = `${h.model_name || "—"} · ${confStr} · ${formatAbsoluteTime(h.analysis_timestamp)}`;
    head.append(ver, meta);

    const note = document.createElement("p");
    note.className = "ai-queue-desc";
    note.textContent = h.error_message || h.incident_summary || h.analysis_status;

    li.append(head, note);
    dom.drawerAiHistoryList.appendChild(li);
  }
}

function applyDrawerAiPayload(payload, issue) {
  if (!dom.drawerGeminiCard) return;
  const statusStr = payload?.analysis_status || "Pending";
  const latest = payload?.latest || null;

  if (dom.drawerAiBadge) {
    const cls =
      statusStr === "Completed"
        ? "is-ok"
        : statusStr === "Failed"
          ? "is-down"
          : statusStr === "Processing" || statusStr === "Needs Reanalysis"
            ? "is-warn"
            : "is-unverified";
    dom.drawerAiBadge.className = `health-badge ${cls}`;
    dom.drawerAiBadge.textContent = statusStr;
  }

  const canRun = !state.isMockMode;
  if (dom.drawerAiAnalyzeBtn) dom.drawerAiAnalyzeBtn.disabled = !canRun;
  if (dom.drawerAiReanalyzeBtn) dom.drawerAiReanalyzeBtn.disabled = !canRun;

  if (!latest || latest.analysis_status !== "Completed") {
    if (dom.drawerAiBody) dom.drawerAiBody.hidden = true;
    if (dom.drawerAiConflictBanner) dom.drawerAiConflictBanner.hidden = true;
    if (latest && latest.analysis_status === "Failed" && latest.error_message) {
      setDrawerAiStatusMsg(`Last AI run failed: ${latest.error_message}`, "error");
    } else if (state.isMockMode) {
      setDrawerAiStatusMsg("Demo mode active: live Gemini calls are disabled.", "info");
    } else {
      setDrawerAiStatusMsg("");
    }
    renderDrawerAiHistory(payload?.history || []);
    return;
  }

  if (dom.drawerAiBody) dom.drawerAiBody.hidden = false;
  dom.drawerAiIncSummary.textContent = latest.incident_summary || "—";
  dom.drawerAiProblem.textContent = latest.problem_identification || "—";
  dom.drawerAiRootCause.textContent = latest.root_cause_hypothesis || "—";
  dom.drawerAiImpact.textContent = latest.impact_assessment || "—";
  dom.drawerAiRisk.textContent = latest.public_safety_risk || "—";
  dom.drawerAiPriority.textContent = latest.recommended_priority || "—";
  dom.drawerAiDept.textContent = latest.recommended_department || "—";
  dom.drawerAiUrgency.textContent = latest.estimated_urgency || "—";
  dom.drawerAiConf.textContent =
    latest.confidence_score !== null && latest.confidence_score !== undefined
      ? `${Math.round(latest.confidence_score * 100)}%${latest.low_confidence ? " (Low Confidence)" : ""}`
      : "—";
  dom.drawerAiMeta.textContent = `${latest.model_name || "—"} · ${formatAbsoluteTime(latest.analysis_timestamp)}`;

  if (dom.drawerAiImageWrap) {
    if (latest.image_observations) {
      dom.drawerAiImageWrap.hidden = false;
      const support = latest.image_supports_description ? ` (${latest.image_supports_description})` : "";
      dom.drawerAiImageObs.textContent = `${latest.image_observations}${support}`;
    } else {
      dom.drawerAiImageWrap.hidden = true;
    }
  }

  dom.drawerAiActionsList.replaceChildren();
  for (const act of latest.recommended_actions || []) {
    const li = document.createElement("li");
    li.textContent = act;
    dom.drawerAiActionsList.appendChild(li);
  }
  if (!(latest.recommended_actions || []).length) {
    const li = document.createElement("li");
    li.textContent = "None specified";
    dom.drawerAiActionsList.appendChild(li);
  }

  dom.drawerAiMissingList.replaceChildren();
  for (const m of latest.missing_information || []) {
    const li = document.createElement("li");
    li.textContent = m;
    dom.drawerAiMissingList.appendChild(li);
  }
  if (!(latest.missing_information || []).length) {
    const li = document.createElement("li");
    li.textContent = "No gaps flagged";
    dom.drawerAiMissingList.appendChild(li);
  }

  if (dom.drawerAiConflictBanner) {
    const alerts = [];
    if (latest.has_conflict && latest.conflict_summary) {
      alerts.push(`Assessment conflict with n8n/source: ${latest.conflict_summary}.`);
    }
    if (latest.low_confidence) {
      alerts.push("Low AI confidence (<70%) — human operator verification recommended.");
    }
    if (alerts.length > 0) {
      dom.drawerAiConflictBanner.hidden = false;
      dom.drawerAiConflictBanner.textContent = alerts.join(" ");
    } else {
      dom.drawerAiConflictBanner.hidden = true;
    }
  }

  renderDrawerAiHistory(payload?.history || []);
  if (issue && statusStr === "Needs Reanalysis") {
    setDrawerAiStatusMsg("Incident updated since last AI analysis — click Reanalyze to refresh.", "info");
  }
}

async function loadDrawerAiAnalysis(issue) {
  if (!dom.drawerGeminiCard || !issue) return;
  if (state.isMockMode) {
    applyDrawerAiPayload({ analysis_status: "Simulated Mode", latest: null, history: [] }, issue);
    return;
  }
  try {
    const payload = await DATA.fetchIssueAiAnalyses(issue.id, {
      operatorToken: state.ai.operatorToken,
    });
    if (state.drawerIssueId === issue.id) {
      state.ai.currentIssueAnalyses = payload;
      applyDrawerAiPayload(payload, issue);
    }
  } catch {
    if (state.drawerIssueId === issue.id) {
      applyDrawerAiPayload({ analysis_status: "Backend Offline", latest: null, history: [] }, issue);
    }
  }
}

async function runDrawerGeminiAnalysis(reanalyze = false) {
  const issue = getCurrentDrawerIssue();
  if (!issue || state.isMockMode) return;
  setDrawerAiStatusMsg(
    reanalyze ? `Running Gemini reanalysis for ${issue.id}…` : `Analyzing ${issue.id} with Gemini…`,
    "info"
  );
  if (dom.drawerAiAnalyzeBtn) dom.drawerAiAnalyzeBtn.disabled = true;
  if (dom.drawerAiReanalyzeBtn) dom.drawerAiReanalyzeBtn.disabled = true;
  try {
    const rec = await DATA.analyzeIssueWithAi(issue.id, {
      reanalyze,
      operatorToken: state.ai.operatorToken,
    });
    const full = await DATA.fetchIssueAiAnalyses(issue.id, {
      operatorToken: state.ai.operatorToken,
    });
    applyDrawerAiPayload(full, issue);
    setDrawerAiStatusMsg(
      rec.cached
        ? `Loaded cached Gemini v${rec.analysis_version} analysis.`
        : `Completed Gemini v${rec.analysis_version} analysis (${rec.model_name}).`,
      "success"
    );
    if (state.activeNav === "aiIntel") {
      loadAiIntelligenceView();
    }
  } catch (err) {
    setDrawerAiStatusMsg(err?.message || "Gemini analysis failed.", "error");
    await loadDrawerAiAnalysis(issue);
  }
}

function renderAiQueueItems() {
  if (!dom.aiQueueList) return;
  dom.aiQueueList.replaceChildren();

  const items = state.ai.queueItems || [];
  if (items.length === 0) {
    if (dom.aiQueueEmpty) dom.aiQueueEmpty.hidden = false;
    return;
  }
  if (dom.aiQueueEmpty) dom.aiQueueEmpty.hidden = true;

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "ai-queue-item";

    const head = document.createElement("div");
    head.className = "ai-queue-item-head";

    const title = document.createElement("strong");
    title.className = "mono-meta";
    title.textContent = item.ticket_id ? `${item.ticket_id} (${item.issue_id})` : item.issue_id;

    const badges = document.createElement("div");
    badges.className = "ai-queue-badges";

    const stBadge = document.createElement("span");
    const stCls =
      item.analysis_status === "Completed"
        ? "is-ok"
        : item.analysis_status === "Failed"
          ? "is-down"
          : item.analysis_status === "Needs Reanalysis"
            ? "is-warn"
            : "is-unverified";
    stBadge.className = `health-badge ${stCls}`;
    stBadge.textContent = item.analysis_status;
    badges.appendChild(stBadge);

    if (item.source_risk) {
      const srcPill = document.createElement("span");
      srcPill.className = "intel-meta-chip mono-meta";
      srcPill.textContent = `Official: ${item.source_risk}`;
      badges.appendChild(srcPill);
    }

    const aiRec = item.analysis;
    if (aiRec && aiRec.public_safety_risk) {
      const aiPill = document.createElement("span");
      aiPill.className = `health-badge ${
        aiRec.public_safety_risk === "Critical" || aiRec.public_safety_risk === "High"
          ? "is-down"
          : aiRec.public_safety_risk === "Medium"
            ? "is-warn"
            : "is-ok"
      }`;
      aiPill.textContent = `AI Risk: ${aiRec.public_safety_risk}`;
      badges.appendChild(aiPill);
    }
    if (aiRec && aiRec.has_conflict) {
      const confPill = document.createElement("span");
      confPill.className = "health-badge is-warn";
      confPill.textContent = "Conflict";
      badges.appendChild(confPill);
    }
    if (aiRec && aiRec.low_confidence) {
      const lcPill = document.createElement("span");
      lcPill.className = "health-badge is-warn";
      lcPill.textContent = "Low Conf";
      badges.appendChild(lcPill);
    }

    head.append(title, badges);

    const desc = document.createElement("p");
    desc.className = "ai-queue-desc";
    desc.textContent =
      (aiRec && aiRec.incident_summary) || item.description || "No description recorded.";

    const actions = document.createElement("div");
    actions.className = "ai-queue-actions";

    const inspectBtn = document.createElement("button");
    inspectBtn.type = "button";
    inspectBtn.className = "btn btn-secondary btn-row-action";
    inspectBtn.textContent = "Inspect in Drawer";
    inspectBtn.addEventListener("click", () => {
      const found = state.issues.find(
        (x) => x.id === item.issue_id || (item.ticket_id && x.ticket_id === item.ticket_id)
      );
      if (found) openIssueDrawer(found);
      else showToast(`Incident ${item.issue_id} not in current UI feed; refresh live feed.`);
    });
    actions.appendChild(inspectBtn);

    if (!state.isMockMode) {
      const analyzeBtn = document.createElement("button");
      analyzeBtn.type = "button";
      analyzeBtn.className = "btn btn-primary btn-row-action";
      const isRe = item.analysis_status === "Completed" || item.analysis_status === "Needs Reanalysis";
      analyzeBtn.textContent = isRe ? "Reanalyze" : "Analyze";
      analyzeBtn.addEventListener("click", async () => {
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Running…";
        try {
          await DATA.analyzeIssueWithAi(item.issue_id, {
            reanalyze: isRe,
            operatorToken: state.ai.operatorToken,
          });
          showToast(`Gemini analysis updated for ${item.issue_id}`);
          await loadAiIntelligenceView();
        } catch (err) {
          showToast(`AI failed: ${err.message}`);
          await loadAiIntelligenceView();
        }
      });
      actions.appendChild(analyzeBtn);
    }

    li.append(head, desc, actions);
    dom.aiQueueList.appendChild(li);
  }
}

function renderCityInsightsPanel(insightsData) {
  if (!dom.aiCityNarrative || !dom.aiRecommendationsList) return;
  const stats = insightsData?.stats;
  const narrative = insightsData?.gemini_narrative;

  if (dom.aiCitySample) {
    dom.aiCitySample.textContent = stats ? `Sample: ${stats.sample_size} incidents` : "Sample: 0";
  }
  if (dom.aiCityRange) {
    dom.aiCityRange.textContent = stats ? `Range: ${stats.time_range}` : "Range: —";
  }

  dom.aiCityNarrative.replaceChildren();
  if (narrative && narrative.executive_summary) {
    const p = document.createElement("p");
    p.textContent = narrative.executive_summary;
    dom.aiCityNarrative.appendChild(p);
    for (const group of [
      narrative.emerging_patterns,
      narrative.workload_observations,
      narrative.priority_focus_notes,
    ]) {
      for (const line of group || []) {
        const bp = document.createElement("p");
        bp.className = "ai-queue-desc";
        bp.textContent = `• ${line}`;
        dom.aiCityNarrative.appendChild(bp);
      }
    }
  } else if (stats && stats.sample_size > 0) {
    const p = document.createElement("p");
    const topCat = stats.most_frequent_category
      ? `${stats.most_frequent_category[0]} (${stats.most_frequent_category[1]})`
      : "N/A";
    p.textContent = `Backend computed stats (${stats.sample_size} records): Top category is ${topCat}. ${
      insightsData?.narrative_error ? `Gemini narrative unavailable: ${insightsData.narrative_error}` : ""
    }`;
    dom.aiCityNarrative.appendChild(p);
  } else {
    const p = document.createElement("p");
    p.className = "empty-copy";
    p.textContent = "No incidents available for city-wide insights.";
    dom.aiCityNarrative.appendChild(p);
  }

  dom.aiRecommendationsList.replaceChildren();
  const recs = stats?.recommendations || [];
  if (recs.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-copy";
    li.textContent = "No area clusters or triage backlog recommendations currently flagged.";
    dom.aiRecommendationsList.appendChild(li);
    return;
  }

  for (const rec of recs) {
    const li = document.createElement("li");
    li.className = "ai-rec-card";
    const head = document.createElement("div");
    head.className = "ai-rec-head";
    const t = document.createElement("strong");
    t.textContent = rec.title;
    const badge = document.createElement("span");
    badge.className = `health-badge ${rec.priority === "High" ? "is-warn" : "is-unverified"}`;
    badge.textContent = rec.priority || "Advisory";
    head.append(t, badge);

    const copy = document.createElement("p");
    copy.className = "ai-rec-copy";
    copy.textContent = rec.rationale;

    const refs = document.createElement("div");
    refs.className = "ai-rec-refs";
    for (const iid of rec.supporting_issue_ids || []) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "track-chip";
      chip.textContent = iid;
      chip.addEventListener("click", () => {
        const found = state.issues.find((x) => x.id === iid || x.ticket_id === iid);
        if (found) openIssueDrawer(found);
      });
      refs.appendChild(chip);
    }

    li.append(head, copy, refs);
    dom.aiRecommendationsList.appendChild(li);
  }
}

function appendAiChatBubble(role, text, supportingIds = [], metaNote = "") {
  if (!dom.aiChatMessages) return;
  const box = document.createElement("div");
  box.className = `ai-chat-msg is-${role}`;

  const p = document.createElement("p");
  p.style.margin = "0";
  p.textContent = text;
  box.appendChild(p);

  if (Array.isArray(supportingIds) && supportingIds.length > 0) {
    const refs = document.createElement("div");
    refs.className = "ai-rec-refs";
    for (const iid of supportingIds) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "track-chip";
      chip.textContent = iid;
      chip.addEventListener("click", () => {
        const found = state.issues.find((x) => x.id === iid || x.ticket_id === iid);
        if (found) openIssueDrawer(found);
      });
      refs.appendChild(chip);
    }
    box.appendChild(refs);
  }

  if (metaNote) {
    const m = document.createElement("span");
    m.className = "mono-meta";
    m.style.color = "var(--text-muted)";
    m.textContent = metaNote;
    box.appendChild(m);
  }

  dom.aiChatMessages.appendChild(box);
  dom.aiChatMessages.scrollTop = dom.aiChatMessages.scrollHeight;
}

async function loadAiIntelligenceView({ includeInsights = false } = {}) {
  if (!dom.viewAiIntel) return;
  if (state.isMockMode) {
    dom.aiModeBadge.textContent = "DEMO / SIMULATED";
    dom.aiModeBadge.className = "intel-meta-chip is-demo";
    dom.aiModelBadge.textContent = "Model: Simulated (Backend bypassed)";
    dom.aiSourceBadge.textContent = "Source: Client Mock Stream";
    dom.aiKpiAnalyzed.textContent = "0";
    dom.aiKpiPending.textContent = String(state.issues.length);
    dom.aiKpiCompleted.textContent = "0";
    dom.aiKpiFailed.textContent = "0";
    dom.aiKpiHighRisk.textContent = "0";
    dom.aiKpiConfidence.textContent = "N/A";
    dom.aiBatchBtn.disabled = true;
    dom.aiChatSendBtn.disabled = true;
    dom.aiCityRefreshBtn.disabled = true;
    state.ai.queueItems = state.issues.map((i) => ({
      issue_id: i.id,
      ticket_id: i.ticket_id,
      description: i.description,
      source_risk: i.severity_score >= 4 ? "High" : "Medium",
      analysis_status: "Pending",
      analysis: null,
    }));
    renderAiQueueItems();
    renderCityInsightsPanel({ stats: { sample_size: state.issues.length, time_range: "Mock mode", recommendations: [] } });
    return;
  }

  dom.aiBatchBtn.disabled = false;
  dom.aiChatSendBtn.disabled = false;
  dom.aiCityRefreshBtn.disabled = false;

  try {
    const [ov, queue] = await Promise.all([
      DATA.fetchAiOverview({ operatorToken: state.ai.operatorToken }),
      DATA.fetchAiQueue({
        status: state.ai.statusFilter,
        risk: state.ai.riskFilter,
        operatorToken: state.ai.operatorToken,
      }),
    ]);

    state.ai.overview = ov;
    state.ai.queueItems = queue.items || [];
    state.ai.riskSummary = queue.risk_summary || {};

    dom.aiModeBadge.textContent = ov.gemini_configured ? "Live Gemini AI" : "Backend Connected (No Key)";
    dom.aiModeBadge.className = `intel-meta-chip ${ov.gemini_configured ? "is-live" : "is-error"}`;
    dom.aiModelBadge.textContent = `Model: ${ov.model_name || "—"}`;
    dom.aiSourceBadge.textContent = `Source: ${ov.data_source || "—"}`;
    dom.aiAuthState.textContent = ov.auth_required ? "Operator token required" : "Open local dev mode";

    dom.aiKpiAnalyzed.textContent = String(ov.analyzed_count ?? 0);
    dom.aiKpiPending.textContent = String((ov.pending_count ?? 0) + (ov.needs_reanalysis_count ?? 0));
    dom.aiKpiCompleted.textContent = String(ov.completed_count ?? 0);
    dom.aiKpiFailed.textContent = String(ov.failed_count ?? 0);
    dom.aiKpiHighRisk.textContent = String(ov.high_risk_count ?? 0);
    dom.aiKpiConfidence.textContent =
      ov.average_confidence !== null && ov.average_confidence !== undefined
        ? `${Math.round(ov.average_confidence * 100)}%`
        : "N/A";

    const rs = state.ai.riskSummary;
    dom.aiRiskCritical.textContent = String(rs.Critical ?? 0);
    dom.aiRiskHigh.textContent = String(rs.High ?? 0);
    dom.aiRiskMedium.textContent = String(rs.Medium ?? 0);
    dom.aiRiskLow.textContent = String(rs.Low ?? 0);
    dom.aiRiskVerify.textContent = String(rs["Needs Human Verification"] ?? 0);

    renderAiQueueItems();

    if (includeInsights || !state.ai.cityInsights) {
      const insights = await DATA.fetchCityAiInsights({ operatorToken: state.ai.operatorToken });
      state.ai.cityInsights = insights;
      renderCityInsightsPanel(insights);
    }
  } catch (err) {
    dom.aiModeBadge.textContent = "AI Backend Unavailable";
    dom.aiModeBadge.className = "intel-meta-chip is-error";
    dom.aiAuthState.textContent = err?.message || "Connection failed";
    state.ai.queueItems = [];
    renderAiQueueItems();
  }
}

if (dom.drawerAiAnalyzeBtn) {
  dom.drawerAiAnalyzeBtn.addEventListener("click", () => runDrawerGeminiAnalysis(false));
}
if (dom.drawerAiReanalyzeBtn) {
  dom.drawerAiReanalyzeBtn.addEventListener("click", () => runDrawerGeminiAnalysis(true));
}
if (dom.aiRefreshBtn) {
  dom.aiRefreshBtn.addEventListener("click", () => loadAiIntelligenceView({ includeInsights: false }));
}
if (dom.aiCityRefreshBtn) {
  dom.aiCityRefreshBtn.addEventListener("click", async () => {
    if (state.isMockMode) return;
    dom.aiCityRefreshBtn.disabled = true;
    try {
      const insights = await DATA.fetchCityAiInsights({ operatorToken: state.ai.operatorToken });
      state.ai.cityInsights = insights;
      renderCityInsightsPanel(insights);
    } catch (err) {
      showToast(`City insights failed: ${err.message}`);
    } finally {
      dom.aiCityRefreshBtn.disabled = false;
    }
  });
}
if (dom.aiBatchBtn) {
  dom.aiBatchBtn.addEventListener("click", async () => {
    if (state.isMockMode) return;
    dom.aiBatchBtn.disabled = true;
    dom.aiBatchBtn.textContent = "Analyzing Batch…";
    try {
      const res = await DATA.analyzeBatchWithAi({
        limit: 5,
        includeFailed: true,
        operatorToken: state.ai.operatorToken,
      });
      showToast(`AI batch complete: ${res.succeeded} succeeded, ${res.failed} failed.`);
      await loadAiIntelligenceView({ includeInsights: true });
    } catch (err) {
      showToast(`Batch analysis error: ${err.message}`);
    } finally {
      dom.aiBatchBtn.disabled = false;
      dom.aiBatchBtn.textContent = "Analyze Pending (5)";
    }
  });
}
if (dom.aiTokenApplyBtn && dom.aiTokenInput) {
  dom.aiTokenApplyBtn.addEventListener("click", () => {
    state.ai.operatorToken = dom.aiTokenInput.value.trim();
    showToast(state.ai.operatorToken ? "Session operator token applied." : "Session operator token cleared.");
    loadAiIntelligenceView({ includeInsights: false });
  });
}
if (dom.aiQueueStatusFilter) {
  dom.aiQueueStatusFilter.addEventListener("change", (e) => {
    state.ai.statusFilter = e.target.value;
    loadAiIntelligenceView({ includeInsights: false });
  });
}
if (dom.aiQueueRiskFilter) {
  dom.aiQueueRiskFilter.addEventListener("change", (e) => {
    state.ai.riskFilter = e.target.value;
    loadAiIntelligenceView({ includeInsights: false });
  });
}
for (const btn of document.querySelectorAll(".ai-quick-prompt")) {
  btn.addEventListener("click", () => {
    if (dom.aiChatInput) {
      dom.aiChatInput.value = btn.dataset.prompt || btn.textContent.trim();
      dom.aiChatForm.requestSubmit();
    }
  });
}
if (dom.aiChatForm) {
  dom.aiChatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = (dom.aiChatInput?.value || "").trim();
    if (!q || state.isMockMode) return;
    appendAiChatBubble("user", q);
    dom.aiChatInput.value = "";
    dom.aiChatSendBtn.disabled = true;
    try {
      const res = await DATA.askAiAssistant(q, { operatorToken: state.ai.operatorToken });
      const lim = res.limitations ? ` (${res.limitations})` : "";
      appendAiChatBubble(
        "assistant",
        `${res.answer}${lim}`,
        res.supporting_issue_ids || [],
        `Sample: ${res.sample_size} records · ${res.time_range} · ${res.model_name}`
      );
    } catch (err) {
      appendAiChatBubble("system", `Assistant error: ${err.message}`);
    } finally {
      dom.aiChatSendBtn.disabled = false;
    }
  });
}

function handleRouteFromBrowserHistory() {
  const parsed = parseHashRoute(window.location.hash);
  if (parsed.nav === "live") {
    switchLiveSubview(parsed.sub, { updateHash: false });
  }
  navigateTo(parsed.nav, { updateHash: false });
}

window.addEventListener("popstate", handleRouteFromBrowserHistory);
window.addEventListener("hashchange", handleRouteFromBrowserHistory);

applyTheme("dark");
updateOverviewMetadata();
renderNotifications();
initMap();
handleRouteFromBrowserHistory();
renderAll(false);
fetchLive({ fitMap: true });

setInterval(() => {
  if (!document.hidden) {
    fetchLive({ fitMap: false });
  }
}, POLL_INTERVAL_MS);
