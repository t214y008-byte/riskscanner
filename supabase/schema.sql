-- =============================================================
-- RiskScanner Supabase Schema
-- =============================================================

-- 拡張機能
create extension if not exists "pgcrypto";

-- =============================================================
-- 1. analysis_cache: ドメインごとの診断結果キャッシュ
-- =============================================================
create table if not exists analysis_cache (
  domain      text        primary key,
  payload     jsonb       not null,   -- { aiResult, rdap, server, scoring }
  cached_at   timestamptz not null,
  created_at  timestamptz not null default now()
);

comment on table  analysis_cache          is 'ドメインごとの診断結果キャッシュ';
comment on column analysis_cache.payload  is 'AiResult, RdapData, ServerData, ScoringResult を含む JSON';

-- =============================================================
-- 2. reviews: ユーザーレビュー
-- =============================================================
create table if not exists reviews (
  id            uuid        primary key default gen_random_uuid(),
  domain        text        not null,
  verdict       text        not null check (verdict in ('safe', 'danger')),
  reasons       text[]      not null default '{}',
  comment       text        not null default '',
  rating        integer     check (rating between 1 and 5),
  nickname      text,
  relationship  text,
  created_at    timestamptz not null default now()
);

comment on table reviews is 'ユーザーから投稿されたドメインごとのレビュー';

create index if not exists idx_reviews_domain     on reviews (domain);
create index if not exists idx_reviews_created_at on reviews (created_at desc);

-- =============================================================
-- 3. rate_limits: IPごとの日次レートリミット
-- =============================================================
create table if not exists rate_limits (
  ip    text  not null,
  date  date  not null,
  count integer not null default 1,
  primary key (ip, date)
);

comment on table rate_limits is 'IPアドレスごとの日次APIリクエスト回数';

-- 7日以上前のレートリミットレコードを削除する関数
create or replace function cleanup_old_rate_limits()
returns void
language sql
as $$
  delete from rate_limits where date < current_date - interval '7 days';
$$;

comment on function cleanup_old_rate_limits is '7日以上前のレートリミットレコードを一括削除';

-- pg_cron が有効な場合、毎日 03:00 UTC に自動クリーンアップ
-- （Supabase ダッシュボードで pg_cron を有効化した後に実行してください）
-- select cron.schedule(
--   'cleanup-rate-limits',
--   '0 3 * * *',
--   $$ select cleanup_old_rate_limits(); $$
-- );

-- =============================================================
-- 4. admin_settings: 管理パネル用 KV ストア
-- =============================================================
create table if not exists admin_settings (
  key         text        primary key,
  value       jsonb       not null default '{}',
  updated_at  timestamptz not null default now()
);

comment on table admin_settings is '管理者用設定（アフィリエイトリンク、人気タグ等）';

-- updated_at を自動更新するトリガー
create or replace function update_admin_settings_timestamp()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_admin_settings_updated on admin_settings;
create trigger trg_admin_settings_updated
  before update on admin_settings
  for each row
  execute function update_admin_settings_timestamp();

-- =============================================================
-- Row Level Security (RLS)
-- =============================================================

-- analysis_cache: 匿名ユーザーは読み取りのみ
alter table analysis_cache enable row level security;

create policy "anon_select_analysis_cache"
  on analysis_cache for select
  to anon
  using (true);

create policy "service_all_analysis_cache"
  on analysis_cache for all
  to service_role
  using (true)
  with check (true);

-- reviews: 匿名ユーザーは読み取り＋投稿（insert）のみ
alter table reviews enable row level security;

create policy "anon_select_reviews"
  on reviews for select
  to anon
  using (true);

create policy "anon_insert_reviews"
  on reviews for insert
  to anon
  with check (true);

create policy "service_all_reviews"
  on reviews for all
  to service_role
  using (true)
  with check (true);

-- rate_limits: クライアントから直接アクセス不可（service_role のみ）
alter table rate_limits enable row level security;

create policy "service_all_rate_limits"
  on rate_limits for all
  to service_role
  using (true)
  with check (true);

-- admin_settings: クライアントから直接アクセス不可（service_role のみ）
alter table admin_settings enable row level security;

create policy "service_all_admin_settings"
  on admin_settings for all
  to service_role
  using (true)
  with check (true);
