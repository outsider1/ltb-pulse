-- ============================================================
-- LTB Pulse — Crowdsourced LTB Hearing Wait Times
-- ============================================================

create table if not exists ltb_submissions (
  id               uuid primary key default uuid_generate_v4(),
  role             text not null check (role in ('landlord', 'tenant')),
  application_type text not null,
  region           text not null,
  filed_date       date not null,
  status           text not null check (status in ('waiting', 'scheduled', 'resolved')),
  hearing_date     date,
  hearing_format   text check (hearing_format in ('video', 'phone', 'in-person')),
  outcome          text check (outcome in ('in-favor', 'against', 'settled')),
  created_at       timestamptz default now()
);

-- Public read access — anyone can view submissions
alter table ltb_submissions enable row level security;

create policy "public read ltb submissions" on ltb_submissions
  for select using (true);

-- Inserts go through the API route using the service role key.
-- No anon insert policy is needed — the API handles rate limiting and validation.

-- Index for common query patterns
create index if not exists ltb_submissions_role_idx      on ltb_submissions (role);
create index if not exists ltb_submissions_app_type_idx  on ltb_submissions (application_type);
create index if not exists ltb_submissions_region_idx    on ltb_submissions (region);
create index if not exists ltb_submissions_created_at_idx on ltb_submissions (created_at desc);
