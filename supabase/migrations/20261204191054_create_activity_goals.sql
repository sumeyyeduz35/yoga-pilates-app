-- =========================================================
-- Tracking: Daily Activity Goals
-- =========================================================

-- 1. Activity Goals Table

create table public.activity_goals (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  daily_goal_minutes integer not null default 40,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint activity_goals_user_id_key
    unique (user_id),

  constraint activity_goals_daily_goal_minutes_check
    check (daily_goal_minutes between 5 and 180)
);

-- 2. Table Documentation

comment on table public.activity_goals is
  'User-specific daily activity duration goals.';

comment on column public.activity_goals.daily_goal_minutes is
  'Daily activity duration target in minutes, between 5 and 180.';

-- 3. Updated At Trigger

create trigger set_activity_goals_updated_at
before update on public.activity_goals
for each row
execute function public.set_updated_at();

-- 4. Row Level Security

alter table public.activity_goals
  enable row level security;

-- 5. Select Policy

create policy "Users can read own activity goals"
on public.activity_goals
for select
to authenticated
using (
  (select auth.uid()) = user_id
);

-- 6. Insert Policy

create policy "Users can insert own activity goals"
on public.activity_goals
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
);

-- 7. Update Policy

create policy "Users can update own activity goals"
on public.activity_goals
for update
to authenticated
using (
  (select auth.uid()) = user_id
)
with check (
  (select auth.uid()) = user_id
);

-- 8. Reset Default Permissions

revoke all privileges
on table public.activity_goals
from public, anon, authenticated;

-- 9. Read Permission

grant select
on table public.activity_goals
to authenticated;

-- 10. Restricted Insert Permissions

grant insert (
  user_id,
  daily_goal_minutes
)
on table public.activity_goals
to authenticated;

-- 11. Restricted Update Permission

grant update (
  daily_goal_minutes
)
on table public.activity_goals
to authenticated;