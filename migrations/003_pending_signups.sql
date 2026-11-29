create table if not exists pending_signups (
  id text primary key,
  email text not null unique,
  name text not null default '',
  company_name text not null default '',
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists pending_signups_expires_at_idx on pending_signups(expires_at);
