-- Publik: hanya baca. Ubah data: hanya akun yang terdaftar di tabel admins.
create function public.is_admin() returns boolean language sql security definer set search_path = '' stable
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
alter table public.admins enable row level security;

do $$ declare t text; begin
  foreach t in array array['buckets','folders','files','activities'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy baca on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy kelola on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy edu_baca on storage.objects for select to anon, authenticated
  using (bucket_id in (select name from public.buckets));
create policy edu_kelola on storage.objects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy edu_bucket on storage.buckets for all to authenticated using (public.is_admin()) with check (public.is_admin());
