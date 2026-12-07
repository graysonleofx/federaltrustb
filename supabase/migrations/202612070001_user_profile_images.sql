alter table public.accounts
  add column if not exists profile_image text;

create or replace function public.get_my_profile_image()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select account.profile_image
  from public.accounts as account
  where account.id = auth.uid()
  limit 1;
$$;

create or replace function public.set_my_profile_image(p_profile_image text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  saved_profile_image text;
begin
  if current_user_id is null then
    raise exception 'Authentication is required to update a profile photo'
      using errcode = '28000';
  end if;

  if p_profile_image is not null
    and (
      length(p_profile_image) > 1048576
      or p_profile_image !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
    ) then
    raise exception 'The profile photo must be a JPEG image smaller than 1 MB'
      using errcode = '22023';
  end if;

  update public.accounts
  set profile_image = p_profile_image
  where id = current_user_id
  returning profile_image into saved_profile_image;

  if not found then
    raise exception 'The signed-in account profile could not be found'
      using errcode = 'P0002';
  end if;

  return saved_profile_image;
end;
$$;

revoke all on function public.get_my_profile_image() from public, anon;
revoke all on function public.set_my_profile_image(text) from public, anon;
grant execute on function public.get_my_profile_image() to authenticated;
grant execute on function public.set_my_profile_image(text) to authenticated;

notify pgrst, 'reload schema';
