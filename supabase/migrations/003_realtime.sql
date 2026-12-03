-- Jalankan setelah 002. rujukan dan pesan_konsultasi sudah masuk publikasi realtime di schema.sql.
-- Tambahan: pantauan tanda bahaya (red flag) agar langsung terlihat di dasbor nakes.
-- Bila muncul error "already member of publication", abaikan (artinya sudah terdaftar).
alter publication supabase_realtime add table public.ceklist_tanda_bahaya;
-- Realtime tetap tunduk pada RLS: pengguna hanya menerima perubahan pada baris yang boleh ia baca.
