-- Scanned documents are transcribed in the background after upload.
alter table documents add column status text not null default 'ready' check (status in ('processing', 'ready', 'failed'));
alter table documents add column error text;

-- Large files arrive in encrypted chunks (Vercel limits each request to 4.5 MB) and are assembled on the last chunk.
create table upload_chunks (
  upload_id text not null,
  idx int not null,
  practice_id uuid not null references practices(id) on delete cascade,
  case_id uuid not null references cases(id) on delete cascade,
  iv bytea not null,
  tag bytea not null,
  data bytea not null,
  created_at timestamptz not null default now(),
  primary key (upload_id, idx)
);
