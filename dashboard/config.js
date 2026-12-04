/**
 * CIVICLENS Dashboard Runtime Configuration.
 *
 * Never store service keys or private credentials in this file — it is served
 * publicly to browsers by nginx.
 */
window.CIVICLENS_CONFIG = {
  // Primary live source (FastAPI ticket-api)
  TICKET_API_URL: "http://localhost:8000/tickets",

  // Optional Supabase public REST endpoint + publishable/anon key (leave SUPABASE_ANON_KEY empty to use TICKET_API_URL)
  // SECURITY: Use ONLY a Publishable (sb_publishable_...) or Anon public key, NEVER sb_secret_... or service_role
  SUPABASE_URL: "https://aqnienbpprzqxpmbqepf.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_ZIL3wIDlmoe07lhH4lugNg_HvvwofAN",

  // n8n Review Queue webhook URL: POST { issue_id, action, category }
  // Leave empty to keep Review Queue action buttons disabled with tooltip "Connect review webhook"
  REVIEW_WEBHOOK_URL: "",

  // Polling and mock-mode timings
  POLL_INTERVAL_MS: 10000,
  MOCK_ARRIVAL_INTERVAL_MS: 20000,
};
