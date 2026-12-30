-- D10 (approved 30 Dec 2026), part 1: remember when a Cubemeet was finished. Home shows one that
-- ended in the last days ("Ended yesterday"), and nothing kept that moment.
--
-- New column cubemeets.finished_at: set while the status is concluded, null otherwise. The trigger
-- that already runs before every write fills it, so no function has to change. Cubemeets that are
-- finished already get updated_at: finishing was the last thing that could change them.

alter table public.cubemeets add column finished_at timestamptz;

create or replace function public.cubemeets_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.time_zone) then
    raise exception 'invalid_time_zone';
  end if;

  new.starts_at := case
    when new.start_date is not null and new.start_time is not null
      then (new.start_date + new.start_time) at time zone new.time_zone
  end;
  new.ends_at := case
    when new.end_date is not null and new.end_time is not null
      then (new.end_date + new.end_time) at time zone new.time_zone
  end;
  new.finished_at := case
    when new.status = 'concluded' then coalesce(new.finished_at, now())
  end;

  return new;
end;
$$;

update public.cubemeets set finished_at = updated_at where status = 'concluded';

alter table public.cubemeets add constraint cubemeets_finished_at_matches
  check ((status = 'concluded') = (finished_at is not null));
