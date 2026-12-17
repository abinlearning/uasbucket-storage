# Bucket Storage Cloud — UAS Cloud Computing (Next.js 15)

Aplikasi web simulasi **Bucket Storage** berbasis *cloud* untuk pengelolaan dokumen akademik institusi pendidikan (data mahasiswa, dosen, materi, administrasi, dan arsip).

## Fitur Sesuai Ketentuan UAS
1. **Bucket Storage (15%)**: Buat & hapus bucket, plus tombol 1-klik **"Muat 5 Bucket Wajib UAS"** (`bucket-akademik`, `bucket-dosen`, `bucket-materi`, `bucket-administrasi`, `bucket-arsip`).
2. **Struktur Folder (20%)**: Buat folder & subfolder bersarang dengan navigasi *breadcrumb*. Seed otomatis membuat folder contoh (`Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`, `Data_Dosen`, `RPS`, `Materi_Pengajaran`, dll).
3. **Upload File (15%)**: Mendukung **drag and drop** dan tombol **Unggah file** untuk format `PDF`, `DOCX`, `XLSX`, dan `JPG` (maks. 4 MB per file).
4. **Pencarian (20%)**: Pencarian nama file/folder di bucket aktif maupun di seluruh bucket (*Semua*).
5. **Deploy Cloud Publik (30%)**: Siap di-deploy ke **Vercel** dengan **Neon Serverless PostgreSQL** (dan dukungan opsional **Vercel Blob**).

## Cara Menjalankan di Lokal (Windows CMD)
1. Ekstrak file `.zip` ke folder baru, misalnya `C:\bucket-storage-uas`.
2. Buka Command Prompt di folder tersebut lalu install dependensi:
   ```cmd
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dari dashboard Neon PostgreSQL:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
   ```
4. Buat tabel di database dan isi 5 bucket wajib UAS:
   ```cmd
   npx prisma db push
   npm run db:seed
   ```
5. Jalankan server pengembangan:
   ```cmd
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Cara Push ke GitHub & Deploy ke Vercel
```cmd
git init
git add .
git commit -m "feat: initial cloud bucket storage UAS"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
Di **Vercel**:
1. Import repository GitHub yang baru kamu push.
2. Di bagian **Environment Variables**, tambahkan:
   - `DATABASE_URL` (wajib, salin dari Neon).
   - `BLOB_READ_WRITE_TOKEN` (opsional; jika tidak diisi, file otomatis tersimpan persisten di database PostgreSQL).
3. Klik **Deploy**. Setelah live, jika database masih kosong, cukup klik tombol **"Muat 5 Bucket Wajib UAS"** langsung di halaman web.
