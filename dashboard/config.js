/**
 * CIVICLENS Dashboard Runtime Configuration.
 *
 * Never store service keys or private credentials in this file — it is served
 * publicly to browsers by nginx.
 */
window.CIVICLENS_CONFIG = {
  // Primary live source (FastAPI ticket-api)
  TICKET_API_URL: "http://localhost:8000/tickets",

  // Optional Supabase public REST endpoint + anon key (leave empty to use TICKET_API_URL)
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  // n8n Review Queue webhook URL: POST { issue_id, action, category }
  // Leave empty to keep Review Queue action buttons disabled with tooltip "Connect review webhook"
  REVIEW_WEBHOOK_URL: "",

  // Polling and mock-mode timings
  POLL_INTERVAL_MS: 10000,
  MOCK_ARRIVAL_INTERVAL_MS: 20000,
};
