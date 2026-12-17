# EduCloud Bucket Storage
Aplikasi web penyimpanan dokumen akademik terpusat (UAS Cloud Computing).
**Teknologi:** HTML, CSS, JavaScript, Supabase (PostgreSQL, Storage, Auth), GitHub, Vercel.

## Arsitektur
```mermaid
flowchart LR
  U[Browser] -->|HTTPS| V[Vercel: HTML/CSS/JS]
  U -->|login| A[Supabase Auth]
  U -->|metadata| D[(PostgreSQL + RLS)]
  U -->|file| S[(Supabase Storage)]
  G[GitHub] -->|auto deploy| V
```
## Database
| Tabel | Isi |
|---|---|
| buckets | name, description, created_at |
| folders | id, bucket_name, folder_path |
| files | id, bucket_name, folder_path, file_name, file_type, file_size, storage_path, created_at |
| activities | id, action, detail, created_at |
| admins | user_id |

## Setup Supabase
1. Buat akun dan **New project** di supabase.com (region Singapore).
2. **SQL Editor**: jalankan `supabase/schema.sql`, lalu `supabase/policies.sql`. Keduanya sekali saja, berurutan. 5 bucket, folder, dan policy otomatis dibuat.
3. **Authentication > Users > Add user**: buat email dan password admin (centang Auto Confirm). Matikan pendaftaran publik (Allow new users to sign up).
4. Ganti email di `supabase/admin.sql`, lalu jalankan.
5. Isi `js/config.js` dengan Project URL dan anon/publishable key. **Jangan** pakai service_role/secret key.

## Deploy ke Vercel
1. Buat repository di GitHub.
2. Unggah seluruh isi folder ini (`index.html` harus di root): **Add file > Upload files**, atau:
   `git init && git add . && git commit -m "EduCloud" && git branch -M main && git remote add origin URL-REPO && git push -u origin main`
3. Di vercel.com login dengan GitHub, **Add New > Project**, pilih repository.
4. Framework Preset: **Other**. Build Command dan Output Directory dibiarkan kosong. Klik **Deploy**.
5. Salin URL `https://nama-project.vercel.app`, uji di jendela incognito. Setiap push berikutnya otomatis ter-deploy.

## Cara pakai
- **Bucket:** masuk admin > "Buat bucket". Hapus lewat "Hapus Bucket" (konfirmasi dengan mengetik nama).
- **Folder:** buka bucket > "Buat Folder". Navigasi lewat breadcrumb.
- **Upload:** buka folder tujuan > "Upload File" atau seret file (PDF, DOCX, XLSX, JPG, JPEG, PNG; maks. 10 MB).
- **Cari:** ketik nama file, bucket, atau folder di kolom pencarian.
- Pengunjung tanpa login dapat melihat, mencari, dan mengunduh. Karena akses publik, **pakai data contoh, bukan data pribadi asli**.

## Checklist pengujian
File contoh ada di `contoh-file/` (belum terunggah; unggah sendiri). Screenshot tiap baris untuk laporan.

- [ ] bucket-akademik berisi minimal 3 file
- [ ] bucket-dosen berisi minimal 3 file
- [ ] bucket-materi berisi minimal 3 file
- [ ] bucket-administrasi berisi minimal 3 file
- [ ] bucket-arsip berisi minimal 3 file
- [ ] Buat dan hapus folder serta bucket uji
- [ ] Upload lewat tombol dan drag and drop
- [ ] Cari nama yang ada (lokasi tampil) dan yang tidak ada (pesan "tidak ditemukan")
- [ ] Detail, preview, unduh, hapus file
- [ ] Sort, filter, Grid/List, tampilan HP
- [ ] Tanpa login tidak ada tombol ubah data
- [ ] URL Vercel terbuka dari perangkat lain

## Batasan
Data yang dimuat maksimal 1000 baris per tabel. Kapasitas 1 GB di aplikasi adalah angka acuan paket gratis.
