create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  company_name text not null default '',
  ico text not null default '',
  dic text not null default '',
  iban text not null default '',
  plan text not null default 'trial',
  stripe_customer_id text,
  stripe_subscription_id text,
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions(user_id);
create index if not exists sessions_expires_at_idx on sessions(expires_at);

create table if not exists invoices (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  number text not null,
  status text not null default 'draft',
  client_name text not null default '',
  client_email text not null default '',
  client_ico text not null default '',
  client_address text not null default '',
  issue_date date not null default current_date,
  due_date date not null default (current_date + 14),
  currency text not null default 'EUR',
  vat_rate numeric(5,2) not null default 20,
  notes text not null default '',
  source_text text not null default '',
  line_items jsonb not null default '[]'::jsonb,
  sent_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, number)
);

create index if not exists invoices_user_id_idx on invoices(user_id);
create index if not exists invoices_status_idx on invoices(status);

create table if not exists waitlist (
  id bigserial primary key,
  email text not null unique,
  lang text not null default 'sk',
  created_at timestamptz not null default now()
);

create table if not exists invoice_counters (
  user_id text primary key references users(id) on delete cascade,
  year int not null,
  last_seq int not null default 0
);
