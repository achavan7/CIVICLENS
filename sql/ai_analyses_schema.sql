-- CIVICLENS — Additive AI Intelligence Storage Schema
-- Non-destructive migration: leaves existing civic_reports / issues tables untouched.

create table if not exists public.issue_ai_analyses (
    id uuid primary key default gen_random_uuid(),
    issue_id text not null,
    analysis_version int not null default 1,
    incident_fingerprint text not null default '',
    model_name text not null,
    incident_summary text,
    problem_identification text,
    root_cause_hypothesis text,
    impact_assessment text,
    public_safety_risk text,
    recommended_priority text,
    recommended_department text,
    recommended_actions jsonb not null default '[]'::jsonb,
    estimated_urgency text,
    affected_area_description text,
    missing_information jsonb not null default '[]'::jsonb,
    image_observations text,
    image_supports_description text,
    confidence_score numeric,
    has_conflict boolean not null default false,
    conflict_summary text,
    analysis_timestamp timestamptz not null default now(),
    analysis_status text not null default 'Pending',
    error_message text
);

create index if not exists idx_ai_analyses_issue_ver
    on public.issue_ai_analyses (issue_id, analysis_version desc);

create index if not exists idx_ai_analyses_status
    on public.issue_ai_analyses (analysis_status, analysis_timestamp desc);

create table if not exists public.ai_operator_audit_log (
    id uuid primary key default gen_random_uuid(),
    issue_id text not null,
    analysis_id uuid references public.issue_ai_analyses(id) on delete set null,
    action_type text not null,
    notes text,
    created_at timestamptz not null default now()
);

create index if not exists idx_ai_audit_issue_created
    on public.ai_operator_audit_log (issue_id, created_at desc);

-- Strict RLS protection: only authenticated/service roles access AI analysis storage by default.
alter table public.issue_ai_analyses enable row level security;
alter table public.ai_operator_audit_log enable row level security;

create policy "Authenticated operators read AI analyses"
    on public.issue_ai_analyses
    for select
    to authenticated
    using (true);

create policy "Authenticated operators read AI audit log"
    on public.ai_operator_audit_log
    for select
    to authenticated
    using (true);
