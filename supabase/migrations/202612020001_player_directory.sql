-- Atomic profile renames/deletions across scorebooks this user may access.
-- No public access and no destructive schema changes.
create or replace function public.save_scorebook_profiles(updates jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare item jsonb; affected integer;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 if jsonb_typeof(updates) <> 'array' or jsonb_array_length(updates) > 100 then raise exception 'Invalid updates'; end if;
 -- Stable lock order avoids deadlocks; revision checks prevent stale overwrites.
 for item in select value from jsonb_array_elements(updates) order by value->>'id' loop
  update public.scorebooks set data=item->'data', revision=revision+1
   where id=(item->>'id')::uuid and revision=(item->>'revision')::bigint;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Scorebook changed or access denied. Refresh and retry.'; end if;
 end loop;
end;
$$;
revoke all on function public.save_scorebook_profiles(jsonb) from public,anon;
grant execute on function public.save_scorebook_profiles(jsonb) to authenticated;
