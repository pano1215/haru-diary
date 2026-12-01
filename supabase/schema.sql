-- Run once in a dedicated HARU Supabase project's SQL Editor.
-- Safe to re-run; does not drop or truncate data.
begin;
create table if not exists public.haru_entries (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
  date date not null check (date >= date '1900-01-01'),
  title text not null check (char_length(title) <= 80),
  body text not null check (char_length(body) <= 40000),
  mood text not null check (mood in ('감사','평온','기쁨','뿌듯','설렘','피곤','답답','슬픔','불안','아쉬움','분노','외로움','사색')),
  mood_mode text not null default 'auto' check (mood_mode in ('auto','manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (length(btrim(title)) > 0 or length(btrim(body)) > 0)
);
create index if not exists haru_entries_date_idx on public.haru_entries (date desc);
create index if not exists haru_entries_mood_date_idx on public.haru_entries (mood,date desc);
alter table public.haru_entries enable row level security;
revoke all on table public.haru_entries from public, anon, authenticated;
grant select, insert, update, delete on table public.haru_entries to service_role;
commit;
