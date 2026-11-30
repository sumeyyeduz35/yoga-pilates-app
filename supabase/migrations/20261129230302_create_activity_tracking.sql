-- =========================================================
-- Tracking: Activity Types and Activity Logs
-- =========================================================

-- 1. Activity Types

create table public.activity_types (
  id uuid primary key default gen_random_uuid(),

  name text not null,
  slug text not null unique,

  parent_id uuid
    references public.activity_types(id)
    on delete restrict,

  discipline_id uuid
    references public.disciplines(id)
    on delete set null,

  met_light numeric(5,2)
    check (met_light > 0),

  met_moderate numeric(5,2)
    check (met_moderate > 0),

  met_vigorous numeric(5,2)
    check (met_vigorous > 0),

  met_source text,

  is_active boolean not null default true,

  sort_order smallint not null default 0
    check (sort_order >= 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint activity_types_parent_check
    check (parent_id is distinct from id)
);


-- 2. Activity Logs

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  activity_type_id uuid not null
    references public.activity_types(id)
    on delete restrict,

  custom_name text,

  source text not null default 'manual'
    check (source in ('manual', 'automatic')),

  status text not null default 'completed'
    check (status in ('completed', 'partial')),

  intensity text not null
    check (intensity in ('light', 'moderate', 'vigorous')),

  duration_seconds integer not null
    check (duration_seconds > 0),

  performed_on date not null,

  distance_km numeric(8,3)
    check (distance_km > 0),

  notes text,

  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),

  weight_kg numeric(5,2)
    check (weight_kg between 20 and 500),

  met_value numeric(5,2)
    check (met_value > 0),

  calories_burned numeric(10,2)
    check (calories_burned >= 0),

  user_program_id uuid
    references public.user_programs(id)
    on delete set null,

  session_id uuid,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint activity_logs_session_check
    check (
      (
        source = 'manual'
        and session_id is null
        and user_program_id is null
        and status = 'completed'
      )
      or
      (
        source = 'automatic'
        and session_id is not null
      )
    ),

  constraint activity_logs_calorie_inputs_check
    check (
      calories_burned is null
      or (
        weight_kg is not null
        and met_value is not null
      )
    ),

  constraint activity_logs_unique_session
    unique (user_id, session_id)
);


-- 3. Indexes

create index activity_types_parent_id_idx
  on public.activity_types(parent_id);

create index activity_types_discipline_id_idx
  on public.activity_types(discipline_id);

create index activity_logs_user_date_idx
  on public.activity_logs(user_id, performed_on);

create index activity_logs_activity_type_id_idx
  on public.activity_logs(activity_type_id);

create index activity_logs_user_program_id_idx
  on public.activity_logs(user_program_id);


-- 4. Updated At Triggers

create trigger set_activity_types_updated_at
before update on public.activity_types
for each row
execute function public.set_updated_at();

create trigger set_activity_logs_updated_at
before update on public.activity_logs
for each row
execute function public.set_updated_at();


-- 5. Row Level Security

alter table public.activity_types
  enable row level security;

alter table public.activity_logs
  enable row level security;


-- 6. Activity Types Policies

create policy "Users can read active activity types"
on public.activity_types
for select
to authenticated
using (is_active = true);


-- 7. Activity Logs Policies

create policy "Users can read own activity logs"
on public.activity_logs
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert own activity logs"
on public.activity_logs
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and (
    user_program_id is null
    or exists (
      select 1
      from public.user_programs
      where user_programs.id =
        activity_logs.user_program_id
        and user_programs.user_id =
          (select auth.uid())
    )
  )
);

create policy "Users can update own activity logs"
on public.activity_logs
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete own activity logs"
on public.activity_logs
for delete
to authenticated
using ((select auth.uid()) = user_id);


-- 8. Permissions

revoke all on table public.activity_types
from public, anon, authenticated;

revoke all on table public.activity_logs
from public, anon, authenticated;

grant select
on table public.activity_types
to authenticated;

grant select, insert, delete
on table public.activity_logs
to authenticated;

grant update (notes)
on table public.activity_logs
to authenticated;