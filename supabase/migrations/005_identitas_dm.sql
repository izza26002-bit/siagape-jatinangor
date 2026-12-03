-- Jalankan SETELAH 004. Jalankan sekali saja.
-- Melengkapi halaman "Identitas (Diisi oleh ibu)", "Riwayat Singkat Kesehatan Ibu",
-- kolom "Kesimpulan" pada skrining preeklampsia, dan "Skrining Diabetes Melitus Gestasional 24-28 minggu" (Buku KIA 2024).

-- =========================================================
-- 1) Identitas ibu (kolom "Ibu")
-- =========================================================
alter table public.profiles
  add column tempat_lahir text,
  add column pendidikan text,
  add column pekerjaan text,
  add column faskes_rujukan_id uuid references public.faskes(id),       -- Fasilitas Kesehatan Rujukan
  add column puskesmas_domisili_id uuid references public.faskes(id),   -- Primer: Puskesmas Domisili
  add column asuransi_lain text,
  add column asuransi_lain_nomor text,
  add column asuransi_lain_berlaku date,
  add column no_reg_kohort_ibu text,
  add column no_reg_kohort_bayi text,
  add column no_reg_kohort_balita text,                                  -- No. Reg. Kohort Balita dan Anak Pra-Sekolah
  add column no_catatan_medik_rs text,                                   -- Sekunder: No. Catatan Medik RS
  add column jumlah_anak_hidup smallint,                                 -- Riwayat singkat: Jumlah Anak Lahir Hidup
  add column riwayat_penyakit_ibu text;                                  -- Riwayat singkat: Riwayat Penyakit Ibu

alter table public.profiles
  add constraint profiles_teks_len check (
    coalesce(char_length(tempat_lahir), 0) <= 100 and coalesce(char_length(pendidikan), 0) <= 50 and
    coalesce(char_length(pekerjaan), 0) <= 100 and coalesce(char_length(asuransi_lain), 0) <= 100 and
    coalesce(char_length(asuransi_lain_nomor), 0) <= 50 and coalesce(char_length(no_reg_kohort_ibu), 0) <= 50 and
    coalesce(char_length(no_reg_kohort_bayi), 0) <= 50 and coalesce(char_length(no_reg_kohort_balita), 0) <= 50 and
    coalesce(char_length(no_catatan_medik_rs), 0) <= 50 and coalesce(char_length(riwayat_penyakit_ibu), 0) <= 500),
  add constraint profiles_anak_hidup check (jumlah_anak_hidup is null or jumlah_anak_hidup between 0 and 20);

-- =========================================================
-- 2) Identitas suami/keluarga (kolom "Suami/Keluarga")
--    Kolom "Anak" pada KIA baru relevan setelah bayi lahir; belum dibuat.
-- =========================================================
create table public.keluarga_ibu (
  pasien_id uuid primary key references public.profiles(id) on delete cascade,
  nama text, nik text, no_jkn text, faskes_tk1 text, faskes_rujukan text,
  tempat_lahir text, tanggal_lahir date, pendidikan text, pekerjaan text,
  alamat text, telepon text, golongan_darah text,
  asuransi_lain text, asuransi_lain_nomor text, asuransi_lain_berlaku date,
  updated_at timestamptz not null default now(),
  constraint keluarga_nik check (nik is null or nik ~ '^[0-9]{16}$'),
  constraint keluarga_jkn check (no_jkn is null or no_jkn ~ '^[0-9]{13}$'),
  constraint keluarga_telp check (telepon is null or telepon ~ '^\+?[0-9]{8,15}$'),
  constraint keluarga_gol check (golongan_darah is null or golongan_darah in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  constraint keluarga_len check (
    coalesce(char_length(nama), 0) <= 100 and coalesce(char_length(faskes_tk1), 0) <= 100 and
    coalesce(char_length(faskes_rujukan), 0) <= 100 and coalesce(char_length(tempat_lahir), 0) <= 100 and
    coalesce(char_length(pendidikan), 0) <= 50 and coalesce(char_length(pekerjaan), 0) <= 100 and
    coalesce(char_length(alamat), 0) <= 300 and coalesce(char_length(asuransi_lain), 0) <= 100 and
    coalesce(char_length(asuransi_lain_nomor), 0) <= 50)
);
alter table public.profiles add constraint profiles_telp check (no_wa is null or no_wa ~ '^\+?[0-9]{8,15}$') not valid;

alter table public.keluarga_ibu enable row level security;
create policy keluarga_baca on public.keluarga_ibu for select to authenticated using (public.boleh_lihat(pasien_id));
create policy keluarga_tambah on public.keluarga_ibu for insert to authenticated with check (pasien_id = auth.uid());
create policy keluarga_ubah on public.keluarga_ibu for update to authenticated
  using (pasien_id = auth.uid()) with check (pasien_id = auth.uid());
revoke all on public.keluarga_ibu from anon, authenticated;
grant select, insert, update on public.keluarga_ibu to authenticated;

-- =========================================================
-- 3) Kolom "Kesimpulan" pada lembar Skrining Preeklampsia
-- =========================================================
alter table public.skrining_preeklampsia
  add column kesimpulan text check (kesimpulan is null or char_length(kesimpulan) <= 1000);

-- =========================================================
-- 4) Skrining Diabetes Melitus Gestasional (usia kehamilan 24-28 minggu)
--    Hasil dicatat apa adanya; interpretasi dan tindak lanjut oleh dokter (tidak ada ambang otomatis).
-- =========================================================
create table public.skrining_dm_gestasional (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.profiles(id) on delete cascade,
  diisi_oleh uuid default auth.uid() references public.profiles(id),
  tanggal_periksa date not null default current_date,
  usia_kehamilan_minggu smallint check (usia_kehamilan_minggu is null or usia_kehamilan_minggu between 0 and 42),
  gdp_mg_dl numeric(5,1) check (gdp_mg_dl is null or gdp_mg_dl between 20 and 600),       -- Gula Darah Puasa
  gdp_tindak_lanjut text check (gdp_tindak_lanjut is null or char_length(gdp_tindak_lanjut) <= 500),
  gd2pp_mg_dl numeric(5,1) check (gd2pp_mg_dl is null or gd2pp_mg_dl between 20 and 600), -- Gula Darah 2 Jam Post Prandial
  gd2pp_tindak_lanjut text check (gd2pp_tindak_lanjut is null or char_length(gd2pp_tindak_lanjut) <= 500),
  dokter_pemeriksa text check (dokter_pemeriksa is null or char_length(trim(dokter_pemeriksa)) between 2 and 100),
  terverifikasi boolean not null default false,
  created_at timestamptz not null default now(),
  check (gdp_mg_dl is not null or gd2pp_mg_dl is not null)
);
create index on public.skrining_dm_gestasional (pasien_id, tanggal_periksa desc);

create or replace function public.jaga_dm() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and (new.dokter_pemeriksa is null or char_length(trim(new.dokter_pemeriksa)) < 2) then
    raise exception 'Nama dokter pemeriksa wajib diisi.';
  end if;
  new.terverifikasi := coalesce(public.my_role() = 'nakes', false);
  return new;
end $$;
create trigger dm_guard before insert or update on public.skrining_dm_gestasional
for each row execute function public.jaga_dm();

alter table public.skrining_dm_gestasional enable row level security;
create policy dm_baca on public.skrining_dm_gestasional for select to authenticated using (public.boleh_lihat(pasien_id));
create policy dm_tambah on public.skrining_dm_gestasional for insert to authenticated with check (
  pasien_id = auth.uid() or (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id)));
create policy dm_ubah_nakes on public.skrining_dm_gestasional for update to authenticated
  using (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id))
  with check (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id));
revoke all on public.skrining_dm_gestasional from anon, authenticated;
grant select, insert, update on public.skrining_dm_gestasional to authenticated;
