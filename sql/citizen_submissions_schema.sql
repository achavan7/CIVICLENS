-- CIVICLENS — Citizen Reporting Portal Linkage Schema (/riseissue)
-- Non-destructive additive migration: preserves existing civic_reports / issues tables.
-- Keeps private citizen submission metadata separate from public dashboard reads.

create table if not exists public.citizen_submissions (
    reference_id text primary key,
    submission_state text not null default 'Received',
    status_detail text,
    category text not null,
    category_label text not null,
    city text not null,
    pin_code text not null,
    address text not null,
    description text not null,
    latitude double precision,
    longitude double precision,
    submission_fingerprint text not null,
    telegram_status text not null default 'pending',
    telegram_message_id text,
    telegram_error text,
    n8n_status text not null default 'pending',
    n8n_execution_id text,
    n8n_error text,
    supabase_report_id text,
    ticket_id text,
    assigned_department text,
    risk_level text,
    retry_count int not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    last_attempt_at timestamptz
);

create index if not exists idx_citizen_submissions_state
    on public.citizen_submissions (submission_state, updated_at desc);

create index if not exists idx_citizen_submissions_report_id
    on public.citizen_submissions (supabase_report_id);

create table if not exists public.citizen_submission_events (
    id uuid primary key default gen_random_uuid(),
    reference_id text not null references public.citizen_submissions(reference_id) on delete cascade,
    state text not null,
    stage text not null,
    message text not null,
    created_at timestamptz not null default now()
);

create index if not exists idx_citizen_events_ref_created
    on public.citizen_submission_events (reference_id, created_at desc);

-- Strict privacy protection: public anonymous browsers CANNOT browse or list citizen_submissions.
alter table public.citizen_submissions enable row level security;
alter table public.citizen_submission_events enable row level security;

create policy "Authenticated operators read citizen submission links"
    on public.citizen_submissions
    for select
    to authenticated
    using (true);

create policy "Authenticated operators read citizen submission events"
    on public.citizen_submission_events
    for select
    to authenticated
    using (true);
