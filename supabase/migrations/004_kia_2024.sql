-- Jalankan SETELAH 001 (schema.sql), 002, dan 003. Jalankan sekali saja.
-- Menyesuaikan database dengan Buku KIA 2024.

-- =========================================================
-- 1) Identitas ibu pada profiles
-- =========================================================
alter table public.profiles
  add column nik text,
  add column no_jkn text,
  add column tanggal_lahir date,
  add column alamat_domisili text,
  add column golongan_darah text,
  add column gravida smallint,
  add column partus smallint,
  add column abortus smallint,
  add column tinggi_badan_cm numeric(5,1),
  add column berat_badan_pra_hamil_kg numeric(5,1);

alter table public.profiles
  add constraint profiles_nik_fmt check (nik is null or nik ~ '^[0-9]{16}$'),
  add constraint profiles_jkn_fmt check (no_jkn is null or no_jkn ~ '^[0-9]{13}$'),
  add constraint profiles_lahir_min check (tanggal_lahir is null or tanggal_lahir >= date '1940-01-01'),
  add constraint profiles_alamat_len check (alamat_domisili is null or char_length(alamat_domisili) <= 300),
  add constraint profiles_gol_darah check (golongan_darah is null or golongan_darah in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  add constraint profiles_gpa_range check (
    (gravida is null or gravida between 0 and 20) and (partus is null or partus between 0 and 20) and (abortus is null or abortus between 0 and 20)),
  add constraint profiles_gpa_logis check (gravida is null or gravida >= coalesce(partus, 0) + coalesce(abortus, 0)),
  add constraint profiles_tb_range check (tinggi_badan_cm is null or tinggi_badan_cm between 100 and 220),
  add constraint profiles_bb_range check (berat_badan_pra_hamil_kg is null or berat_badan_pra_hamil_kg between 25 and 250);

-- IMT dihitung otomatis oleh database (kg / m^2)
alter table public.profiles
  add column imt numeric(5,1) generated always as (
    case when tinggi_badan_cm > 0 and berat_badan_pra_hamil_kg > 0
      then round(berat_badan_pra_hamil_kg / ((tinggi_badan_cm / 100) * (tinggi_badan_cm / 100)), 1) end
  ) stored;

-- =========================================================
-- 2) Skrining Preeklampsia (usia kehamilan < 20 minggu)
-- =========================================================
alter table public.skrining_preeklampsia
  add column nama_pemeriksa text,
  add column tanggal_pemeriksaan date default current_date,
  add column usia_kehamilan_minggu smallint,
  add column proteinuria_dipstik_1 text,
  add column proteinuria_dipstik_2 text,
  add column proteinuria_kuantitatif_mg_24j numeric(7,1);

alter table public.skrining_preeklampsia
  add constraint skrining_pemeriksa_len check (nama_pemeriksa is null or char_length(trim(nama_pemeriksa)) between 2 and 100),
  add constraint skrining_usia_hamil check (usia_kehamilan_minggu is null or usia_kehamilan_minggu between 0 and 42),
  add constraint skrining_dipstik_1 check (proteinuria_dipstik_1 is null or proteinuria_dipstik_1 in ('negatif','trace','+1','+2','+3','+4')),
  add constraint skrining_dipstik_2 check (proteinuria_dipstik_2 is null or proteinuria_dipstik_2 in ('negatif','trace','+1','+2','+3','+4')),
  add constraint skrining_kuant check (proteinuria_kuantitatif_mg_24j is null or proteinuria_kuantitatif_mg_24j >= 0);

create or replace function public.dipstik_level(t text) returns int
language sql immutable as
$$ select case t when 'negatif' then 0 when 'trace' then 1 when '+1' then 2 when '+2' then 3 when '+3' then 4 when '+4' then 5 end $$;

-- Aturan skrining sesuai lembar KIA 2024 (dihitung server, tidak bisa dipalsukan klien):
--  Risiko sedang (9 kriteria): 7 anamnesis + MAP > 90 mmHg + proteinuria
--  Risiko tinggi (7 kriteria)
--  Rujuk terencana bila >= 2 risiko sedang dan/atau >= 1 risiko tinggi
--  MAP = ((2 x diastolik) + sistolik) / 3 ; batas KIA: > 90 (PNPK menulis >= 90)
--  Proteinuria positif: urin celup > +1 (yaitu +2 atau lebih) pada 2x pemeriksaan, atau kuantitatif >= 300 mg/24 jam
--  Emergensi: TD >= 160/110 mmHg
create or replace function public.hitung_skrining() returns trigger
language plpgsql security definer set search_path = public as $$
declare n_sedang int; n_tinggi int; prot boolean;
begin
  if tg_op = 'INSERT' and (new.nama_pemeriksa is null or char_length(trim(new.nama_pemeriksa)) < 2) then
    raise exception 'Nama pemeriksa wajib diisi.';
  end if;

  new.map_score := case when new.td_sistolik is not null
    then round((2 * new.td_diastolik + new.td_sistolik) / 3.0, 1) end;

  prot := coalesce(public.dipstik_level(new.proteinuria_dipstik_1) >= 3 and public.dipstik_level(new.proteinuria_dipstik_2) >= 3, false)
          or coalesce(new.proteinuria_kuantitatif_mg_24j >= 300, false);

  n_sedang := jsonb_array_length(new.faktor_risiko_sedang);
  n_tinggi := jsonb_array_length(new.faktor_risiko_tinggi);
  if coalesce(new.map_score > 90, false) and not (new.faktor_risiko_sedang ? 'map_90') then n_sedang := n_sedang + 1; end if;
  if prot and not (new.faktor_risiko_sedang ? 'proteinuria') then n_sedang := n_sedang + 1; end if;

  new.status_risiko := case
    when n_tinggi >= 1 or n_sedang >= 2 then 'tinggi'
    when n_sedang = 1 then 'sedang'
    else 'rendah' end;
  new.status_emergensi := coalesce(new.td_sistolik >= 160 or new.td_diastolik >= 110, false);
  new.terverifikasi := coalesce(public.my_role() = 'nakes', false);
  return new;
end $$;

-- =========================================================
-- 3) Pemantauan mingguan (Lembar Pemantauan Ibu Hamil, Trimester 1-3)
-- =========================================================
alter table public.ceklist_tanda_bahaya
  add column pemeriksaan_kehamilan boolean not null default false,  -- kolom Pelayanan Kesehatan: Pemeriksaan kehamilan
  add column kelas_ibu_hamil boolean not null default false,        -- kolom Pelayanan Kesehatan: Kelas ibu hamil
  add column perlu_periksa boolean not null default false;          -- ada kondisi tercentang: KIA menyuruh segera periksa

create or replace function public.hitung_red_flag() returns trigger
language plpgsql as $$
begin
  -- red flag = tanda bahaya obstetri/preeklampsia (darurat)
  new.is_red_flag := new.gejala_tercentang ?| array[
    'sakit_kepala_berat','pandangan_kabur','nyeri_ulu_hati','bengkak_mendadak','gerakan_janin_berkurang',
    'nyeri_perut_hebat','keluar_cairan','kejang','sesak_berat','perdarahan','mual_muntah_hebat','ketuban_pecah_tanpa_kontraksi'];
  -- perlu periksa = setiap kondisi pada lembar pemantauan KIA (segera periksa ke Puskesmas/Rumah Sakit)
  new.perlu_periksa := jsonb_array_length(new.gejala_tercentang) > 0;
  return new;
end $$;

update public.ceklist_tanda_bahaya set gejala_tercentang = gejala_tercentang; -- hitung ulang baris lama

-- Catatan: NIK, No. JKN, dan alamat adalah data pribadi sensitif. Policy profil_baca yang ada membuat
-- nakes di faskes yang sama dan RS (yang menerima rujukan) dapat membaca baris profil pasien, termasuk kolom ini.
-- Pertimbangkan membatasi kolom tertentu (view/RPC) dan mengenkripsi NIK sebelum dipakai nyata.
