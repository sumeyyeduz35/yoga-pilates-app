-- =========================================================
-- Tracking: Enable Manual Activity Editing
-- =========================================================

-- 1. Protect automatic activity records.

create or replace function public.protect_activity_log_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Restrict updates made by authenticated application users.

  if current_user = 'authenticated' then

    -- Automatic activity records only allow note changes.

    if old.source = 'automatic' and (
      new.activity_type_id is distinct from old.activity_type_id
      or new.custom_name is distinct from old.custom_name
      or new.intensity is distinct from old.intensity
      or new.duration_seconds is distinct from old.duration_seconds
      or new.performed_on is distinct from old.performed_on
      or new.distance_km is distinct from old.distance_km
      or new.met_value is distinct from old.met_value
      or new.calories_burned is distinct from old.calories_burned
    ) then
      raise exception
        'Otomatik aktivite kayıtlarında yalnızca not düzenlenebilir.'
        using errcode = '42501';
    end if;

    -- Preserve protected record fields.

    if (
      new.id is distinct from old.id
      or new.user_id is distinct from old.user_id
      or new.source is distinct from old.source
      or new.status is distinct from old.status
      or new.weight_kg is distinct from old.weight_kg
      or new.metadata is distinct from old.metadata
      or new.user_program_id is distinct from old.user_program_id
      or new.session_id is distinct from old.session_id
      or new.created_at is distinct from old.created_at
    ) then
      raise exception
        'Korunan aktivite bilgileri değiştirilemez.'
        using errcode = '42501';
    end if;

  end if;

  return new;
end;
$$;


-- 2. Restrict direct access to the trigger function.

revoke all
on function public.protect_activity_log_update()
from public, anon, authenticated;


-- 3. Attach the protection trigger.

create trigger protect_activity_log_update
before update on public.activity_logs
for each row
execute function public.protect_activity_log_update();


-- 4. Grant column-level update permissions.

grant update (
  activity_type_id,
  custom_name,
  intensity,
  duration_seconds,
  performed_on,
  distance_km,
  notes,
  met_value,
  calories_burned
)
on table public.activity_logs
to authenticated;