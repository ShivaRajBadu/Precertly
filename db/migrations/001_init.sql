-- Precertly initial schema.
-- Columns ending in _enc hold PHI encrypted by the application (AES-256-GCM, see src/lib/crypto.ts).

create extension if not exists pgcrypto;

create table practices (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null default 'orthopedics',
  state text,
  npi text,
  plan text not null default 'trial' check (plan in ('trial', 'check', 'practice', 'managed', 'canceled')),
  provider_seats int not null default 1,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  trial_ends_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);

create table users (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references practices(id) on delete cascade,
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('owner', 'manager', 'coordinator', 'clinician')),
  can_sign boolean not null default false,
  npi text,
  failed_logins int not null default 0,
  locked_until timestamptz,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create index users_practice_idx on users(practice_id);

create table sessions (
  id text primary key,               -- sha256 of the session token; the token itself is never stored
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  last_seen_at timestamptz not null default now(),
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions(user_id);

create table invites (
  token_hash text primary key,
  practice_id uuid not null references practices(id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager', 'coordinator', 'clinician')),
  can_sign boolean not null default false,
  invited_by uuid references users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table payers (
  id text primary key,
  name text not null,
  line_of_business text not null default 'commercial',
  pa_fax text,
  pa_phone text,
  portal_url text,
  fhir_pas_endpoint text,            -- CMS-0057-F Prior Authorization API, when the payer publishes one
  created_at timestamptz not null default now()
);

create table policies (
  id uuid primary key default gen_random_uuid(),
  payer_id text references payers(id),   -- null = baseline criteria used when no payer-specific policy exists
  title text not null,
  cpt_codes text[] not null,
  version text not null,
  source_url text,
  effective_date date,
  criteria jsonb not null,             -- [{ id, text, kind: 'required'|'one_of', group? }]
  is_sample boolean not null default true,
  created_at timestamptz not null default now()
);
create index policies_cpt_idx on policies using gin (cpt_codes);

create table patients (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references practices(id) on delete cascade,
  name_enc text not null,
  dob_enc text not null,
  member_id_enc text,
  created_at timestamptz not null default now()
);
create index patients_practice_idx on patients(practice_id);

create table cases (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references practices(id) on delete cascade,
  ref text not null,                  -- human-readable, e.g. PA-20418
  patient_id uuid not null references patients(id),
  payer_id text not null references payers(id),
  policy_id uuid references policies(id),
  cpt_code text not null,
  icd10_codes text[] not null default '{}',
  service_desc text not null,
  ordering_user_id uuid references users(id),
  urgency text not null default 'standard' check (urgency in ('standard', 'urgent')),
  status text not null default 'draft' check (status in (
    'draft', 'needs_info', 'ready_for_review', 'signed', 'submitted',
    'approved', 'denied', 'appeal_signed', 'appeal_submitted', 'closed')),
  auth_required text not null default 'unknown' check (auth_required in ('yes', 'no', 'unknown')),
  summary text,
  missing_items jsonb not null default '[]',
  submitted_at timestamptz,
  decision_due_at timestamptz,
  decided_at timestamptz,
  decision_ref text,
  denial_reason text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, ref)
);
create index cases_practice_status_idx on cases(practice_id, status);

create table documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  practice_id uuid not null references practices(id) on delete cascade,
  filename text not null,
  mime text not null,
  size_bytes int not null,
  sha256 text not null,
  storage_key text not null,
  page_count int not null default 0,
  ocr_used boolean not null default false,
  uploaded_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index documents_case_idx on documents(case_id);

create table document_pages (
  document_id uuid not null references documents(id) on delete cascade,
  page_no int not null,
  text_enc text not null,
  primary key (document_id, page_no)
);

create table analysis_runs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  kind text not null check (kind in ('evidence', 'letter', 'appeal', 'ocr')),
  model text not null,
  status text not null check (status in ('running', 'done', 'failed')),
  input_tokens int,
  output_tokens int,
  error text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  run_id uuid not null references analysis_runs(id) on delete cascade,
  criterion_id text not null,
  criterion_text text not null,
  status text not null check (status in ('met', 'not_met', 'unclear', 'not_applicable')),
  rationale text not null,
  citations_enc text not null,        -- encrypted JSON [{document_id, page, quote, verified}]
  override_status text check (override_status in ('met', 'not_met', 'unclear', 'not_applicable')),
  override_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index evidence_case_idx on evidence(case_id);

create table letters (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  kind text not null check (kind in ('necessity', 'appeal')),
  body_enc text not null,
  version int not null default 1,
  signed_by uuid references users(id),
  signed_at timestamptz,
  signature_hash text,                -- sha256 of the exact body that was signed
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index letters_case_idx on letters(case_id);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  letter_id uuid references letters(id),
  channel text not null check (channel in ('fax', 'fhir', 'portal_manual')),
  destination text,
  status text not null check (status in ('queued', 'sent', 'failed', 'delivered')),
  external_id text,
  error text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Append-only audit trail (HIPAA 164.312(b)). The app role should only have INSERT/SELECT on this table.
create table audit_log (
  id bigserial primary key,
  practice_id uuid,
  user_id uuid,
  action text not null,
  entity text,
  entity_id text,
  ip text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_practice_idx on audit_log(practice_id, created_at desc);

create table rate_limits (
  key text primary key,
  count int not null,
  window_start timestamptz not null
);
