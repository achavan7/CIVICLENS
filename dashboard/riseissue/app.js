/**
 * CIVICLENS Citizen Reporting Portal (/riseissue/app.js)
 *
 * Implements the public citizen journey:
 * Welcome -> Report Issue Form -> Confirmation & Truthful Status Tracker
 * Uses Modern Web Guidance validation (:user-invalid + aria-invalid sync + live announcer).
 */
(function initRiseIssuePortal(globalScope) {
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MIN_IMAGE_BYTES = 100;
  const AUTO_POLL_INTERVAL_MS = 5000;
  const AUTO_POLL_MAX_TICKS = 8;

  const state = {
    view: "welcome",
    theme: "light",
    apiBase: "http://localhost:8000",
    submissionState: "Draft",
    selectedFile: null,
    previewUrl: null,
    idempotencyKey: null,
    currentRecord: null,
    pollTimer: null,
    pollTicks: 0,
  };

  function resolveApiBase() {
    const cfg = globalScope.CIVICLENS_CONFIG || {};
    const rawTicketUrl = String(cfg.TICKET_API_URL || "").trim();
    if (rawTicketUrl) {
      try {
        return new URL(rawTicketUrl, globalScope.location.origin).origin;
      } catch {
        // Fallback below
      }
    }
    if (globalScope.location.hostname === "localhost" || globalScope.location.hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }
    return globalScope.location.origin;
  }

  // ── Elements ──
  const welcomeScreen = document.getElementById("welcome-screen");
  const reportFormScreen = document.getElementById("report-form-screen");
  const confirmationScreen = document.getElementById("confirmation-screen");

  const gatewayStatusPill = document.getElementById("gateway-status-pill");
  const themeBtn = document.getElementById("portal-theme-btn");
  const startReportBtn = document.getElementById("start-report-btn");
  const toggleLookupBtn = document.getElementById("toggle-lookup-btn");
  const lookupPanel = document.getElementById("lookup-panel");
  const lookupForm = document.getElementById("lookup-form");
  const lookupRefInput = document.getElementById("lookup-ref-input");
  const lookupFeedback = document.getElementById("lookup-feedback");

  const backWelcomeBtn = document.getElementById("back-welcome-btn");
  const formHeading = document.getElementById("form-heading");
  const formStatePill = document.getElementById("form-state-pill");
  const formErrorSummary = document.getElementById("form-error-summary");
  const submitErrorBanner = document.getElementById("submit-error-banner");
  const reportForm = document.getElementById("issue-report-form");
  const submitBtn = document.getElementById("submit-report-btn");

  const citizenNameInput = document.getElementById("citizen-name");
  const categoryFieldset = document.querySelector(".category-fieldset");
  const categoryRadios = Array.from(document.querySelectorAll('input[name="category"]'));
  const addressInput = document.getElementById("issue-address");
  const cityInput = document.getElementById("issue-city");
  const pinInput = document.getElementById("issue-pin");
  const descInput = document.getElementById("issue-description");
  const descCharCount = document.getElementById("desc-char-count");
  const consentCheckbox = document.getElementById("privacy-consent");

  const detectGpsBtn = document.getElementById("detect-gps-btn");
  const clearGpsBtn = document.getElementById("clear-gps-btn");
  const gpsStatusText = document.getElementById("gps-status-text");
  const gpsLatInput = document.getElementById("gps-lat");
  const gpsLngInput = document.getElementById("gps-lng");
  const gpsAccInput = document.getElementById("gps-acc");

  const photoInput = document.getElementById("issue-photo");
  const photoDropzone = document.getElementById("photo-dropzone");
  const photoEmptyPrompt = document.getElementById("photo-empty-prompt");
  const photoPreviewCard = document.getElementById("photo-preview-card");
  const photoPreviewImg = document.getElementById("photo-preview-img");
  const photoFileName = document.getElementById("photo-file-name");
  const photoFileSize = document.getElementById("photo-file-size");
  const choosePhotoBtn = document.getElementById("choose-photo-btn");
  const replacePhotoBtn = document.getElementById("replace-photo-btn");
  const removePhotoBtn = document.getElementById("remove-photo-btn");
  const photoErrorEl = document.getElementById("issue-photo-error");

  const confirmHeading = document.getElementById("confirm-heading");
  const confirmStateBadge = document.getElementById("confirm-state-badge");
  const confirmRefId = document.getElementById("confirm-ref-id");
  const copyRefBtn = document.getElementById("copy-ref-btn");
  const copyRefFeedback = document.getElementById("copy-ref-feedback");
  const confirmStatusBanner = document.getElementById("confirm-status-banner");
  const confirmStepper = document.getElementById("confirm-stepper");
  const linkIntakeVal = document.getElementById("link-intake-val");
  const linkIntakeMeta = document.getElementById("link-intake-meta");
  const linkTgVal = document.getElementById("link-tg-val");
  const linkTgMeta = document.getElementById("link-tg-meta");
  const linkN8nVal = document.getElementById("link-n8n-val");
  const linkN8nMeta = document.getElementById("link-n8n-meta");
  const linkTicketVal = document.getElementById("link-ticket-val");
  const linkTicketMeta = document.getElementById("link-ticket-meta");
  const confirmCategorySummary = document.getElementById("confirm-category-summary");
  const confirmLocationSummary = document.getElementById("confirm-location-summary");
  const confirmEventsList = document.getElementById("confirm-events-list");
  const retryDispatchBtn = document.getElementById("retry-dispatch-btn");
  const refreshStatusBtn = document.getElementById("refresh-status-btn");
  const reportAnotherBtn = document.getElementById("report-another-btn");

  // ── Accessible Error Announcer (Modern Web Guidance) ──
  const liveAnnouncer = document.createElement("div");
  liveAnnouncer.setAttribute("aria-live", "polite");
  liveAnnouncer.className = "visually-hidden";
  document.body.append(liveAnnouncer);
  let announceTimer = null;
  let announcedField = null;

  const flaggedFields = new WeakSet();
  const announcedFields = new WeakSet();

  function linkError(el, shown) {
    const errorId = el?.dataset?.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  }

  function announceFieldError(el) {
    const errEl = el?.dataset?.error ? document.getElementById(el.dataset.error) : null;
    if (!errEl) return;
    const labelText = el.labels?.[0]?.textContent?.replace(/\*/g, "").trim() || el.name || "Field";
    clearTimeout(announceTimer);
    liveAnnouncer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      liveAnnouncer.textContent = `${labelText}: ${errEl.textContent.trim()}`;
    }, 350);
  }

  function syncAria(el, announce = false) {
    if (!el || !el.matches?.("input, select, textarea")) return;
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const invalid = supportsUserInvalid ? el.matches(":user-invalid") : !el.validity.valid;
    if (invalid) {
      if (!supportsUserInvalid) el.classList.add("user-invalid-fallback");
      if (announce && !announcedFields.has(el)) {
        announceFieldError(el);
        announcedFields.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flaggedFields.add(el);
      el.closest(".field-group")?.classList.add("has-custom-error");
    } else if (flaggedFields.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.classList.remove("user-invalid-fallback");
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flaggedFields.delete(el);
      announcedFields.delete(el);
      el.closest(".field-group")?.classList.remove("has-custom-error");
      if (announcedField === el) {
        clearTimeout(announceTimer);
        liveAnnouncer.textContent = "";
      }
    }
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatUtcLocal(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return String(iso);
    }
  }

  function makeIdempotencyKey() {
    if (globalScope.crypto?.randomUUID) {
      return `rise-${globalScope.crypto.randomUUID()}`;
    }
    return `rise-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function stopAutoPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
    state.pollTicks = 0;
  }

  function showScreen(screenName) {
    state.view = screenName;
    welcomeScreen.hidden = screenName !== "welcome";
    reportFormScreen.hidden = screenName !== "form";
    confirmationScreen.hidden = screenName !== "confirm";

    if (screenName !== "confirm") {
      stopAutoPolling();
    }
    if (screenName === "form") {
      formHeading.focus({ preventScroll: false });
    } else if (screenName === "confirm") {
      confirmHeading.focus({ preventScroll: false });
    }
    globalScope.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setFormSubmissionState(nextState) {
    state.submissionState = nextState;
    formStatePill.textContent = `State: ${nextState}`;
    formStatePill.className = `state-badge state-${nextState.toLowerCase()}`;
  }

  function applyTheme(nextTheme) {
    state.theme = nextTheme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    const isDark = state.theme === "dark";
    themeBtn.setAttribute("aria-pressed", String(isDark));
    themeBtn.textContent = isDark ? "Light mode" : "Dark mode";
    themeBtn.setAttribute("aria-label", isDark ? "Switch to light glass theme" : "Switch to dark glass theme");
  }

  // ── Gateway Health Probe ──
  async function checkGatewayHealth() {
    try {
      const res = await fetch(`${state.apiBase}/api/riseissue/health`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const readyChannels = [];
      if (data.telegram_bot_configured && data.telegram_chat_configured) readyChannels.push("Telegram");
      if (data.n8n_intake_configured) readyChannels.push("n8n");
      if (data.supabase_configured) readyChannels.push("Supabase");

      if (readyChannels.length >= 2) {
        gatewayStatusPill.textContent = `Intake Ready (${readyChannels.join(" · ")})`;
        gatewayStatusPill.className = "status-pill is-ready";
      } else {
        gatewayStatusPill.textContent = "Backend Intake Online";
        gatewayStatusPill.className = "status-pill is-partial";
      }
    } catch {
      gatewayStatusPill.textContent = "Intake API Offline";
      gatewayStatusPill.className = "status-pill is-offline";
    }
  }

  // ── Magic-Byte Client Photo Validation ──
  async function inspectImageFile(file) {
    if (!file) return { valid: false, reason: "Please choose an issue photograph." };
    if (file.size < MIN_IMAGE_BYTES) {
      return { valid: false, reason: "Selected file is too small or empty to be a valid image." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { valid: false, reason: "Photograph must be 5 MB or smaller." };
    }
    try {
      const slice = await file.slice(0, 12).arrayBuffer();
      const bytes = new Uint8Array(slice);
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isPng =
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a;
      const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
      const isWebp =
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;
      if (!isJpeg && !isPng && !isGif && !isWebp) {
        return { valid: false, reason: "File content is not a valid JPG, PNG, WEBP, or GIF image." };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: "Could not read selected file." };
    }
  }

  function clearPhotoSelection({ clearError = false } = {}) {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
    state.selectedFile = null;
    photoInput.value = "";
    photoPreviewImg.removeAttribute("src");
    photoPreviewCard.hidden = true;
    photoEmptyPrompt.hidden = false;
    if (clearError) {
      photoInput.setCustomValidity("");
      photoErrorEl.textContent = "Please attach a valid JPG, PNG, WEBP, or GIF photograph (max 5 MB).";
      syncAria(photoInput, false);
    }
  }

  async function handleSelectedPhoto(file) {
    const check = await inspectImageFile(file);
    if (!check.valid) {
      clearPhotoSelection({ clearError: false });
      photoInput.setCustomValidity(check.reason);
      photoErrorEl.textContent = check.reason;
      photoInput.closest(".field-group")?.classList.add("has-custom-error");
      syncAria(photoInput, true);
      return;
    }

    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
    }
    state.selectedFile = file;
    state.previewUrl = URL.createObjectURL(file);
    photoPreviewImg.src = state.previewUrl;
    photoFileName.textContent = file.name || "issue-photo.jpg";
    photoFileSize.textContent = formatBytes(file.size);
    photoEmptyPrompt.hidden = true;
    photoPreviewCard.hidden = false;

    photoInput.setCustomValidity("");
    photoInput.classList.remove("user-invalid-fallback");
    photoInput.closest(".field-group")?.classList.remove("has-custom-error");
    syncAria(photoInput, false);
  }

  // ── GPS Handling ──
  function clearGps() {
    gpsLatInput.value = "";
    gpsLngInput.value = "";
    gpsAccInput.value = "";
    gpsStatusText.textContent = "Not attached. Share GPS only if you are near the issue location.";
    clearGpsBtn.hidden = true;
  }

  function requestGpsLocation() {
    if (!navigator.geolocation) {
      gpsStatusText.textContent = "GPS geolocation is unavailable in this browser. Your typed address will be used.";
      return;
    }
    detectGpsBtn.disabled = true;
    gpsStatusText.textContent = "Requesting browser location permission…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        detectGpsBtn.disabled = false;
        const { latitude, longitude, accuracy } = pos.coords;
        gpsLatInput.value = latitude.toFixed(6);
        gpsLngInput.value = longitude.toFixed(6);
        gpsAccInput.value = Number.isFinite(accuracy) ? String(Math.round(accuracy)) : "";
        const accLabel = Number.isFinite(accuracy) ? ` · ±${Math.round(accuracy)}m` : "";
        gpsStatusText.textContent = `Attached: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}${accLabel}`;
        clearGpsBtn.hidden = false;
      },
      (err) => {
        detectGpsBtn.disabled = false;
        if (err.code === err.PERMISSION_DENIED) {
          gpsStatusText.textContent = "Location permission declined. Your typed address & PIN code are sufficient.";
        } else {
          gpsStatusText.textContent = "Could not acquire GPS fix. Your typed address & PIN code will be used.";
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  // ── Validation Helpers ──
  function validateCategorySelection() {
    const selected = categoryRadios.some((r) => r.checked);
    categoryFieldset.classList.toggle("has-error", !selected);
    return selected;
  }

  function validateEntireForm() {
    const invalidControls = [];
    const textControls = [citizenNameInput, addressInput, cityInput, pinInput, descInput, consentCheckbox];

    const catOk = validateCategorySelection();
    if (!catOk && categoryRadios[0]) {
      invalidControls.push({ el: categoryRadios[0], message: "Select one issue category." });
    }

    for (const el of textControls) {
      el.setCustomValidity("");
      if (el !== consentCheckbox && typeof el.value === "string") {
        const trimmed = el.value.trim();
        const minLen = Number(el.getAttribute("minlength") || 0);
        if (!trimmed) {
          el.setCustomValidity("This field is required.");
        } else if (minLen && trimmed.length < minLen) {
          el.setCustomValidity(`Enter at least ${minLen} characters.`);
        }
      }
      if (!el.checkValidity()) {
        el.classList.add("user-invalid-fallback");
        syncAria(el, false);
        const errEl = document.getElementById(el.dataset.error || "");
        invalidControls.push({ el, message: errEl?.textContent?.trim() || "Check this field." });
      } else {
        syncAria(el, false);
      }
    }

    if (!state.selectedFile) {
      photoInput.setCustomValidity("Please attach an issue photograph.");
      photoErrorEl.textContent = "Please attach a valid JPG, PNG, WEBP, or GIF photograph (max 5 MB).";
      photoInput.closest(".field-group")?.classList.add("has-custom-error");
      syncAria(photoInput, false);
      invalidControls.push({ el: choosePhotoBtn, message: photoErrorEl.textContent });
    } else {
      photoInput.setCustomValidity("");
      photoInput.closest(".field-group")?.classList.remove("has-custom-error");
      syncAria(photoInput, false);
    }

    if (invalidControls.length > 0) {
      formErrorSummary.innerHTML = "";
      const heading = document.createElement("strong");
      heading.textContent = `Please review ${invalidControls.length} field(s) before submitting:`;
      const list = document.createElement("ul");
      list.style.margin = "0.45rem 0 0";
      list.style.paddingLeft = "1.2rem";
      for (const item of invalidControls) {
        const li = document.createElement("li");
        li.textContent = item.message;
        list.append(li);
      }
      formErrorSummary.append(heading, list);
      formErrorSummary.hidden = false;
      invalidControls[0].el.focus();
      return false;
    }

    formErrorSummary.hidden = true;
    return true;
  }

  // ── Confirmation Rendering ──
  function renderStepper(currentState) {
    const order = ["Draft", "Submitting", "Received", "Processing", "Completed"];
    const items = Array.from(confirmStepper.querySelectorAll(".step-item"));
    const isFailed = currentState === "Failed";
    const activeIndex = isFailed ? 3 : Math.max(2, order.indexOf(currentState));

    items.forEach((li, idx) => {
      li.className = "step-item";
      if (isFailed && idx === 3) {
        li.textContent = "Failed (Retry Ready)";
        li.classList.add("is-failed");
        return;
      }
      if (idx === 3) li.textContent = "Processing";
      if (idx < activeIndex) {
        li.classList.add("is-done");
      } else if (idx === activeIndex) {
        li.classList.add(currentState === "Completed" ? "is-done" : "is-current");
      }
    });
  }

  function formatChannelStatus(rawStatus, idValue, errorValue, kind) {
    if (rawStatus === "backend_mediated") {
      return {
        label: "Backend AI Intake",
        meta: "Processed via Gemini AI & Supabase fallback (n8n webhook unset)",
      };
    }
    if (rawStatus === "sent" || rawStatus === "dispatched" || rawStatus === "completed") {
      const label = rawStatus === "sent" ? "Forwarded" : rawStatus === "completed" ? "Completed" : "Dispatched";
      const meta = idValue ? `${kind === "tg" ? "Message #" : "Execution "}${idValue}` : "Accepted by upstream endpoint";
      return { label, meta };
    }
    if (rawStatus === "failed") {
      return { label: "Delivery Failed", meta: errorValue || "Upstream request failed" };
    }
    if (rawStatus === "unconfigured") {
      return { label: "Not Configured", meta: errorValue || "Destination not set on backend" };
    }
    return { label: "Pending", meta: "Queued" };
  }

  function renderConfirmation(record) {
    state.currentRecord = record;
    confirmRefId.textContent = record.reference_id || "CIVIC-WEB-UNKNOWN";

    const st = record.submission_state || "Received";
    confirmStateBadge.textContent = st;
    confirmStateBadge.className = `state-badge state-${st.toLowerCase()}`;

    confirmHeading.textContent =
      st === "Completed"
        ? "Report Processed & Linked"
        : st === "Processing"
          ? "Report Received & Forwarded"
          : st === "Failed"
            ? "Report Saved — Retry Required"
            : "Report Received";

    confirmStatusBanner.textContent = record.status_detail || "Report state recorded by backend.";
    confirmStatusBanner.className = `alert-banner is-${st.toLowerCase()}`;

    renderStepper(st);

    linkIntakeVal.textContent = "Received";
    linkIntakeMeta.textContent = `Issued ${formatUtcLocal(record.created_at)}`;

    const tgInfo = formatChannelStatus(record.telegram_status, record.telegram_message_id, record.telegram_error, "tg");
    linkTgVal.textContent = tgInfo.label;
    linkTgMeta.textContent = tgInfo.meta;

    const n8nInfo = formatChannelStatus(record.n8n_status, record.n8n_execution_id, record.n8n_error, "n8n");
    linkN8nVal.textContent = n8nInfo.label;
    linkN8nMeta.textContent = n8nInfo.meta;

    if (record.ticket_id || record.supabase_report_id) {
      linkTicketVal.textContent = record.ticket_id ? `Ticket ${record.ticket_id}` : `Report ${record.supabase_report_id}`;
      const dept = record.assigned_department ? `Dept: ${record.assigned_department}` : "Recorded in Supabase";
      const risk = record.risk_level ? ` · Risk: ${record.risk_level}` : "";
      linkTicketMeta.textContent = `${dept}${risk}`;
    } else {
      linkTicketVal.textContent = "Awaiting Processing";
      linkTicketMeta.textContent =
        st === "Failed"
          ? "Not yet routed to Supabase — retry forwarding below."
          : "No verified ticket yet; updates automatically once workflow finishes.";
    }

    confirmCategorySummary.textContent = record.category_label || record.category || "—";
    confirmLocationSummary.textContent = record.location_summary || "—";

    confirmEventsList.innerHTML = "";
    const events = Array.isArray(record.events) ? record.events : [];
    for (const ev of events) {
      const li = document.createElement("li");
      li.textContent = `[${ev.stage}] ${ev.message} (${formatUtcLocal(ev.created_at)})`;
      confirmEventsList.append(li);
    }

    retryDispatchBtn.hidden = !record.can_retry;
    retryDispatchBtn.disabled = false;
    retryDispatchBtn.textContent = record.retry_count > 0 ? "Retry Forwarding Again" : "Retry Forwarding";

    if (st === "Processing" && !state.pollTimer) {
      state.pollTicks = 0;
      state.pollTimer = setInterval(async () => {
        state.pollTicks += 1;
        if (state.pollTicks > AUTO_POLL_MAX_TICKS) {
          stopAutoPolling();
          return;
        }
        await refreshReferenceStatus(record.reference_id, { silent: true });
      }, AUTO_POLL_INTERVAL_MS);
    } else if (st !== "Processing") {
      stopAutoPolling();
    }
  }

  async function refreshReferenceStatus(referenceId, { silent = false } = {}) {
    if (!referenceId) return;
    if (!silent) refreshStatusBtn.disabled = true;
    try {
      const res = await fetch(`${state.apiBase}/api/riseissue/submissions/${encodeURIComponent(referenceId)}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const record = await res.json();
      renderConfirmation(record);
    } catch {
      if (!silent) {
        confirmStatusBanner.textContent = "Could not refresh status right now. Your reference number remains saved.";
        confirmStatusBanner.className = "alert-banner alert-error";
      }
    } finally {
      if (!silent) refreshStatusBtn.disabled = false;
    }
  }

  async function retryForwarding() {
    const refId = state.currentRecord?.reference_id;
    if (!refId) return;
    retryDispatchBtn.disabled = true;
    retryDispatchBtn.textContent = "Retrying…";
    try {
      const res = await fetch(`${state.apiBase}/api/riseissue/submissions/${encodeURIComponent(refId)}/retry`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.detail || `Retry failed (HTTP ${res.status})`);
      renderConfirmation(body);
    } catch (err) {
      retryDispatchBtn.disabled = false;
      retryDispatchBtn.textContent = "Retry Forwarding";
      confirmStatusBanner.textContent = err.message || "Retry request failed. Please try again shortly.";
      confirmStatusBanner.className = "alert-banner alert-error";
    }
  }

  // ── Form Submission ──
  async function handleFormSubmit(event) {
    event.preventDefault();
    submitErrorBanner.hidden = true;

    if (!validateEntireForm()) {
      return;
    }

    if (!state.idempotencyKey) {
      state.idempotencyKey = makeIdempotencyKey();
    }

    setFormSubmissionState("Submitting");
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting Report…";

    try {
      const fd = new FormData(reportForm);
      // Ensure selected file object (especially when dropped via drag-and-drop) is sent
      fd.set("photo", state.selectedFile, state.selectedFile.name || "issue-photo.jpg");

      const res = await fetch(`${state.apiBase}/api/riseissue/submissions`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Idempotency-Key": state.idempotencyKey,
        },
        body: fd,
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.detail || `Server returned HTTP ${res.status}`);
      }

      setFormSubmissionState(body.submission_state || "Received");
      renderConfirmation(body);
      showScreen("confirm");
    } catch (err) {
      setFormSubmissionState("Draft");
      submitErrorBanner.textContent =
        err.message || "Unable to reach the CIVICLENS intake backend. Your form draft is preserved.";
      submitErrorBanner.hidden = false;
      submitErrorBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Civic Report";
    }
  }

  function resetDraftForm() {
    stopAutoPolling();
    reportForm.reset();
    clearPhotoSelection({ clearError: true });
    clearGps();
    descCharCount.textContent = "0 / 1500";
    formErrorSummary.hidden = true;
    submitErrorBanner.hidden = true;
    categoryFieldset.classList.remove("has-error");
    state.idempotencyKey = makeIdempotencyKey();
    setFormSubmissionState("Draft");
    reportForm.querySelectorAll("input, textarea").forEach((el) => {
      if (el.type === "hidden" || el.id === "hp-website") return;
      el.setCustomValidity("");
      el.classList.remove("user-invalid-fallback");
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      el.closest(".field-group")?.classList.remove("has-custom-error");
    });
  }

  // ── Event Wiring ──
  function bindEvents() {
    themeBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    startReportBtn.addEventListener("click", () => {
      if (!state.idempotencyKey) state.idempotencyKey = makeIdempotencyKey();
      setFormSubmissionState("Draft");
      showScreen("form");
    });

    backWelcomeBtn.addEventListener("click", () => {
      showScreen("welcome");
    });

    toggleLookupBtn.addEventListener("click", () => {
      const opening = lookupPanel.hidden;
      lookupPanel.hidden = !opening;
      toggleLookupBtn.setAttribute("aria-expanded", String(opening));
      if (opening) {
        lookupRefInput.focus();
      }
    });

    lookupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      lookupFeedback.hidden = true;
      const ref = lookupRefInput.value.trim().toUpperCase();
      if (ref.length < 6) {
        lookupRefInput.classList.add("user-invalid-fallback");
        syncAria(lookupRefInput, true);
        lookupRefInput.focus();
        return;
      }
      try {
        const res = await fetch(`${state.apiBase}/api/riseissue/submissions/${encodeURIComponent(ref)}`, {
          headers: { Accept: "application/json" },
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.detail || `Reference ${ref} was not found.`);
        renderConfirmation(body);
        showScreen("confirm");
      } catch (err) {
        lookupFeedback.textContent = err.message || "Could not look up that reference ID.";
        lookupFeedback.hidden = false;
      }
    });

    // Live aria-invalid synchronization per Modern Web Guidance
    reportForm.querySelectorAll("input, textarea").forEach((el) => {
      if (el.type === "hidden" || el.id === "hp-website") return;
      if (!el.hasAttribute("aria-invalid")) el.setAttribute("aria-invalid", "false");
    });

    reportForm.addEventListener("blur", (e) => syncAria(e.target, true), true);
    reportForm.addEventListener("input", (e) => {
      if (e.target === descInput) {
        descCharCount.textContent = `${descInput.value.length} / 1500`;
      }
      if (!formErrorSummary.hidden) {
        formErrorSummary.hidden = true;
      }
      if (e.target.hasAttribute("aria-invalid")) {
        e.target.setCustomValidity("");
        syncAria(e.target, false);
      }
    });
    reportForm.addEventListener("change", (e) => {
      if (!formErrorSummary.hidden) {
        formErrorSummary.hidden = true;
      }
      if (e.target.name === "category") {
        validateCategorySelection();
      }
      syncAria(e.target, true);
    });

    detectGpsBtn.addEventListener("click", requestGpsLocation);
    clearGpsBtn.addEventListener("click", clearGps);

    choosePhotoBtn.addEventListener("click", () => photoInput.click());
    replacePhotoBtn.addEventListener("click", () => photoInput.click());
    removePhotoBtn.addEventListener("click", () => clearPhotoSelection({ clearError: true }));

    photoInput.addEventListener("change", () => {
      const file = photoInput.files?.[0];
      if (file) handleSelectedPhoto(file);
    });

    photoDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      photoDropzone.classList.add("is-dragover");
    });
    photoDropzone.addEventListener("dragleave", () => {
      photoDropzone.classList.remove("is-dragover");
    });
    photoDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      photoDropzone.classList.remove("is-dragover");
      const file = e.dataTransfer?.files?.[0];
      if (file) handleSelectedPhoto(file);
    });

    reportForm.addEventListener("submit", handleFormSubmit);

    copyRefBtn.addEventListener("click", async () => {
      const text = confirmRefId.textContent.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        copyRefBtn.textContent = "Copied!";
        copyRefFeedback.textContent = `Reference ${text} copied to clipboard.`;
      } catch {
        copyRefBtn.textContent = "Copy manually";
      }
      setTimeout(() => {
        copyRefBtn.textContent = "Copy Reference";
      }, 1800);
    });

    retryDispatchBtn.addEventListener("click", retryForwarding);
    refreshStatusBtn.addEventListener("click", () => {
      if (state.currentRecord?.reference_id) {
        refreshReferenceStatus(state.currentRecord.reference_id);
      }
    });

    reportAnotherBtn.addEventListener("click", () => {
      resetDraftForm();
      showScreen("form");
    });
  }

  function bootstrap() {
    state.apiBase = resolveApiBase();
    const prefersDark = globalScope.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
    applyTheme(prefersDark ? "dark" : "light");
    bindEvents();
    checkGatewayHealth();

    const params = new URLSearchParams(globalScope.location.search);
    const refParam = (params.get("ref") || "").trim().toUpperCase();
    if (refParam) {
      refreshReferenceStatus(refParam).then(() => {
        if (state.currentRecord) showScreen("confirm");
      });
    }
  }

  bootstrap();
})(window);
