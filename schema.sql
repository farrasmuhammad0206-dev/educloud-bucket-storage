create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.buckets (name text primary key, description text not null default '', created_at timestamptz default now());
create table public.folders (
  id bigint generated always as identity primary key,
  bucket_name text not null references public.buckets on delete cascade,
  folder_path text not null, unique (bucket_name, folder_path));
create table public.files (
  id bigint generated always as identity primary key,
  bucket_name text not null references public.buckets on delete cascade,
  folder_path text not null default '', file_name text not null, file_type text not null,
  file_size bigint not null, storage_path text not null,
  created_at timestamptz not null default now(), unique (bucket_name, storage_path));
create table public.activities (id bigint generated always as identity primary key, action text not null, detail text, created_at timestamptz not null default now());

-- 5 bucket wajib (storage + metadata)
insert into public.buckets (name, description) values
 ('bucket-akademik','Penyimpanan data mahasiswa'), ('bucket-dosen','Penyimpanan data dosen'),
 ('bucket-materi','Penyimpanan materi perkuliahan'), ('bucket-administrasi','Dokumen administrasi'),
 ('bucket-arsip','Penyimpanan arsip akademik');
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select name, name, false, 10485760, array['application/pdf','image/jpeg','image/png',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
from public.buckets on conflict (id) do nothing;

insert into public.folders (bucket_name, folder_path)
select b, unnest(string_to_array(f, ',')) from (values
 ('bucket-akademik','Data_Mahasiswa,Data_Nilai,Kartu_Rencana_Studi,Transkrip_Nilai'),
 ('bucket-dosen','Data_Dosen,RPS,Materi_Pengajaran'),
 ('bucket-materi','Materi_Kuliah,Modul,Presentasi,Tugas'),
 ('bucket-administrasi','Surat_Menyurat,Dokumen_Keuangan,Dokumen_Kampus'),
 ('bucket-arsip','Arsip_Akademik,Arsip_Mahasiswa,Arsip_Dosen')) v(b, f);
