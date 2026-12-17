-- Jalankan SETELAH membuat user di Authentication > Users. Ganti emailnya.
insert into public.admins select id from auth.users where email = 'EMAIL-ADMIN-ANDA';
