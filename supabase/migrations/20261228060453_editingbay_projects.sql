-- One shared desk. Only approved, verified Supabase accounts may open it.
create schema editingbay;
revoke all on schema editingbay from public, anon;
grant usage on schema editingbay to authenticated;

create table editingbay.members (
  email text primary key check (email = lower(trim(email)) and email <> ''),
  role text not null check (role in ('owner', 'editor'))
);
alter table editingbay.members enable row level security;
revoke all on editingbay.members from public, anon, authenticated;
grant select on editingbay.members to authenticated;
create policy own_membership on editingbay.members for select to authenticated
  using (email = lower((select auth.jwt()->>'email')) and (select auth.uid()) is not null
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true');

create table editingbay.projects (
  id text primary key check (length(id) between 1 and 512),
  document jsonb not null check (
    jsonb_typeof(document) = 'object' and document ?& array['id', 'title']
    and jsonb_typeof(document->'id') = 'string' and document->>'id' = id
    and jsonb_typeof(document->'title') = 'string' and length(document->>'title') > 0
  ),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table editingbay.projects enable row level security;
revoke all on editingbay.projects from public, anon, authenticated;
grant select, insert(id,document), update(document) on editingbay.projects to authenticated;
create policy members_read on editingbay.projects for select to authenticated
 using (exists (select 1 from editingbay.members));
create policy members_add on editingbay.projects for insert to authenticated
 with check (exists (select 1 from editingbay.members));
create policy members_edit on editingbay.projects for update to authenticated
 using (exists (select 1 from editingbay.members))
 with check (exists (select 1 from editingbay.members));

create function editingbay.stamp_project() returns trigger language plpgsql
set search_path = '' as $$
begin
  new.revision := gen_random_uuid();
  new.updated_at := clock_timestamp();
  new.updated_by := auth.uid();
  return new;
end;
$$;
revoke all on function editingbay.stamp_project() from public, anon, authenticated;
create trigger stamp_project before update on editingbay.projects
 for each row execute function editingbay.stamp_project();

-- Fetch only changes. Existing media data stays in each project's JSON document.
create function public.editingbay_read(known jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
begin
  if not exists (select 1 from editingbay.members) then
    raise insufficient_privilege using message = 'EditingBay access required';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('project', p.document, 'revision',p.revision)
      order by p.id), '[]'::jsonb)
    from editingbay.projects p where (known->>p.id) is distinct from p.revision::text);
end;
$$;

-- Compare revisions inside the write. A stale row rolls back the whole batch.
create function public.editingbay_save(changes jsonb, initial boolean default false)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  saved uuid;
  revisions jsonb := '{}'::jsonb;
begin
  if not exists (select 1 from editingbay.members) then
    raise insufficient_privilege using message = 'EditingBay access required';
  end if;
  if jsonb_typeof(changes) is distinct from 'array' then
    raise invalid_parameter_value using message = 'Expected project changes';
  end if;
  perform pg_advisory_xact_lock(5820781);
  if initial and exists (select 1 from editingbay.projects) then
    raise sqlstate 'PT409' using message = 'Cloud slate already initialized';
  end if;
  for item in select value from jsonb_array_elements(changes) order by value->'project'->>'id' loop
    if item->>'base' is null then
      insert into editingbay.projects(id,document)
        values(item->'project'->>'id',item->'project')
        on conflict do nothing returning revision into saved;
    else
      update editingbay.projects set document=item->'project'
        where id=item->'project'->>'id' and revision=(item->>'base')::uuid
        returning revision into saved;
    end if;
    if not found then
      raise sqlstate 'PT409' using message = 'Project changed on another device';
    end if;
    revisions := revisions || jsonb_build_object(item->'project'->>'id',saved);
  end loop;
  return revisions;
end;
$$;
revoke all on function public.editingbay_read(jsonb), public.editingbay_save(jsonb,boolean)
 from public, anon, authenticated;
grant execute on function public.editingbay_read(jsonb), public.editingbay_save(jsonb,boolean)
 to authenticated;
