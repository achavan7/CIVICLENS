-- CIVICLENS Supabase / PostgreSQL Schema

create table if not exists public.issues (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz default now(),
    chat_id bigint not null,
    image_url text,
    category text,
    description text,
    vision_confidence numeric,
    latitude double precision,
    longitude double precision,
    address text,
    severity_score int,
    severity_reason text,
    is_duplicate boolean default false,
    duplicate_of uuid,
    department text,
    ticket_id text,
    status text default 'received',
    needs_review boolean default false,
    workflow_log jsonb default '[]'::jsonb
);

create table if not exists public.pending_submissions (
    chat_id bigint primary key,
    photo_file_id text not null,
    created_at timestamptz default now()
);

create index if not exists idx_issues_category_created_at
    on public.issues (category, created_at desc);

create or replace function public.find_similar_issues(
    p_category text,
    p_lat double precision,
    p_lng double precision,
    p_radius_m int default 75
)
returns setof public.issues
language sql
stable
set search_path = public
as $$
    select i.*
    from public.issues as i
    where i.category = p_category
      and coalesce(i.is_duplicate, false) = false
      and i.created_at >= now() - interval '7 days'
      and i.latitude is not null
      and i.longitude is not null
      and (
          2 * 6371000.0 * asin(
              sqrt(
                  least(
                      1.0,
                      power(sin(radians(i.latitude - p_lat) / 2.0), 2)
                      + cos(radians(p_lat))
                      * cos(radians(i.latitude))
                      * power(sin(radians(i.longitude - p_lng) / 2.0), 2)
                  )
              )
          )
      ) <= p_radius_m
    order by i.created_at desc
    limit 5;
$$;
