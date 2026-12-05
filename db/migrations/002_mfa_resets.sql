-- Two-factor authentication (TOTP) and manager-issued password resets.
alter table users add column totp_secret_enc text;
alter table users add column totp_pending_secret_enc text;
alter table users add column totp_enabled_at timestamptz;
alter table users add column totp_last_step bigint;

alter table sessions add column mfa_pending boolean not null default false;
alter table sessions add column mfa_failures int not null default 0;

-- HIPAA: require two-factor for every member by default; the owner can relax it.
alter table practices add column require_mfa boolean not null default true;

create table password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  created_by uuid references users(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
