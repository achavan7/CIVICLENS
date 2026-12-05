/**
 * CIVICLENS Data Layer (dashboard/data.js)
 *
 * Normalizes live API (`ticket-api` / `civic_reports` / Supabase `issues`) payloads
 * and provides a client-side mock stream + verified system health checks.
 * Canonical fields:
 * id, created_at, image_url, category, description, vision_confidence,
 * latitude, longitude, address, severity_score, severity_reason,
 * is_duplicate, duplicate_of, department, ticket_id, status, needs_review, workflow_log.
 */
(function attachCivicData(globalScope) {
  const ISSUE_STATUSES = new Set([
    "received",
    "ticketed",
    "duplicate",
    "needs_review",
    "failed",
  ]);

  const LEGACY_SEVERITY_MAP = {
    low: 1,
    minor: 2,
    medium: 3,
    moderate: 3,
    high: 4,
    critical: 5,
    urgent: 5,
  };

  function getConfig() {
    return globalScope.CIVICLENS_CONFIG || {};
  }

  function extractSourceSeverityLabel(raw) {
    const candidate =
      raw.severity_label ??
      raw.severity_text ??
      (typeof raw.severity === "string" ? raw.severity : null) ??
      (typeof raw.risk_level === "string" ? raw.risk_level : null) ??
      (typeof raw.severity_score === "string" ? raw.severity_score : null);
    if (candidate === null || candidate === undefined) return null;
    const trimmed = String(candidate).trim();
    if (!trimmed || /^\d+(\.\d+)?$/.test(trimmed)) return null;
    return trimmed.toUpperCase();
  }

  function parseSeverityScore(raw) {
    const candidate =
      raw.severity_score ??
      raw.severity ??
      raw.severity_level ??
      raw.risk_level ??
      raw.severity_label ??
      null;
    if (candidate === null || candidate === undefined || candidate === "") {
      return null;
    }
    if (typeof candidate === "string") {
      const mapped = LEGACY_SEVERITY_MAP[candidate.trim().toLowerCase()];
      if (mapped !== undefined) return mapped;
    }
    const num = Number(candidate);
    if (!Number.isFinite(num)) return null;
    return Math.min(5, Math.max(1, Math.round(num)));
  }

  function normalizeStatus(raw) {
    const rawStatus = String(raw.status || raw.ticket_status || "").trim().toLowerCase();
    if (ISSUE_STATUSES.has(rawStatus)) {
      return rawStatus;
    }
    if (rawStatus === "new" || rawStatus === "pending") {
      return raw.is_duplicate ? "duplicate" : raw.needs_review ? "needs_review" : "received";
    }
    if (
      rawStatus === "open" ||
      rawStatus === "in_progress" ||
      rawStatus === "resolved" ||
      rawStatus === "assigned" ||
      rawStatus === "verified" ||
      rawStatus === "dispatched" ||
      rawStatus === "closed"
    ) {
      return raw.is_duplicate ? "duplicate" : raw.needs_review ? "needs_review" : "ticketed";
    }
    if (rawStatus === "flagged") {
      return "needs_review";
    }
    if (raw.is_duplicate) return "duplicate";
    if (raw.needs_review) return "needs_review";
    if (raw.ticket_id) return "ticketed";
    return "received";
  }

  function normalizeStatusHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const out = [];
    for (const entry of rawHistory) {
      if (!entry || typeof entry !== "object") continue;
      const status = entry.status || entry.state || null;
      const timestamp = entry.timestamp || entry.created_at || entry.at || null;
      const summary = entry.summary || entry.label || "";
      if (!status) continue;
      out.push({
        status: String(status).trim(),
        timestamp: timestamp || null,
        summary: summary ? String(summary).trim() : "",
      });
    }
    return out;
  }

  function normalizeWorkflowLog(rawLog) {
    let parsed = rawLog;
    if (typeof rawLog === "string") {
      const trimmed = rawLog.trim();
      if (!trimmed) return null;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return [
          {
            agent: null,
            status: "done",
            detail: trimmed,
            timestamp: null,
          },
        ];
      }
    }

    if (!Array.isArray(parsed)) {
      return null;
    }

    const out = [];
    for (const entry of parsed) {
      if (entry === null || entry === undefined) continue;
      if (typeof entry === "string") {
        const text = entry.trim();
        if (!text) continue;
        const match = text.match(/^\[?([A-Za-z0-9_-]{2,20})\]?\s*[:\-]\s*(.+)$/);
        out.push({
          agent: match ? match[1].toUpperCase() : null,
          status: "done",
          detail: match ? match[2].trim() : text,
          timestamp: null,
        });
        continue;
      }
      if (typeof entry === "object") {
        const rawAgent = entry.agent || entry.node || entry.step || entry.name || null;
        const rawDuration = entry.duration_ms ?? entry.latency_ms ?? entry.durationMs ?? null;
        const durationMs =
          rawDuration !== null && rawDuration !== "" && Number.isFinite(Number(rawDuration)) && Number(rawDuration) >= 0
            ? Number(rawDuration)
            : null;
        const rawErr = entry.error ?? entry.error_message ?? null;
        out.push({
          agent: rawAgent ? String(rawAgent).trim() : null,
          status: entry.status || entry.state || entry.outcome || "done",
          detail:
            entry.detail ||
            entry.message ||
            entry.summary ||
            entry.note ||
            entry.reason ||
            "",
          timestamp: entry.timestamp || entry.created_at || entry.time || entry.at || null,
          duration_ms: durationMs,
          error: rawErr !== null && String(rawErr).trim() ? String(rawErr).trim() : null,
          execution_id: entry.execution_id ? String(entry.execution_id) : null,
          workflow_name: entry.workflow_name ? String(entry.workflow_name) : null,
          started_at: entry.started_at || null,
          finished_at: entry.finished_at || null,
          failed_node: entry.failed_node ? String(entry.failed_node) : null,
        });
      }
    }
    return out;
  }

  function normalizeReviewHistory(rawHistory) {
    let parsed = rawHistory;
    if (typeof rawHistory === "string") {
      const trimmed = rawHistory.trim();
      if (!trimmed) return [];
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(parsed)) {
      return [];
    }

    const out = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const decision = entry.decision || entry.action || entry.outcome || null;
      const reviewer = entry.reviewer || entry.reviewer_id || entry.operator || entry.reviewed_by || null;
      const timestamp = entry.timestamp || entry.reviewed_at || entry.created_at || null;
      const notes = entry.notes || entry.reason || entry.comment || "";
      const previousStatus = entry.previous_status || entry.from_status || null;
      const newStatus = entry.new_status || entry.to_status || null;

      if (!decision && !timestamp && !notes && !reviewer) continue;
      out.push({
        reviewer: reviewer ? String(reviewer).trim() : null,
        decision: decision ? String(decision).trim() : "Recorded review",
        timestamp: timestamp || null,
        notes: notes ? String(notes).trim() : "",
        previous_status: previousStatus ? String(previousStatus).trim() : null,
        new_status: newStatus ? String(newStatus).trim() : null,
      });
    }
    return out;
  }

  function validateCoordinates(latRaw, lngRaw) {
    const isBlank = (v) =>
      v === null ||
      v === undefined ||
      typeof v === "boolean" ||
      typeof v === "object" ||
      (typeof v === "string" && v.trim() === "");

    if (isBlank(latRaw) || isBlank(lngRaw)) {
      return { valid: false, lat: null, lng: null, reason: "Missing coordinates" };
    }

    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { valid: false, lat: null, lng: null, reason: "Non-numeric coordinates" };
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { valid: false, lat: null, lng: null, reason: "Out of geographic range" };
    }
    if (Math.abs(lat) < 1e-6 && Math.abs(lng) < 1e-6) {
      return { valid: false, lat: null, lng: null, reason: "Unset placeholder coordinates (0, 0)" };
    }
    return { valid: true, lat, lng, reason: null };
  }

  function hasValidCoordinates(issue) {
    if (!issue) return false;
    return validateCoordinates(issue.latitude, issue.longitude).valid;
  }

  function normalizeIssue(raw) {
    const item = raw || {};
    const confidenceVal =
      item.vision_confidence !== undefined && item.vision_confidence !== null
        ? Number(item.vision_confidence)
        : item.confidence !== undefined && item.confidence !== null
          ? Number(item.confidence)
          : null;

    const latRaw = item.latitude ?? item.lat ?? null;
    const lngRaw = item.longitude ?? item.lng ?? item.lon ?? null;
    const coords = validateCoordinates(latRaw, lngRaw);

    const rawSummary = item.ai_summary ?? item.agent_summary ?? item.ai_notes ?? null;
    const aiSummary = rawSummary !== null && String(rawSummary).trim() ? String(rawSummary).trim() : null;
    const rawVisionClass =
      item.vision_classification ?? item.vision_label ?? item.predicted_category ?? item.ai_category ?? null;
    const visionClass =
      rawVisionClass !== null && String(rawVisionClass).trim() ? String(rawVisionClass).trim() : null;

    return {
      id: String(item.id || item.report_id || item.issue_id || item.ticket_id || ""),
      created_at: item.created_at || item.reported_at || new Date().toISOString(),
      has_source_timestamp: Boolean(item.created_at || item.reported_at),
      image_url: item.image_url || item.photo_url || null,
      category: item.category || item.issue_type || "other",
      description: item.description || item.summary || "",
      vision_classification: visionClass,
      vision_confidence: Number.isFinite(confidenceVal) ? confidenceVal : null,
      ai_summary: aiSummary,
      latitude: coords.valid ? coords.lat : null,
      longitude: coords.valid ? coords.lng : null,
      coordinate_reason: coords.reason,
      address: item.address || item.location || item.location_text || item.location_name || "",
      severity_score: parseSeverityScore(item),
      severity_label: extractSourceSeverityLabel(item),
      severity_reason: item.severity_reason || "",
      is_duplicate: Boolean(item.is_duplicate),
      duplicate_of: item.duplicate_of ? String(item.duplicate_of) : null,
      department: item.department || item.assigned_department || "",
      ticket_id: item.ticket_id || null,
      source_status: item.status
        ? String(item.status)
        : item.ticket_status
          ? String(item.ticket_status)
          : null,
      ticket_status: item.ticket_status ? String(item.ticket_status) : (item.ticket_id && item.status ? String(item.status) : null),
      status: normalizeStatus(item),
      needs_review: Boolean(item.needs_review),
      verified_at: item.verified_at || item.reviewed_at || null,
      verified_by: item.verified_by || item.reviewed_by || null,
      updated_at: item.updated_at || null,
      resolved_at: item.resolved_at || null,
      status_history: normalizeStatusHistory(item.status_history),
      review_decision: item.review_decision ? String(item.review_decision) : null,
      review_notes: item.review_notes ? String(item.review_notes) : null,
      review_history: normalizeReviewHistory(
        item.review_history ?? item.audit_log ?? item.verification_history
      ),
      workflow_log: normalizeWorkflowLog(item.workflow_log),
    };
  }

  function deduplicateIssues(issues) {
    const seen = new Set();
    const out = [];
    for (const issue of issues) {
      const key = issue.id || issue.ticket_id;
      if (!key) {
        out.push(issue);
        continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(issue);
    }
    return out;
  }

  function normalizeReviewHistory(rawHistory) {
    let parsed = rawHistory;
    if (typeof rawHistory === "string") {
      const trimmed = rawHistory.trim();
      if (!trimmed) return [];
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(parsed)) {
      return [];
    }

    const out = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const decision = entry.decision || entry.action || entry.outcome || null;
      const reviewer = entry.reviewer || entry.reviewer_id || entry.operator || entry.reviewed_by || null;
      const timestamp = entry.timestamp || entry.reviewed_at || entry.created_at || null;
      const notes = entry.notes || entry.reason || entry.comment || "";
      const previousStatus = entry.previous_status || entry.from_status || null;
      const newStatus = entry.new_status || entry.to_status || null;

      if (!decision && !timestamp && !notes && !reviewer) continue;
      out.push({
        reviewer: reviewer ? String(reviewer).trim() : null,
        decision: decision ? String(decision).trim() : "Recorded review",
        timestamp: timestamp || null,
        notes: notes ? String(notes).trim() : "",
        previous_status: previousStatus ? String(previousStatus).trim() : null,
        new_status: newStatus ? String(newStatus).trim() : null,
      });
    }
    return out;
  }

  function sortNewestFirst(issues) {
    return [...issues].sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime();
      const tb = new Date(b.created_at || 0).getTime();
      return tb - ta;
    });
  }

  function normalizeSupabaseBaseUrl(rawUrl) {
    return String(rawUrl || "")
      .trim()
      .replace(/\/rest\/v1\/?$/i, "")
      .replace(/\/+$/, "");
  }

  function isPrivilegedSupabaseKey(rawKey) {
    const key = String(rawKey || "").trim();
    if (!key) return false;
    if (/^sb_secret_/i.test(key)) return true;
    const parts = key.split(".");
    if (parts.length === 3 && typeof atob === "function") {
      try {
        const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(b64));
        if (payload && String(payload.role || "").toLowerCase() === "service_role") {
          return true;
        }
      } catch {
        // Non-JSON payload is handled as opaque key
      }
    }
    return false;
  }

  function buildSupabaseHeaders(rawKey) {
    const key = String(rawKey || "").trim();
    if (isPrivilegedSupabaseKey(key)) {
      throw new Error(
        "Refusing privileged Supabase secret key in browser config.js. Use a publishable (sb_publishable_...) or anon key."
      );
    }
    const headers = {
      Accept: "application/json",
      apikey: key,
    };
    // Only attach Authorization Bearer for 3-part JWT anon keys; sb_publishable_* causes PGRST301 if sent as Bearer
    if (/^[^.]+\.[^.]+\.[^.]+$/.test(key)) {
      headers.Authorization = `Bearer ${key}`;
    }
    return headers;
  }

  const SUPABASE_ISSUE_SELECT = [
    "id",
    "created_at",
    "image_url",
    "category",
    "description",
    "vision_confidence",
    "latitude",
    "longitude",
    "address",
    "severity_score",
    "severity_reason",
    "is_duplicate",
    "duplicate_of",
    "department",
    "ticket_id",
    "status",
    "needs_review",
    "workflow_log",
  ].join(",");

  // Strict non-PII projection for verified civic_reports schema (excludes citizen_name)
  const SUPABASE_CIVIC_REPORTS_SELECT = [
    "report_id",
    "issue_type",
    "description",
    "latitude",
    "longitude",
    "location",
    "risk_level",
    "assigned_department",
    "ticket_id",
    "ticket_status",
  ].join(",");

  let activeSupabaseTable = null;

  function buildSupabaseTableUrl(base, tableName, batchLimit, extraFilter = "") {
    if (tableName === "civic_reports") {
      return `${base}/rest/v1/civic_reports?select=${SUPABASE_CIVIC_REPORTS_SELECT}${extraFilter}&order=report_id.desc&limit=${batchLimit}`;
    }
    return `${base}/rest/v1/issues?select=${SUPABASE_ISSUE_SELECT}${extraFilter}&order=created_at.desc&limit=${batchLimit}`;
  }

  async function querySupabaseWithTableFallback(cfg, { batchLimit = 200, extraFilter = "" } = {}) {
    const base = normalizeSupabaseBaseUrl(cfg.SUPABASE_URL);
    const headers = buildSupabaseHeaders(cfg.SUPABASE_ANON_KEY);
    const candidates = activeSupabaseTable ? [activeSupabaseTable] : ["civic_reports", "issues"];

    let lastError = null;
    for (const tableName of candidates) {
      const url = buildSupabaseTableUrl(base, tableName, batchLimit, extraFilter);
      const response = await fetch(url, { headers });
      if (response.ok) {
        activeSupabaseTable = tableName;
        return response.json();
      }
      let detail = `HTTP ${response.status} ${response.statusText}`.trim();
      try {
        const errBody = await response.json();
        if (errBody && (errBody.message || errBody.detail)) {
          detail = `HTTP ${response.status}: ${errBody.message || errBody.detail}`;
        }
      } catch {
        // Keep HTTP status fallback
      }
      lastError = new Error(detail);
      if (response.status !== 404) {
        throw lastError;
      }
    }
    throw lastError || new Error("No supported Supabase incident table found");
  }

  async function fetchLiveIssues({ limit = 200 } = {}) {
    const cfg = getConfig();
    const hasSupabase = Boolean(
      String(cfg.SUPABASE_URL || "").trim() && String(cfg.SUPABASE_ANON_KEY || "").trim()
    );

    if (hasSupabase) {
      const batchLimit = Math.min(500, Math.max(1, Number(limit) || 200));
      const payload = await querySupabaseWithTableFallback(cfg, { batchLimit });
      if (!Array.isArray(payload)) {
        throw new Error("Unexpected API response format (expected an array)");
      }
      return deduplicateIssues(sortNewestFirst(payload.map(normalizeIssue)));
    }

    const url = cfg.TICKET_API_URL || "http://localhost:8000/tickets";
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
    }

    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error("Unexpected API response format (expected an array)");
    }

    return deduplicateIssues(sortNewestFirst(payload.map(normalizeIssue)));
  }

  async function checkSystemHealth({ isMockMode = false } = {}) {
    if (isMockMode) {
      return {
        n8n: { status: "demo", label: "DEMO / SIMULATED", detail: "20s mock stream active" },
        supabase: { status: "demo", label: "DEMO / SIMULATED", detail: "Client-side dataset" },
        ticketApi: { status: "demo", label: "DEMO / SIMULATED", detail: "Live API bypassed" },
      };
    }

    const cfg = getConfig();

    // 1. Ticket API health check (real /health probe)
    let ticketApi = { status: "down", label: "Unreachable", detail: "Health check failed" };
    try {
      const apiBase = cfg.TICKET_API_URL || "http://localhost:8000/tickets";
      const healthUrl = new URL("/health", apiBase).toString();
      const res = await fetch(healthUrl, { headers: { Accept: "application/json" } });
      if (res.ok) {
        const body = await res.json();
        if (body && body.status === "ok") {
          ticketApi = { status: "ok", label: "Healthy", detail: "Verified via /health" };
        } else {
          ticketApi = { status: "warn", label: "Degraded", detail: `Unexpected /health payload` };
        }
      } else {
        ticketApi = { status: "down", label: "Unreachable", detail: `HTTP ${res.status}` };
      }
    } catch {
      ticketApi = { status: "down", label: "Unreachable", detail: "Connection refused" };
    }

    // 2. Supabase Database health check (only verified when URL + publishable/anon key are configured and probe succeeds)
    let supabase = { status: "unverified", label: "Not configured", detail: "No public anon/publishable key in config.js" };
    if (String(cfg.SUPABASE_URL || "").trim() && String(cfg.SUPABASE_ANON_KEY || "").trim()) {
      if (isPrivilegedSupabaseKey(cfg.SUPABASE_ANON_KEY)) {
        supabase = {
          status: "down",
          label: "Disconnected",
          detail: "Secret key blocked in browser; use publishable/anon key",
        };
      } else {
        try {
          const base = normalizeSupabaseBaseUrl(cfg.SUPABASE_URL);
          const headers = buildSupabaseHeaders(cfg.SUPABASE_ANON_KEY);
          const probeOrder = activeSupabaseTable
            ? [activeSupabaseTable]
            : ["civic_reports", "issues"];
          let probeRes = null;
          let probeTable = probeOrder[0];

          for (const tbl of probeOrder) {
            const keyCol = tbl === "civic_reports" ? "report_id" : "id";
            const res = await fetch(`${base}/rest/v1/${tbl}?select=${keyCol}&limit=1`, { headers });
            probeRes = res;
            probeTable = tbl;
            if (res.ok) {
              activeSupabaseTable = tbl;
              break;
            }
            if (res.status !== 404) break;
          }

          if (probeRes && probeRes.ok) {
            supabase = {
              status: "ok",
              label: "Connected",
              detail: `Database read success (public.${probeTable})`,
            };
          } else {
            supabase = {
              status: "down",
              label: "Disconnected",
              detail: `Database read failure (HTTP ${probeRes ? probeRes.status : "error"})`,
            };
          }
        } catch {
          supabase = {
            status: "down",
            label: "Disconnected",
            detail: "Database read failure (network/CORS)",
          };
        }
      }
    }

    // 3. n8n Automation health check (never mark connected just because a URL exists)
    const n8n = {
      status: "unverified",
      label: "Unverified",
      detail: cfg.REVIEW_WEBHOOK_URL ? "No public health endpoint" : "No health endpoint configured",
    };

    return { n8n, supabase, ticketApi };
  }

  async function lookupTicketById(ticketId) {
    const trimmed = String(ticketId || "").trim();
    if (!trimmed) return null;

    const cfg = getConfig();
    const hasSupabase = Boolean(
      String(cfg.SUPABASE_URL || "").trim() && String(cfg.SUPABASE_ANON_KEY || "").trim()
    );

    if (hasSupabase) {
      const rows = await querySupabaseWithTableFallback(cfg, {
        batchLimit: 5,
        extraFilter: `&ticket_id=ilike.${encodeURIComponent(trimmed)}`,
      });
      if (Array.isArray(rows) && rows.length > 0) {
        const normalized = rows.map(normalizeIssue);
        return normalized.find((item) => !item.is_duplicate) || normalized[0];
      }
      return null;
    }

    if (String(cfg.TICKET_API_URL || "").trim()) {
      try {
        const single = await fetchTicketDetails(trimmed);
        if (single && single.ticket_id) {
          return normalizeIssue(single);
        }
      } catch (err) {
        if (!String(err.message || "").includes("HTTP 404")) {
          throw err;
        }
      }
    }

    const target = trimmed.toLowerCase();
    const issues = await fetchLiveIssues();
    const matches = issues.filter(
      (item) => item.ticket_id && String(item.ticket_id).trim().toLowerCase() === target
    );
    if (matches.length === 0) return null;
    return matches.find((item) => !item.is_duplicate) || matches[0];
  }

  async function submitReviewAction({ issue_id, action, category }) {
    const cfg = getConfig();
    const webhookUrl = String(cfg.REVIEW_WEBHOOK_URL || "").trim();
    if (!webhookUrl) {
      throw new Error("Connect review webhook");
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ issue_id, action, category }),
    });

    if (!response.ok) {
      throw new Error(`Review webhook returned HTTP ${response.status}`);
    }

    const text = await response.text();
    try {
      return text ? JSON.parse(text) : { ok: true };
    } catch {
      return { ok: true };
    }
  }

  function resolveTicketEndpoint(ticketId, suffix = "") {
    const cfg = getConfig();
    const apiBase = String(cfg.TICKET_API_URL || "").trim();
    if (!apiBase) {
      throw new Error("TICKET_API_URL is not configured in dashboard/config.js");
    }
    const base = apiBase.replace(/\/+$/, "");
    return `${base}/${encodeURIComponent(ticketId)}${suffix}`;
  }

  async function fetchTicketDetails(ticketId) {
    const trimmed = String(ticketId || "").trim();
    if (!trimmed) {
      throw new Error("No ticket_id issued for this incident");
    }
    const url = resolveTicketEndpoint(trimmed);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`Ticket API GET returned HTTP ${response.status}`);
    }
    return response.json();
  }

  async function updateTicketStatus({ ticketId, status }) {
    const trimmed = String(ticketId || "").trim();
    const nextStatus = String(status || "").trim();
    if (!trimmed) {
      throw new Error("No ticket_id issued for this incident");
    }
    if (!nextStatus) {
      throw new Error("Target status must not be empty");
    }
    const url = resolveTicketEndpoint(trimmed, "/status");
    const response = await fetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errBody = await response.json();
        if (errBody && errBody.detail) detail = String(errBody.detail);
      } catch {
        // Ignore parse error on non-JSON error payload
      }
      throw new Error(`Ticket API PATCH failed: ${detail}`);
    }
    return response.json();
  }

  function makeSvgPhotoDataUrl(title, bgHex, accentHex) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgHex}"/>
          <stop offset="100%" stop-color="#080B10"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#g)"/>
      <circle cx="510" cy="90" r="68" fill="${accentHex}" fill-opacity="0.18"/>
      <rect x="48" y="210" width="544" height="92" rx="12" fill="#121923" fill-opacity="0.88" stroke="${accentHex}" stroke-opacity="0.45"/>
      <text x="72" y="250" fill="#F1F5F9" font-family="sans-serif" font-size="22" font-weight="700">${title}</text>
      <text x="72" y="280" fill="#94A3B8" font-family="sans-serif" font-size="15">CIVICLENS Field Capture · Bengaluru</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function buildCompletedLog(ts, { category, confidence, address, severity, department, ticketId, isDuplicate }) {
    return [
      { agent: "ATLAS", status: "done", detail: "Ingested Telegram photo & coordinates", timestamp: ts },
      { agent: "VISION", status: "done", detail: `Classified ${category} (${Math.round(confidence * 100)}% conf.)`, timestamp: ts },
      { agent: "SCOUT", status: "done", detail: `Geocoded ${address}`, timestamp: ts },
      { agent: "SENTINEL", status: "done", detail: `Assigned severity ${severity}/5`, timestamp: ts },
      {
        agent: "VERITAS",
        status: "done",
        detail: isDuplicate ? "Matched existing issue within 75m" : "No duplicate within 75m (7d)",
        timestamp: ts,
      },
      {
        agent: "ROUTER",
        status: "done",
        detail: isDuplicate ? "Skipped ticket creation" : `Created ${ticketId} → ${department}`,
        timestamp: ts,
      },
      { agent: "NOVA", status: "done", detail: "Sent status update to citizen on Telegram", timestamp: ts },
    ];
  }

  function getInitialMockIssues() {
    const now = Date.now();
    const mins = (m) => new Date(now - m * 60 * 1000).toISOString();

    const rawIssues = [
      {
        id: "11111111-1111-4111-8111-111111111101",
        created_at: mins(3),
        image_url: makeSvgPhotoDataUrl("MG Road Waterlogged Pothole", "#172554", "#38BDF8"),
        category: "road_damage",
        description: "Deep waterlogged pothole near Trinity Metro bus bay causing two-wheeler swerves.",
        vision_confidence: 0.96,
        latitude: 12.9756,
        longitude: 77.6066,
        address: "MG Road near Trinity Metro Station, Bengaluru 560001",
        severity_score: 5,
        severity_reason: "High-traffic arterial transit corridor with acute two-wheeler hazard.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Roads and Infrastructure",
        ticket_id: "TKT-2001",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(3), {
          category: "road_damage",
          confidence: 0.96,
          address: "MG Road near Trinity Metro Station",
          severity: 5,
          department: "Roads and Infrastructure",
          ticketId: "TKT-2001",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111102",
        created_at: mins(6),
        image_url: makeSvgPhotoDataUrl("Trinity Exit Duplicate Report", "#1E1B4B", "#3B82F6"),
        category: "road_damage",
        description: "Second citizen report of the deep crater outside Trinity Metro Exit B.",
        vision_confidence: 0.92,
        latitude: 12.9758,
        longitude: 77.6069,
        address: "MG Road opposite Trinity Metro Exit B, Bengaluru 560001",
        severity_score: 4,
        severity_reason: "Matches active crater report within 35 meters.",
        is_duplicate: true,
        duplicate_of: "11111111-1111-4111-8111-111111111101",
        department: "Roads and Infrastructure",
        ticket_id: "TKT-2001",
        status: "duplicate",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(6), {
          category: "road_damage",
          confidence: 0.92,
          address: "MG Road opposite Trinity Metro Exit B",
          severity: 4,
          department: "Roads and Infrastructure",
          ticketId: "TKT-2001",
          isDuplicate: true,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111103",
        created_at: mins(12),
        image_url: makeSvgPhotoDataUrl("Bellandur Nighttime Dumping", "#3B2313", "#F59E0B"),
        category: "garbage",
        description: "Mixed construction rubble dumped near storm drain; dark frame needs verification.",
        vision_confidence: 0.58,
        latitude: 12.9279,
        longitude: 77.6801,
        address: "Outer Ring Road Service Lane, Bellandur, Bengaluru 560103",
        severity_score: 3,
        severity_reason: "Low vision confidence (0.58) near drain inlet.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Solid Waste Management",
        ticket_id: "TKT-2002",
        status: "needs_review",
        needs_review: true,
        workflow_log: [
          { agent: "ATLAS", status: "done", detail: "Ingested Telegram report", timestamp: mins(12) },
          { agent: "VISION", status: "done", detail: "Low confidence 58% (garbage)", timestamp: mins(12) },
          { agent: "SCOUT", status: "done", detail: "Geocoded ORR Service Lane, Bellandur", timestamp: mins(12) },
          { agent: "SENTINEL", status: "done", detail: "Severity 3/5 · flagged needs_review", timestamp: mins(12) },
          { agent: "VERITAS", status: "done", detail: "No nearby duplicate", timestamp: mins(12) },
          { agent: "ROUTER", status: "active", detail: "Awaiting operator review before dispatch", timestamp: mins(12) },
          { agent: "NOVA", status: "waiting", detail: "Pending final routing", timestamp: mins(12) },
        ],
      },
      {
        id: "11111111-1111-4111-8111-111111111104",
        created_at: mins(18),
        image_url: makeSvgPhotoDataUrl("Silk Board Underpass Flooding", "#1E1B4B", "#22D3EE"),
        category: "waterlogging",
        description: "Knee-deep stormwater pooling across two lanes approaching Silk Board underpass.",
        vision_confidence: 0.95,
        latitude: 12.9177,
        longitude: 77.6238,
        address: "Silk Board Junction Underpass Approach, Bengaluru 560068",
        severity_score: 5,
        severity_reason: "Major bottleneck stalling emergency and commuter lanes.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Drainage and Water Works",
        ticket_id: "TKT-2003",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(18), {
          category: "waterlogging",
          confidence: 0.95,
          address: "Silk Board Junction Underpass",
          severity: 5,
          department: "Drainage and Water Works",
          ticketId: "TKT-2003",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111105",
        created_at: mins(25),
        image_url: null,
        category: "public_assets",
        description: "Exposed feeder pillar door swinging open beside pedestrian crossing.",
        vision_confidence: 0.64,
        latitude: 13.0358,
        longitude: 77.5970,
        address: "Bellary Road Service Lane, Hebbal, Bengaluru 560024",
        severity_score: 5,
        severity_reason: "Potential live electrical hazard; blurry photo requires review.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Electrical and Public Works",
        ticket_id: "TKT-2004",
        status: "needs_review",
        needs_review: true,
        workflow_log: null,
      },
      {
        id: "11111111-1111-4111-8111-111111111106",
        created_at: mins(34),
        image_url: makeSvgPhotoDataUrl("Koramangala 80ft Rd Garbage", "#052E16", "#22C55E"),
        category: "garbage",
        description: "Overflowing black-spot garbage mound blocking residential footpath.",
        vision_confidence: 0.94,
        latitude: 12.9352,
        longitude: 77.6245,
        address: "80 Feet Road, 4th Block, Koramangala, Bengaluru 560034",
        severity_score: 4,
        severity_reason: "Sanitation hazard adjacent to dense dining corridor.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Solid Waste Management",
        ticket_id: "TKT-2005",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(34), {
          category: "garbage",
          confidence: 0.94,
          address: "80 Feet Road, Koramangala",
          severity: 4,
          department: "Solid Waste Management",
          ticketId: "TKT-2005",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111107",
        created_at: mins(52),
        image_url: makeSvgPhotoDataUrl("Indiranagar Dark Streetlights", "#1F2937", "#F59E0B"),
        category: "public_assets",
        description: "Four consecutive LED streetlights unlit along 100 Feet Road.",
        vision_confidence: 0.89,
        latitude: 12.9784,
        longitude: 77.6408,
        address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
        severity_score: 4,
        severity_reason: "Unlit high-footfall commercial avenue after dark.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Electrical and Public Works",
        ticket_id: "TKT-2006",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(52), {
          category: "public_assets",
          confidence: 0.89,
          address: "100 Feet Road, Indiranagar",
          severity: 4,
          department: "Electrical and Public Works",
          ticketId: "TKT-2006",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111108",
        created_at: mins(78),
        image_url: null,
        category: "road_damage",
        description: "Broken concrete footpath slabs exposing trench near school gate.",
        vision_confidence: 0.87,
        latitude: 12.9121,
        longitude: 77.6446,
        address: "27th Main Road, Sector 1, HSR Layout, Bengaluru 560102",
        severity_score: 3,
        severity_reason: "Pedestrian tripping risk near school zone.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Roads and Infrastructure",
        ticket_id: "TKT-2007",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(78), {
          category: "road_damage",
          confidence: 0.87,
          address: "27th Main Road, HSR Layout",
          severity: 3,
          department: "Roads and Infrastructure",
          ticketId: "TKT-2007",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111109",
        created_at: mins(115),
        image_url: makeSvgPhotoDataUrl("Whitefield Hope Farm Drain", "#1E1B4B", "#38BDF8"),
        category: "waterlogging",
        description: "Blocked stormwater grate causing stagnant water along service lane.",
        vision_confidence: 0.91,
        latitude: 12.9698,
        longitude: 77.7499,
        address: "ITPL Main Road near Hope Farm Junction, Whitefield, Bengaluru 560066",
        severity_score: 3,
        severity_reason: "Persistent runoff pooling at bus bay.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Drainage and Water Works",
        ticket_id: "TKT-2008",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(115), {
          category: "waterlogging",
          confidence: 0.91,
          address: "ITPL Main Road, Whitefield",
          severity: 3,
          department: "Drainage and Water Works",
          ticketId: "TKT-2008",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111110",
        created_at: mins(142),
        image_url: null,
        category: "waterlogging",
        description: "Corrupted media attachment failed to decode during intake.",
        vision_confidence: 0.21,
        latitude: 12.9592,
        longitude: 77.6974,
        address: "Marathahalli Bridge Service Road, Bengaluru 560037",
        severity_score: 2,
        severity_reason: "Intake error prevented full vision scoring.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Drainage and Water Works",
        ticket_id: null,
        status: "failed",
        needs_review: false,
        workflow_log: [
          { agent: "ATLAS", status: "done", detail: "Ingested Telegram message", timestamp: mins(142) },
          { agent: "VISION", status: "active", detail: "Image decode failed (corrupted media)", timestamp: mins(142) },
          { agent: "SCOUT", status: "waiting", detail: "Skipped after intake failure", timestamp: mins(142) },
          { agent: "SENTINEL", status: "waiting", detail: "Not started", timestamp: mins(142) },
          { agent: "VERITAS", status: "waiting", detail: "Not started", timestamp: mins(142) },
          { agent: "ROUTER", status: "waiting", detail: "Not started", timestamp: mins(142) },
          { agent: "NOVA", status: "done", detail: "Asked citizen to resend photo", timestamp: mins(142) },
        ],
      },
      {
        id: "11111111-1111-4111-8111-111111111111",
        created_at: mins(190),
        image_url: makeSvgPhotoDataUrl("Malleshwaram Green Waste", "#052E16", "#22C55E"),
        category: "garbage",
        description: "Uncollected garden trimmings piled near corner transformer.",
        vision_confidence: 0.9,
        latitude: 13.0035,
        longitude: 77.5710,
        address: "8th Cross Road, Malleshwaram, Bengaluru 560003",
        severity_score: 2,
        severity_reason: "Low obstruction, routine pickup needed.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Solid Waste Management",
        ticket_id: "TKT-2009",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(190), {
          category: "garbage",
          confidence: 0.9,
          address: "8th Cross Road, Malleshwaram",
          severity: 2,
          department: "Solid Waste Management",
          ticketId: "TKT-2009",
          isDuplicate: false,
        }),
      },
      {
        id: "11111111-1111-4111-8111-111111111112",
        created_at: mins(240),
        image_url: null,
        category: "public_assets",
        description: "Bent pedestrian crossing signage post at 4th Block curb.",
        vision_confidence: 0.85,
        latitude: 12.9250,
        longitude: 77.5938,
        address: "11th Main Road, 4th Block, Jayanagar, Bengaluru 560011",
        severity_score: 1,
        severity_reason: "Minor asset wear; no immediate hazard.",
        is_duplicate: false,
        duplicate_of: null,
        department: "Electrical and Public Works",
        ticket_id: "TKT-2010",
        status: "ticketed",
        needs_review: false,
        workflow_log: buildCompletedLog(mins(240), {
          category: "public_assets",
          confidence: 0.85,
          address: "11th Main Road, Jayanagar",
          severity: 1,
          department: "Electrical and Public Works",
          ticketId: "TKT-2010",
          isDuplicate: false,
        }),
      },
    ];

    return sortNewestFirst(rawIssues.map(normalizeIssue));
  }

  const SIMULATED_POOL = [
    {
      category: "road_damage",
      department: "Roads and Infrastructure",
      severity_score: 5,
      severity_reason: "Severe sinkhole widening beside active bus lane.",
      address: "Domlur Flyover Ramp, Old Airport Road, Bengaluru 560071",
      description: "Asphalt cave-in opening near expansion joint at Domlur ramp.",
      latitude: 12.9609,
      longitude: 77.6387,
      vision_confidence: 0.95,
      status: "received",
      needs_review: false,
    },
    {
      category: "waterlogging",
      department: "Drainage and Water Works",
      severity_score: 4,
      severity_reason: "Blocked drain backing up across residential cross street.",
      address: "12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
      description: "Overflowing storm drain flooding curb and parked scooters.",
      latitude: 12.9718,
      longitude: 77.6412,
      vision_confidence: 0.91,
      status: "ticketed",
      needs_review: false,
    },
    {
      category: "garbage",
      department: "Solid Waste Management",
      severity_score: 3,
      severity_reason: "Unclear evening photo requires quick operator confirmation.",
      address: "BTM Layout 2nd Stage 16th Main, Bengaluru 560076",
      description: "Overflowing bin and loose waste bags scattered along sidewalk.",
      latitude: 12.9166,
      longitude: 77.6101,
      vision_confidence: 0.61,
      status: "needs_review",
      needs_review: true,
    },
    {
      category: "public_assets",
      department: "Electrical and Public Works",
      severity_score: 4,
      severity_reason: "Broken traffic signal pole hanging low over crosswalk.",
      address: "Richmond Circle Flyover Base, Bengaluru 560025",
      description: "Pedestrian signal bracket snapped and leaning into lane.",
      latitude: 12.9654,
      longitude: 77.5968,
      vision_confidence: 0.93,
      status: "ticketed",
      needs_review: false,
    },
  ];

  function createSimulatedIncomingReport(seqNumber) {
    const template = SIMULATED_POOL[seqNumber % SIMULATED_POOL.length];
    const nowIso = new Date().toISOString();
    const ticketId = template.status === "received" ? null : `TKT-${2010 + seqNumber + 1}`;
    const id = `99999999-9999-4999-8999-${String(100000000000 + seqNumber)}`;

    const log =
      template.status === "received"
        ? [
            { agent: "ATLAS", status: "done", detail: "Telegram photo received", timestamp: nowIso },
            { agent: "VISION", status: "done", detail: `Classified ${template.category} (${Math.round(template.vision_confidence * 100)}%)`, timestamp: nowIso },
            { agent: "SCOUT", status: "active", detail: "Reverse-geocoding coordinates via Nominatim…", timestamp: nowIso },
            { agent: "SENTINEL", status: "waiting", detail: "Queued for severity scoring", timestamp: nowIso },
            { agent: "VERITAS", status: "waiting", detail: "Queued for spatial dedup", timestamp: nowIso },
            { agent: "ROUTER", status: "waiting", detail: "Waiting on VERITAS", timestamp: nowIso },
            { agent: "NOVA", status: "waiting", detail: "Pending citizen reply", timestamp: nowIso },
          ]
        : buildCompletedLog(nowIso, {
            category: template.category,
            confidence: template.vision_confidence,
            address: template.address,
            severity: template.severity_score,
            department: template.department,
            ticketId: ticketId || "Pending",
            isDuplicate: false,
          });

    if (template.status === "needs_review") {
      log[5] = { agent: "ROUTER", status: "active", detail: "Held in Review Queue", timestamp: nowIso };
      log[6] = { agent: "NOVA", status: "waiting", detail: "Awaiting approval", timestamp: nowIso };
    }

    return normalizeIssue({
      id,
      created_at: nowIso,
      image_url: makeSvgPhotoDataUrl(
        `Live Telegram · ${template.category.replace("_", " ")}`,
        "#0D1118",
        "#38BDF8"
      ),
      category: template.category,
      description: template.description,
      vision_confidence: template.vision_confidence,
      latitude: template.latitude,
      longitude: template.longitude,
      address: template.address,
      severity_score: template.severity_score,
      severity_reason: template.severity_reason,
      is_duplicate: false,
      duplicate_of: null,
      department: template.department,
      ticket_id: ticketId,
      status: template.status,
      needs_review: template.needs_review,
      workflow_log: log,
    });
  }

  function advanceProcessingIssue(issue, seqNumber) {
    if (issue.status !== "received") return issue;
    const nowIso = new Date().toISOString();
    const ticketId = issue.ticket_id || `TKT-${2010 + seqNumber + 1}`;
    return normalizeIssue({
      ...issue,
      ticket_id: ticketId,
      status: "ticketed",
      workflow_log: buildCompletedLog(nowIso, {
        category: issue.category,
        confidence: issue.vision_confidence || 0.9,
        address: issue.address || "Bengaluru",
        severity: issue.severity_score || 3,
        department: issue.department || "General Review",
        ticketId,
        isDuplicate: false,
      }),
    });
  }

  function resolveAiEndpoint(path) {
    const cfg = getConfig();
    const raw = String(cfg.AI_API_URL || cfg.TICKET_API_URL || "http://localhost:8000/tickets").trim();
    try {
      const parsed = new URL(raw);
      return `${parsed.origin}/api/ai${path}`;
    } catch {
      return `http://localhost:8000/api/ai${path}`;
    }
  }

  async function requestAiApi(path, { method = "GET", body = null, operatorToken = "" } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== null) headers["Content-Type"] = "application/json";
    const token = String(operatorToken || "").trim();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(resolveAiEndpoint(path), {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const detail = (data && (data.detail || data.message)) || `HTTP ${res.status} ${res.statusText}`;
      throw new Error(String(detail));
    }
    return data;
  }

  function fetchAiOverview({ operatorToken = "" } = {}) {
    return requestAiApi("/overview", { operatorToken });
  }

  function fetchAiQueue({ status = "all", risk = "all", operatorToken = "" } = {}) {
    const qs = new URLSearchParams();
    if (status && status !== "all") qs.set("status", status);
    if (risk && risk !== "all") qs.set("risk", risk);
    const suffix = qs.toString() ? `/queue?${qs.toString()}` : "/queue";
    return requestAiApi(suffix, { operatorToken });
  }

  function fetchIssueAiAnalyses(issueId, { operatorToken = "" } = {}) {
    return requestAiApi(`/analyses/${encodeURIComponent(issueId)}`, { operatorToken });
  }

  function analyzeIssueWithAi(issueId, { reanalyze = false, operatorToken = "" } = {}) {
    const route = reanalyze ? "reanalyze" : "analyze";
    return requestAiApi(`/${route}/${encodeURIComponent(issueId)}`, {
      method: "POST",
      operatorToken,
    });
  }

  function analyzeBatchWithAi({ limit = 5, includeFailed = true, operatorToken = "" } = {}) {
    return requestAiApi("/analyze-batch", {
      method: "POST",
      body: { limit, include_failed: includeFailed },
      operatorToken,
    });
  }

  function fetchCityAiInsights({ operatorToken = "" } = {}) {
    return requestAiApi("/city-insights", { operatorToken });
  }

  function askAiAssistant(question, { operatorToken = "" } = {}) {
    return requestAiApi("/chat", {
      method: "POST",
      body: { question },
      operatorToken,
    });
  }

  globalScope.CivicData = {
    validateCoordinates,
    hasValidCoordinates,
    normalizeIssue,
    getActiveSupabaseTable: () => activeSupabaseTable,
    deduplicateIssues,
    fetchLiveIssues,
    checkSystemHealth,
    lookupTicketById,
    submitReviewAction,
    fetchTicketDetails,
    updateTicketStatus,
    fetchAiOverview,
    fetchAiQueue,
    fetchIssueAiAnalyses,
    analyzeIssueWithAi,
    analyzeBatchWithAi,
    fetchCityAiInsights,
    askAiAssistant,
    getInitialMockIssues,
    createSimulatedIncomingReport,
    advanceProcessingIssue,
  };
})(window);
