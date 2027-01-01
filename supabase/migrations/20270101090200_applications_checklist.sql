-- Add synced checklist JSONB column to public.applications (up to 15 items, 1-80 char text each).
-- Keeps RLS policies, grants, and user_id cascade delete unchanged; GDPR export uses select("*").
alter table public.applications
  add column checklist jsonb not null default '[]'::jsonb
  constraint applications_checklist_bounds check (
    jsonb_typeof(checklist) = 'array'
    and jsonb_array_length(checklist) <= 15
    and char_length(checklist::text) <= 4096
  );

-- Validate every checklist item shape (id, text, done, due_on) on insert and update.
create or replace function public.validate_applications_checklist()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  item jsonb;
  item_id text;
  item_text text;
  due_raw text;
  due_parsed date;
begin
  if jsonb_typeof(new.checklist) <> 'array' then
    raise exception 'applications.checklist must be a JSON array'
      using errcode = '23514';
  end if;

  if jsonb_array_length(new.checklist) > 15 then
    raise exception 'applications.checklist supports at most 15 items'
      using errcode = '23514';
  end if;

  for item in select value from jsonb_array_elements(new.checklist)
  loop
    if jsonb_typeof(item) <> 'object' then
      raise exception 'checklist item must be a JSON object'
        using errcode = '23514';
    end if;

    if jsonb_typeof(item -> 'id') <> 'string' then
      raise exception 'checklist item id must be a string'
        using errcode = '23514';
    end if;
    item_id := btrim(item ->> 'id');
    if char_length(item_id) < 1 or char_length(item_id) > 64 then
      raise exception 'checklist item id must be between 1 and 64 characters'
        using errcode = '23514';
    end if;

    if jsonb_typeof(item -> 'text') <> 'string' then
      raise exception 'checklist item text must be a string'
        using errcode = '23514';
    end if;
    item_text := btrim(item ->> 'text');
    if char_length(item_text) < 1 or char_length(item_text) > 80 then
      raise exception 'checklist item text must be between 1 and 80 characters'
        using errcode = '23514';
    end if;

    if jsonb_typeof(item -> 'done') <> 'boolean' then
      raise exception 'checklist item done must be a boolean'
        using errcode = '23514';
    end if;

    if (item -> 'due_on') is not null and jsonb_typeof(item -> 'due_on') <> 'null' then
      if jsonb_typeof(item -> 'due_on') <> 'string' then
        raise exception 'checklist item due_on must be null or YYYY-MM-DD'
          using errcode = '23514';
      end if;
      due_raw := item ->> 'due_on';
      if due_raw !~ '^\d{4}-\d{2}-\d{2}$' then
        raise exception 'checklist item due_on must match YYYY-MM-DD'
          using errcode = '23514';
      end if;
      begin
        due_parsed := due_raw::date;
      exception when others then
        raise exception 'checklist item due_on is not a valid calendar date'
          using errcode = '23514';
      end;
      if to_char(due_parsed, 'YYYY-MM-DD') <> due_raw then
        raise exception 'checklist item due_on is not a valid calendar date'
          using errcode = '23514';
      end if;
    end if;
  end loop;

  return new;
end;
$$;

revoke all on function public.validate_applications_checklist()
  from public, anon, authenticated;

create trigger applications_checklist_validate
  before insert or update on public.applications
  for each row execute function public.validate_applications_checklist();
