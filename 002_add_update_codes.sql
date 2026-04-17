-- ============================================================
-- LTB Pulse v2 — Update codes, email, LTB file number
-- Run this in Supabase SQL Editor AFTER 001_ltb_schema.sql
-- ============================================================

-- Unique code given to each submitter so they can update later (e.g. LTB-R4KTX2)
alter table ltb_submissions
  add column if not exists update_code text unique;

-- Optional email — stored privately, never shown publicly
alter table ltb_submissions
  add column if not exists email text;

-- Optional LTB file number — used to cross-reference landlord + tenant submissions
alter table ltb_submissions
  add column if not exists ltb_file_number text;

-- Index for fast code lookups
create index if not exists ltb_submissions_update_code_idx on ltb_submissions (update_code);

-- Index for cross-reference lookups
create index if not exists ltb_submissions_file_number_idx on ltb_submissions (ltb_file_number);
