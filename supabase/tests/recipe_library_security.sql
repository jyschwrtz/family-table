-- Run as a database administrator against a database where the recipe
-- migration has been applied. This script uses table-level Storage metadata
-- DML to exercise RLS; it does not upload or overwrite binary objects through
-- the authenticated Storage API. Verify photo deletes through the API.
-- The entire fixture rolls back at the end.
-- If an assertion fails, the transaction is aborted; do not commit it.
begin;

create schema recipe_library_security_test;
revoke all on schema recipe_library_security_test from public, anon, authenticated;
grant usage on schema recipe_library_security_test to authenticated;

create function recipe_library_security_test.assert_expected_denial(
  p_statement text,
  p_expected_sqlstate text,
  p_expected_message_fragment text,
  p_description text
)
returns void
language plpgsql
as $test$
declare
  v_sqlstate text;
  v_message text;
begin
  begin
    execute p_statement;
  exception
    when others then
      get stacked diagnostics
        v_sqlstate = returned_sqlstate,
        v_message = message_text;
      if v_sqlstate = p_expected_sqlstate
        and position(p_expected_message_fragment in v_message) > 0 then
        return;
      end if;
      raise exception 'Expected SQLSTATE % with message containing "%" for %, got %: %',
        p_expected_sqlstate, p_expected_message_fragment, p_description, v_sqlstate, v_message;
  end;
  raise exception '% unexpectedly succeeded.', p_description;
end;
$test$;

revoke all on function recipe_library_security_test.assert_expected_denial(text, text, text, text) from public;
grant execute on function recipe_library_security_test.assert_expected_denial(text, text, text, text) to authenticated;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at
)
values
  ('a2000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'parent-one@example.test', '', now()),
  ('a2000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'parent-two@example.test', '', now()),
  ('a2000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'household-member@example.test', '', now()),
  ('b2000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'other-household@example.test', '', now());

insert into public.households (id, name)
values
  ('a1000000-0000-4000-8000-000000000001', 'Test Household A'),
  ('b1000000-0000-4000-8000-000000000001', 'Test Household B');

insert into public.household_users (household_id, user_id, role)
values
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'admin'),
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'admin'),
  ('a1000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000003', 'member'),
  ('b1000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'admin');

insert into public.household_members (id, household_id, display_name)
values
  ('a3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Test Parent'),
  ('b3000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'Other Parent');

insert into public.recipes (
  id, household_id, owner_member_id, created_by, updated_by,
  visibility, name, meal_type, photo_path
)
values
  (
    'a4000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'family',
    'Shared test recipe',
    'dinner',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/shared.webp'
  ),
  (
    'a4000000-0000-4000-8000-000000000002',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'private',
    'Private test recipe',
    'dinner',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000002/private.webp'
  ),
  (
    'b4000000-0000-4000-8000-000000000001',
    'b1000000-0000-4000-8000-000000000001',
    'b3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'family',
    'Other household recipe',
    'lunch',
    'b1000000-0000-4000-8000-000000000001/b4000000-0000-4000-8000-000000000001/other.webp'
  );

insert into public.recipe_ingredients (id, recipe_id, position, ingredient_name)
values
  ('d2000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 1, 'Shared ingredient'),
  ('d2000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 1, 'Private ingredient');

insert into public.recipe_instructions (id, recipe_id, position, instruction)
values
  ('e2000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 1, 'Shared instruction'),
  ('e2000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 1, 'Private instruction');

insert into storage.objects (id, bucket_id, name)
values
  (
    'c2000000-0000-4000-8000-000000000001',
    'recipe-photos',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/shared.webp'
  ),
  (
    'c2000000-0000-4000-8000-000000000002',
    'recipe-photos',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000002/private.webp'
  ),
  (
    'c2000000-0000-4000-8000-000000000003',
    'recipe-photos',
    'b1000000-0000-4000-8000-000000000001/b4000000-0000-4000-8000-000000000001/other.webp'
  );

-- Parent one sees both visibility levels in their household, never household B.
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
begin
  if (select count(*) from public.recipes where household_id = 'a1000000-0000-4000-8000-000000000001') <> 2 then
    raise exception 'Household admin should see shared and private recipes.';
  end if;
  if (select count(*) from public.recipes where household_id = 'b1000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'Household admin must not see recipes from another household.';
  end if;
  if (select count(*) from public.recipe_ingredients where recipe_id = 'a4000000-0000-4000-8000-000000000002') <> 1
    or (select count(*) from public.recipe_instructions where recipe_id = 'a4000000-0000-4000-8000-000000000002') <> 1 then
    raise exception 'Household admin should read private recipe child records.';
  end if;
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000002') <> 1 then
    raise exception 'Household admin should read a private recipe photo.';
  end if;
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Household admin should read a family recipe photo.';
  end if;
end;
$$;

-- Parent two can update a recipe created by parent one.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000002', true);

do $$
declare
  v_rows bigint;
begin
  update public.recipes
  set name = 'Private test recipe updated by parent two',
      updated_by = (select auth.uid())
  where id = 'a4000000-0000-4000-8000-000000000002';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'The second household admin should update a recipe created by the first admin.';
  end if;
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000002') <> 1 then
    raise exception 'The second household admin should read private recipe photos.';
  end if;
end;
$$;

-- The non-admin member can read family data but cannot manage recipes,
-- child rows, or Storage objects. RLS UPDATE/DELETE denials filter rows, so
-- those statements are checked using their affected-row counts.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000003', true);

do $$
declare
  v_rows bigint;
begin
  if (select count(*) from public.recipes where household_id = 'a1000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'A household member should see only family recipes.';
  end if;
  if (select count(*) from public.recipes where id = 'a4000000-0000-4000-8000-000000000002') <> 0 then
    raise exception 'A household member must not see private recipes.';
  end if;
  if (select count(*) from public.recipe_ingredients where recipe_id = 'a4000000-0000-4000-8000-000000000001') <> 1
    or (select count(*) from public.recipe_instructions where recipe_id = 'a4000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'A household member should read family recipe child records.';
  end if;
  if (select count(*) from public.recipe_ingredients where recipe_id = 'a4000000-0000-4000-8000-000000000002') <> 0
    or (select count(*) from public.recipe_instructions where recipe_id = 'a4000000-0000-4000-8000-000000000002') <> 0 then
    raise exception 'A household member must not read child records of private recipes.';
  end if;
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'A household member should read family recipe photos.';
  end if;
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000002') <> 0 then
    raise exception 'A household member must not read private recipe photos.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipes (
        id, household_id, owner_member_id, created_by, updated_by,
        visibility, name, meal_type
      )
      values (
        'a4000000-0000-4000-8000-000000000020',
        'a1000000-0000-4000-8000-000000000001',
        'a3000000-0000-4000-8000-000000000001',
        (select auth.uid()),
        (select auth.uid()),
        'family',
        'Unauthorized member insert',
        'dinner'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Non-admin recipe insert'
  );

  update public.recipes
  set name = 'Unauthorized member update', updated_by = (select auth.uid())
  where id = 'a4000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin recipe update unexpectedly affected a row.';
  end if;

  delete from public.recipes
  where id = 'a4000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin recipe delete unexpectedly affected a row.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipe_ingredients (recipe_id, position, ingredient_name)
      values ('a4000000-0000-4000-8000-000000000001', 2, 'Unauthorized ingredient')
    $stmt$,
    '42501',
    'row-level security policy',
    'Non-admin ingredient insert'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipe_instructions (recipe_id, position, instruction)
      values ('a4000000-0000-4000-8000-000000000001', 2, 'Unauthorized instruction')
    $stmt$,
    '42501',
    'row-level security policy',
    'Non-admin instruction insert'
  );

  update public.recipe_ingredients
  set ingredient_name = 'Unauthorized ingredient update'
  where id = 'd2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin ingredient update unexpectedly affected a row.';
  end if;

  delete from public.recipe_ingredients
  where id = 'd2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin ingredient delete unexpectedly affected a row.';
  end if;

  update public.recipe_instructions
  set instruction = 'Unauthorized instruction update'
  where id = 'e2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin instruction update unexpectedly affected a row.';
  end if;

  delete from public.recipe_instructions
  where id = 'e2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin instruction delete unexpectedly affected a row.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into storage.objects (id, bucket_id, name)
      values (
        'c2000000-0000-4000-8000-000000000006',
        'recipe-photos',
        'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/member-upload.webp'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Non-admin photo upload'
  );

  update storage.objects
  set name = name || '.overwrite'
  where id = 'c2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Non-admin photo metadata update unexpectedly affected a row.';
  end if;
end;
$$;

-- A member cannot create or edit through the SECURITY INVOKER RPC. Each
-- denial must use the RPC's explicit authorization SQLSTATE (42501).
do $$
begin
  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      select public.save_recipe(
        'a4000000-0000-4000-8000-000000000021',
        'a1000000-0000-4000-8000-000000000001',
        'a3000000-0000-4000-8000-000000000001',
        'family', 'Unauthorized RPC create', null, null, null, null, null, null,
        'dinner', array[]::text[], null,
        '[{"name":"Rice"}]'::jsonb, '[{"instruction":"Cook it"}]'::jsonb
      )
    $stmt$,
    '42501',
    'Not authorized',
    'Non-admin save_recipe create'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      select public.save_recipe(
        'a4000000-0000-4000-8000-000000000001',
        'a1000000-0000-4000-8000-000000000001',
        'a3000000-0000-4000-8000-000000000001',
        'family', 'Unauthorized RPC update', null, null, null, null, null, null,
        'dinner', array[]::text[], null,
        '[{"name":"Rice"}]'::jsonb, '[{"instruction":"Cook it"}]'::jsonb
      )
    $stmt$,
    '42501',
    'Not authorized',
    'Non-admin save_recipe update'
  );
end;
$$;

-- A household B admin cannot directly manage household A records or use the
-- RPC to create in A or update A's recipe by claiming household B.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'b2000000-0000-4000-8000-000000000001', true);

do $$
declare
  v_rows bigint;
begin
  if (select count(*) from public.recipes where household_id = 'a1000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'A household B user must not read household A recipes.';
  end if;
  if (select count(*) from public.recipe_ingredients where recipe_id = 'a4000000-0000-4000-8000-000000000001') <> 0
    or (select count(*) from public.recipe_instructions where recipe_id = 'a4000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'A household B user must not read household A child records.';
  end if;
  if (select count(*) from storage.objects where id in (
    'c2000000-0000-4000-8000-000000000001',
    'c2000000-0000-4000-8000-000000000002'
  )) <> 0 then
    raise exception 'A household B user must not read household A photos.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipes (
        id, household_id, owner_member_id, created_by, updated_by,
        visibility, name, meal_type
      )
      values (
        'a4000000-0000-4000-8000-000000000022',
        'a1000000-0000-4000-8000-000000000001',
        'a3000000-0000-4000-8000-000000000001',
        (select auth.uid()),
        (select auth.uid()),
        'family',
        'Cross-household unauthorized insert',
        'dinner'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Cross-household recipe insert'
  );

  update public.recipes
  set name = 'Cross-household unauthorized update', updated_by = (select auth.uid())
  where id = 'a4000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household recipe update unexpectedly affected a row.';
  end if;

  delete from public.recipes
  where id = 'a4000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household recipe delete unexpectedly affected a row.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipe_ingredients (recipe_id, position, ingredient_name)
      values ('a4000000-0000-4000-8000-000000000001', 3, 'Cross-household ingredient')
    $stmt$,
    '42501',
    'row-level security policy',
    'Cross-household ingredient insert'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into public.recipe_instructions (recipe_id, position, instruction)
      values ('a4000000-0000-4000-8000-000000000001', 3, 'Cross-household instruction')
    $stmt$,
    '42501',
    'row-level security policy',
    'Cross-household instruction insert'
  );

  update public.recipe_ingredients
  set ingredient_name = 'Cross-household update'
  where id = 'd2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household ingredient update unexpectedly affected a row.';
  end if;

  delete from public.recipe_ingredients
  where id = 'd2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household ingredient delete unexpectedly affected a row.';
  end if;

  update public.recipe_instructions
  set instruction = 'Cross-household update'
  where id = 'e2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household instruction update unexpectedly affected a row.';
  end if;

  delete from public.recipe_instructions
  where id = 'e2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household instruction delete unexpectedly affected a row.';
  end if;

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      select public.save_recipe(
        'a4000000-0000-4000-8000-000000000023',
        'a1000000-0000-4000-8000-000000000001',
        'a3000000-0000-4000-8000-000000000001',
        'family', 'Cross-household RPC create', null, null, null, null, null, null,
        'dinner', array[]::text[], null,
        '[{"name":"Rice"}]'::jsonb, '[{"instruction":"Cook it"}]'::jsonb
      )
    $stmt$,
    '42501',
    'Not authorized',
    'Cross-household save_recipe create'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      select public.save_recipe(
        'a4000000-0000-4000-8000-000000000001',
        'b1000000-0000-4000-8000-000000000001',
        'b3000000-0000-4000-8000-000000000001',
        'family', 'Cross-household RPC update', null, null, null, null, null, null,
        'dinner', array[]::text[], null,
        '[{"name":"Rice"}]'::jsonb, '[{"instruction":"Cook it"}]'::jsonb
      )
    $stmt$,
    '42501',
    'row-level security policy (USING expression) for table "recipes"',
    'Cross-household save_recipe update'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into storage.objects (id, bucket_id, name)
      values (
        'c2000000-0000-4000-8000-000000000007',
        'recipe-photos',
        'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/other-household-upload.webp'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Cross-household photo upload'
  );

  -- The household B prefix is authorized for this caller, but the recipe ID
  -- belongs to A. The upload policy must reject this mismatched path.
  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into storage.objects (id, bucket_id, name)
      values (
        'c2000000-0000-4000-8000-000000000008',
        'recipe-photos',
        'b1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/mismatched.webp'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Mismatched household/recipe photo path'
  );

  update storage.objects
  set name = name || '.overwrite'
  where id = 'c2000000-0000-4000-8000-000000000001';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'Cross-household photo metadata update unexpectedly affected a row.';
  end if;
end;
$$;

-- A household admin can upload at a valid existing recipe path. The app also
-- uploads before save_recipe creates a new recipe, so an absent recipe UUID is
-- permitted for this short staging window; failed saves clean up that object.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
begin
  insert into storage.objects (id, bucket_id, name)
  values (
    'c2000000-0000-4000-8000-000000000004',
    'recipe-photos',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/admin-upload.webp'
  );

  insert into storage.objects (id, bucket_id, name)
  values (
    'c2000000-0000-4000-8000-000000000005',
    'recipe-photos',
    'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000099/new-recipe-staging.webp'
  );

  perform recipe_library_security_test.assert_expected_denial(
    $stmt$
      insert into storage.objects (id, bucket_id, name)
      values (
        'c2000000-0000-4000-8000-000000000009',
        'recipe-photos',
        'a1000000-0000-4000-8000-000000000001/b4000000-0000-4000-8000-000000000001/wrong-recipe-household.webp'
      )
    $stmt$,
    '42501',
    'row-level security policy',
    'Admin upload with another household recipe ID'
  );
end;
$$;

-- Unreferenced uploads are intentionally hidden by the Storage SELECT policy.
-- Confirm both insertions as the test administrator, without weakening RLS.
reset role;
do $$
begin
  if (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000004') <> 1
    or (select count(*) from storage.objects where id = 'c2000000-0000-4000-8000-000000000005') <> 1 then
    raise exception 'Household admin should insert metadata at existing and new-recipe staging paths.';
  end if;
end;
$$;

-- save_recipe is tested as an RPC rather than inferred from direct table
-- permissions. Parent one creates; parent two updates that recipe. Parent two
-- then creates another recipe, which parent one updates.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
declare
  v_saved_id uuid;
begin
  v_saved_id := public.save_recipe(
    'a4000000-0000-4000-8000-000000000010',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'family', 'Recipe created by parent one', 'Created in test', null,
    10, 20, 4, 'Test cuisine', 'dinner', array['test'], null,
    '[{"name":"Rice","quantity":"1","unit":"cup"}]'::jsonb,
    '[{"instruction":"Cook the rice."}]'::jsonb
  );
  if v_saved_id is distinct from 'a4000000-0000-4000-8000-000000000010'::uuid then
    raise exception 'save_recipe did not return the supplied new recipe UUID.';
  end if;
  if (select created_by from public.recipes where id = v_saved_id) is distinct from (select auth.uid())
    or (select count(*) from public.recipe_ingredients where recipe_id = v_saved_id) <> 1
    or (select count(*) from public.recipe_instructions where recipe_id = v_saved_id) <> 1 then
    raise exception 'save_recipe did not create the recipe and child rows as expected.';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000002', true);

do $$
declare
  v_saved_id uuid;
begin
  v_saved_id := public.save_recipe(
    'a4000000-0000-4000-8000-000000000010',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'private', 'Recipe updated by parent two', 'Updated by second admin', null,
    15, 25, 5, 'Updated cuisine', 'dinner', array['updated'], null,
    '[{"name":"Brown rice","quantity":"2","unit":"cups"}]'::jsonb,
    '[{"instruction":"Simmer until tender."}]'::jsonb
  );
  if v_saved_id is distinct from 'a4000000-0000-4000-8000-000000000010'::uuid then
    raise exception 'Second admin could not update a recipe created by the first admin.';
  end if;
  if (select created_by from public.recipes where id = v_saved_id) is distinct from 'a2000000-0000-4000-8000-000000000001'::uuid
    or (select updated_by from public.recipes where id = v_saved_id) is distinct from (select auth.uid())
    or (select name from public.recipes where id = v_saved_id) is distinct from 'Recipe updated by parent two'
    or (select ingredient_name from public.recipe_ingredients where recipe_id = v_saved_id) is distinct from 'Brown rice'
    or (select instruction from public.recipe_instructions where recipe_id = v_saved_id) is distinct from 'Simmer until tender.' then
    raise exception 'save_recipe did not persist the second admin update.';
  end if;

  v_saved_id := public.save_recipe(
    'a4000000-0000-4000-8000-000000000011',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'family', 'Recipe created by parent two', null, null,
    null, null, 2, null, 'lunch', array[]::text[], null,
    '[{"name":"Beans"}]'::jsonb,
    '[{"instruction":"Warm the beans."}]'::jsonb
  );
  if v_saved_id is distinct from 'a4000000-0000-4000-8000-000000000011'::uuid
    or (select created_by from public.recipes where id = v_saved_id) is distinct from (select auth.uid()) then
    raise exception 'Second admin could not create a recipe through save_recipe.';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
declare
  v_saved_id uuid;
begin
  v_saved_id := public.save_recipe(
    'a4000000-0000-4000-8000-000000000011',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'family', 'Recipe updated by parent one', null, null,
    null, null, 3, null, 'lunch', array[]::text[], null,
    '[{"name":"Black beans"}]'::jsonb,
    '[{"instruction":"Serve warm."}]'::jsonb
  );
  if v_saved_id is distinct from 'a4000000-0000-4000-8000-000000000011'::uuid
    or (select created_by from public.recipes where id = v_saved_id) is distinct from 'a2000000-0000-4000-8000-000000000002'::uuid
    or (select updated_by from public.recipes where id = v_saved_id) is distinct from (select auth.uid()) then
    raise exception 'First admin could not update a recipe created by the second admin.';
  end if;
end;
$$;

-- Invalid JSON payloads must raise 22023. Invalid create leaves no recipe;
-- invalid update leaves the original recipe and children intact.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
begin
  begin
    perform public.save_recipe(
      'a4000000-0000-4000-8000-000000000030',
      'a1000000-0000-4000-8000-000000000001',
      'a3000000-0000-4000-8000-000000000001',
      'family', 'Invalid null ingredients', null, null, null, null, null, null,
      'dinner', array[]::text[], null,
      null::jsonb, '[{"instruction":"Valid step"}]'::jsonb
    );
    raise exception using errcode = 'P0001', message = 'save_recipe accepted SQL NULL ingredients.';
  exception
    when sqlstate '22023' then null;
  end;

  if exists (select 1 from public.recipes where id = 'a4000000-0000-4000-8000-000000000030')
    or exists (select 1 from public.recipe_ingredients where recipe_id = 'a4000000-0000-4000-8000-000000000030')
    or exists (select 1 from public.recipe_instructions where recipe_id = 'a4000000-0000-4000-8000-000000000030') then
    raise exception 'Invalid ingredient payload left partial recipe records.';
  end if;

  begin
    perform public.save_recipe(
      'a4000000-0000-4000-8000-000000000001',
      'a1000000-0000-4000-8000-000000000001',
      'a3000000-0000-4000-8000-000000000001',
      'family', 'Invalid instruction update', null, null, null, null, null, null,
      'dinner', array[]::text[], null,
      '[{"name":"Would otherwise replace"}]'::jsonb,
      '[{"instruction":"   "}]'::jsonb
    );
    raise exception using errcode = 'P0001', message = 'save_recipe accepted an empty instruction.';
  exception
    when sqlstate '22023' then null;
  end;

  if (select name from public.recipes where id = 'a4000000-0000-4000-8000-000000000001') is distinct from 'Shared test recipe'
    or (select ingredient_name from public.recipe_ingredients where id = 'd2000000-0000-4000-8000-000000000001') is distinct from 'Shared ingredient'
    or (select instruction from public.recipe_instructions where id = 'e2000000-0000-4000-8000-000000000001') is distinct from 'Shared instruction' then
    raise exception 'Invalid instruction payload left a partial update.';
  end if;
end;
$$;

-- Both admins can delete recipes created by the other parent. This also
-- checks the direct DELETE RLS policy after RPC create/update coverage.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000002', true);

do $$
declare
  v_rows bigint;
begin
  delete from public.recipes where id = 'a4000000-0000-4000-8000-000000000002';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'Second admin could not delete a recipe created by the first admin.';
  end if;

  delete from public.recipes where id = 'a4000000-0000-4000-8000-000000000010';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'Second admin could not delete a recipe created by the first admin through save_recipe.';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-4000-8000-000000000001', true);

do $$
declare
  v_rows bigint;
begin
  delete from public.recipes where id = 'a4000000-0000-4000-8000-000000000011';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'First admin could not delete a recipe created by the second admin.';
  end if;
end;
$$;

-- Verify all expected-denial probes left the original shared records intact.
reset role;
do $$
begin
  if not exists (
    select 1 from public.recipes
    where id = 'a4000000-0000-4000-8000-000000000001'
      and name = 'Shared test recipe'
  ) then
    raise exception 'Denied recipe updates or deletes changed the shared recipe.';
  end if;
  if not exists (
    select 1 from public.recipe_ingredients
    where id = 'd2000000-0000-4000-8000-000000000001'
      and ingredient_name = 'Shared ingredient'
  ) or not exists (
    select 1 from public.recipe_instructions
    where id = 'e2000000-0000-4000-8000-000000000001'
      and instruction = 'Shared instruction'
  ) then
    raise exception 'Denied child-row updates or deletes changed shared child records.';
  end if;
  if not exists (
    select 1 from storage.objects
    where id = 'c2000000-0000-4000-8000-000000000001'
      and name = 'a1000000-0000-4000-8000-000000000001/a4000000-0000-4000-8000-000000000001/shared.webp'
  ) then
    raise exception 'Denied photo metadata update changed the shared photo metadata.';
  end if;
  if exists (select 1 from public.recipes where id in (
    'a4000000-0000-4000-8000-000000000020',
    'a4000000-0000-4000-8000-000000000021',
    'a4000000-0000-4000-8000-000000000022',
    'a4000000-0000-4000-8000-000000000023'
  )) then
    raise exception 'An unauthorized direct or RPC recipe create left a recipe row.';
  end if;
  if exists (select 1 from storage.objects where id in (
    'c2000000-0000-4000-8000-000000000006',
    'c2000000-0000-4000-8000-000000000007',
    'c2000000-0000-4000-8000-000000000008',
    'c2000000-0000-4000-8000-000000000009'
  )) then
    raise exception 'An unauthorized or mismatched photo upload left a Storage object row.';
  end if;
end;
$$;

rollback;
