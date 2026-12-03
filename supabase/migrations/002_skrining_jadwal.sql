-- Jalankan SETELAH schema.sql (Supabase > SQL Editor).

-- 1) Kolom untuk data klinis dari form verifikasi (tinggi, berat, IMT, paritas, jarak kehamilan, sumber data).
alter table public.skrining_preeklampsia
  add column if not exists data_klinis jsonb not null default '{}';

-- 2) Pembuatan jadwal ANC otomatis (server yang memutuskan, bukan klien).
--    Syarat : skrining TERBARU pasien berstatus 'tinggi' (>=1 risiko tinggi atau >=2 risiko sedang, dihitung trigger).
--    Jadwal : tiap 2 minggu mulai usia kehamilan 20 minggu (20,22,24,26), lalu tiap 1 minggu mulai 28 minggu (28..40).
--    Usia   : p_usia_minggu bila diisi, selain itu dihitung dari HPHT pada profil.
--    Aman diulang: minggu yang sudah ada tidak digandakan. RLS jadwal_anc tetap mengunci ibu dari INSERT langsung.
create or replace function public.buat_jadwal_anc(p_pasien uuid, p_usia_minggu int default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_usia int; v_hpht date; v_status text; v_n int;
begin
  if not public.boleh_lihat(p_pasien) then
    raise exception 'Tidak berhak membuat jadwal untuk pasien ini.';
  end if;

  select status_risiko into v_status from public.skrining_preeklampsia
   where pasien_id = p_pasien order by created_at desc limit 1;
  if v_status is distinct from 'tinggi' then
    raise exception 'Jadwal otomatis hanya untuk skrining berstatus Rujuk Terencana (risiko tinggi).';
  end if;

  select hpht into v_hpht from public.profiles where id = p_pasien;
  v_usia := coalesce(p_usia_minggu, case when v_hpht is not null then floor((current_date - v_hpht) / 7.0)::int end);
  if v_usia is null or v_usia < 0 or v_usia > 42 then
    raise exception 'Usia kehamilan tidak diketahui. Isi HPHT atau usia kehamilan (0-42 minggu).';
  end if;

  insert into public.jadwal_anc (pasien_id, tanggal_rencana, minggu_kehamilan, status_kunjungan, dibuat_oleh)
  select p_pasien, current_date + ((s.w - v_usia) * 7), s.w, 'terjadwal', auth.uid()
  from (select generate_series(20, 27, 2) as w union all select generate_series(28, 40)) s
  where s.w >= v_usia
    and not exists (select 1 from public.jadwal_anc j where j.pasien_id = p_pasien and j.minggu_kehamilan = s.w);

  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke execute on function public.buat_jadwal_anc(uuid, int) from public, anon;
grant execute on function public.buat_jadwal_anc(uuid, int) to authenticated;
