-- One-time initial schema migration. Apply once; do not rerun after success.
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_users (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  unique (user_id),
  unique (household_id, user_id)
);

create index household_users_household_id_idx
  on public.household_users (household_id);

create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, id)
);

create index household_members_household_id_idx
  on public.household_members (household_id, sort_order, display_name);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  owner_member_id uuid not null,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  visibility text not null default 'family'
    check (visibility in ('private', 'family')),
  name text not null check (length(btrim(name)) between 1 and 160),
  description text,
  photo_path text,
  prep_minutes integer check (prep_minutes is null or prep_minutes >= 0),
  cook_minutes integer check (cook_minutes is null or cook_minutes >= 0),
  servings integer check (servings is null or servings > 0),
  cuisine text,
  meal_type text not null
    check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'other')),
  tags text[] not null default '{}',
  source_url text check (
    source_url is null or source_url ~* '^https?://'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recipes_owner_same_household_fk
    foreign key (household_id, owner_member_id)
    references public.household_members (household_id, id),
  constraint recipes_photo_path_matches_recipe
    check (
      photo_path is null
      or (
        split_part(photo_path, '/', 1) = household_id::text
        and split_part(photo_path, '/', 2) = id::text
      )
    )
);

create index recipes_household_visibility_idx
  on public.recipes (household_id, visibility);
create index recipes_household_meal_type_idx
  on public.recipes (household_id, meal_type);
create index recipes_household_cuisine_idx
  on public.recipes (household_id, cuisine);
create index recipes_household_created_at_idx
  on public.recipes (household_id, created_at desc);
create index recipes_tags_idx
  on public.recipes using gin (tags);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  position integer not null check (position > 0),
  ingredient_name text not null check (length(btrim(ingredient_name)) > 0),
  quantity text,
  unit text,
  unique (recipe_id, position)
);

create index recipe_ingredients_recipe_id_idx
  on public.recipe_ingredients (recipe_id, position);

create table public.recipe_instructions (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  position integer not null check (position > 0),
  instruction text not null check (length(btrim(instruction)) > 0),
  unique (recipe_id, position)
);

create index recipe_instructions_recipe_id_idx
  on public.recipe_instructions (recipe_id, position);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger households_set_updated_at
before update on public.households
for each row execute function public.set_updated_at();

create trigger household_members_set_updated_at
before update on public.household_members
for each row execute function public.set_updated_at();

create trigger recipes_set_updated_at
before update on public.recipes
for each row execute function public.set_updated_at();

create function public.is_household_user(target_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_users as hu
    where hu.household_id = target_household_id
      and hu.user_id = (select auth.uid())
  );
$$;

create function public.is_household_admin(target_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_users as hu
    where hu.household_id = target_household_id
      and hu.user_id = (select auth.uid())
      and hu.role = 'admin'
  );
$$;

revoke all on function public.is_household_user(uuid) from public;
revoke all on function public.is_household_admin(uuid) from public;
grant execute on function public.is_household_user(uuid) to authenticated;
grant execute on function public.is_household_admin(uuid) to authenticated;

alter table public.households enable row level security;
alter table public.household_users enable row level security;
alter table public.household_members enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_instructions enable row level security;

revoke all on public.households, public.household_users, public.household_members,
  public.recipes, public.recipe_ingredients, public.recipe_instructions
  from anon, authenticated;

grant select on public.households, public.household_users to authenticated;
grant select, insert, update, delete on public.household_members to authenticated;
grant select, insert, update, delete on public.recipes to authenticated;
grant select, insert, update, delete on public.recipe_ingredients,
  public.recipe_instructions to authenticated;

create policy "Household users can read their household"
on public.households for select to authenticated
using ((select public.is_household_user(id)));

create policy "Users can read their membership; admins can read household memberships"
on public.household_users for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_household_admin(household_id))
);

create policy "Household users can read member profiles"
on public.household_members for select to authenticated
using ((select public.is_household_user(household_id)));

create policy "Household admins can manage member profiles"
on public.household_members for all to authenticated
using ((select public.is_household_admin(household_id)))
with check ((select public.is_household_admin(household_id)));

create policy "Household users can read family recipes and admins can read private recipes"
on public.recipes for select to authenticated
using (
  (select public.is_household_user(household_id))
  and (
    visibility = 'family'
    or (select public.is_household_admin(household_id))
  )
);

create policy "Household admins can create recipes"
on public.recipes for insert to authenticated
with check (
  (select public.is_household_admin(household_id))
  and created_by = (select auth.uid())
  and updated_by = (select auth.uid())
);

create policy "Household admins can update recipes"
on public.recipes for update to authenticated
using ((select public.is_household_admin(household_id)))
with check (
  (select public.is_household_admin(household_id))
  and updated_by = (select auth.uid())
);

create policy "Household admins can delete recipes"
on public.recipes for delete to authenticated
using ((select public.is_household_admin(household_id)));

create policy "Users can read ingredients for visible recipes"
on public.recipe_ingredients for select to authenticated
using (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
  )
);

create policy "Admins can manage ingredients"
on public.recipe_ingredients for all to authenticated
using (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
      and (select public.is_household_admin(r.household_id))
  )
)
with check (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
      and (select public.is_household_admin(r.household_id))
  )
);

create policy "Users can read instructions for visible recipes"
on public.recipe_instructions for select to authenticated
using (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
  )
);

create policy "Admins can manage instructions"
on public.recipe_instructions for all to authenticated
using (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
      and (select public.is_household_admin(r.household_id))
  )
)
with check (
  exists (
    select 1 from public.recipes as r
    where r.id = recipe_id
      and (select public.is_household_admin(r.household_id))
  )
);

create function public.save_recipe(
  p_recipe_id uuid,
  p_household_id uuid,
  p_owner_member_id uuid,
  p_visibility text,
  p_name text,
  p_description text,
  p_photo_path text,
  p_prep_minutes integer,
  p_cook_minutes integer,
  p_servings integer,
  p_cuisine text,
  p_meal_type text,
  p_tags text[],
  p_source_url text,
  p_ingredients jsonb,
  p_instructions jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  saved_recipe_id uuid;
begin
  if current_user_id is null
    or not (select public.is_household_admin(p_household_id)) then
    raise exception using errcode = '42501', message = 'Not authorized';
  end if;

  if jsonb_typeof(p_ingredients) is distinct from 'array'
    or jsonb_typeof(p_instructions) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid recipe steps or ingredients';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_ingredients) as item(value)
    where nullif(btrim(item.value ->> 'name'), '') is null
  ) or exists (
    select 1
    from jsonb_array_elements(p_instructions) as item(value)
    where nullif(btrim(item.value ->> 'instruction'), '') is null
  ) then
    raise exception using errcode = '22023', message = 'Recipe rows cannot be empty';
  end if;

  insert into public.recipes (
    id, household_id, owner_member_id, created_by, updated_by,
    visibility, name, description, photo_path, prep_minutes,
    cook_minutes, servings, cuisine, meal_type, tags, source_url
  )
  values (
    p_recipe_id, p_household_id, p_owner_member_id, current_user_id, current_user_id,
    p_visibility, btrim(p_name), nullif(btrim(p_description), ''), p_photo_path,
    p_prep_minutes, p_cook_minutes, p_servings, nullif(btrim(p_cuisine), ''),
    p_meal_type, coalesce(p_tags, '{}'), nullif(btrim(p_source_url), '')
  )
  on conflict (id) do update set
    owner_member_id = excluded.owner_member_id,
    updated_by = current_user_id,
    visibility = excluded.visibility,
    name = excluded.name,
    description = excluded.description,
    photo_path = excluded.photo_path,
    prep_minutes = excluded.prep_minutes,
    cook_minutes = excluded.cook_minutes,
    servings = excluded.servings,
    cuisine = excluded.cuisine,
    meal_type = excluded.meal_type,
    tags = excluded.tags,
    source_url = excluded.source_url
  where public.recipes.household_id = p_household_id
  returning id into saved_recipe_id;

  if saved_recipe_id is null then
    raise exception using errcode = '42501', message = 'Recipe not found or not authorized';
  end if;

  delete from public.recipe_ingredients where recipe_id = saved_recipe_id;
  insert into public.recipe_ingredients (
    recipe_id, position, ingredient_name, quantity, unit
  )
  select
    saved_recipe_id,
    item.ordinality::integer,
    btrim(item.value ->> 'name'),
    nullif(btrim(item.value ->> 'quantity'), ''),
    nullif(btrim(item.value ->> 'unit'), '')
  from jsonb_array_elements(p_ingredients) with ordinality as item(value, ordinality);

  delete from public.recipe_instructions where recipe_id = saved_recipe_id;
  insert into public.recipe_instructions (recipe_id, position, instruction)
  select
    saved_recipe_id,
    item.ordinality::integer,
    btrim(item.value ->> 'instruction')
  from jsonb_array_elements(p_instructions) with ordinality as item(value, ordinality);

  return saved_recipe_id;
end;
$$;

revoke all on function public.save_recipe(
  uuid, uuid, uuid, text, text, text, text, integer, integer, integer,
  text, text, text[], text, jsonb, jsonb
) from public;
grant execute on function public.save_recipe(
  uuid, uuid, uuid, text, text, text, text, integer, integer, integer,
  text, text, text[], text, jsonb, jsonb
) to authenticated;

create schema family_table_private;
revoke all on schema family_table_private from public, anon, authenticated;
grant usage on schema family_table_private to authenticated;

-- Uploads happen before save_recipe for new recipes, so an absent recipe ID is
-- allowed during staging; an ID already owned by another household is not.
create function family_table_private.can_upload_recipe_photo(
  target_household_id uuid,
  target_recipe_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select public.is_household_admin(target_household_id))
    and not exists (
      select 1
      from public.recipes as r
      where r.id = target_recipe_id
        and r.household_id <> target_household_id
    );
$$;

revoke all on function family_table_private.can_upload_recipe_photo(uuid, uuid) from public;
grant execute on function family_table_private.can_upload_recipe_photo(uuid, uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recipe-photos',
  'recipe-photos',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Household admins can upload recipe photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'recipe-photos'
  and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and (select family_table_private.can_upload_recipe_photo(
    ((storage.foldername(name))[1])::uuid,
    ((storage.foldername(name))[2])::uuid
  ))
);

create policy "Household users can read photos for visible recipes"
on storage.objects for select to authenticated
using (
  bucket_id = 'recipe-photos'
  and exists (
    select 1
    from public.recipes as r
    where r.id::text = (storage.foldername(storage.objects.name))[2]
      and r.household_id::text = (storage.foldername(storage.objects.name))[1]
      and r.photo_path = storage.objects.name
      and (
        r.visibility = 'family'
        or (select public.is_household_admin(r.household_id))
      )
  )
);

create policy "Household admins can delete their household photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'recipe-photos'
  and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and (select public.is_household_admin(((storage.foldername(name))[1])::uuid))
);
