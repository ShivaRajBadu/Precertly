-- Encrypted document storage inside Postgres, for hosts without a persistent disk (Vercel).
-- Bytes are AES-256-GCM encrypted by the app before they reach the database.
create table document_blobs (
  key text primary key,
  practice_id uuid not null references practices(id) on delete cascade,
  iv bytea not null,
  tag bytea not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
create index document_blobs_practice_idx on document_blobs (practice_id);
