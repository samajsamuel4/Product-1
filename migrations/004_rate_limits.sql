create table if not exists rate_limit_buckets (
  scope text not null,
  key text not null,
  window_id bigint not null,
  count int not null default 0,
  primary key (scope, key, window_id)
);

create index if not exists rate_limit_buckets_window_idx on rate_limit_buckets (window_id);
