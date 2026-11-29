alter table users add column if not exists email_verified boolean not null default false;
alter table users add column if not exists verify_token_hash text;
alter table users add column if not exists verify_token_expires_at timestamptz;
