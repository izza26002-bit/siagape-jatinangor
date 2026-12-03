-- Jalankan SETELAH 005. Jalankan sekali saja.
-- Mengubah skrining menjadi 3 Modul Klinis (anamnesis, pemeriksaan fisik, penunjang) dengan triase 3 warna,
-- disimpan sebagai JSONB pada skrining_preeklampsia. Menggantikan form Skrining DM Gestasional terpisah
-- dan tabel penilaian_klinis (bila sebelumnya sempat dibuat).

-- =========================================================
-- 1) Kolom baru pada skrining_preeklampsia
-- =========================================================
alter table public.skrining_preeklampsia
  add column data_anamnesis jsonb not null default '{}' check (jsonb_typeof(data_anamnesis) = 'object'),
  add column data_fisik jsonb not null default '{}' check (jsonb_typeof(data_fisik) = 'object'),
  add column data_penunjang jsonb not null default '{}' check (jsonb_typeof(data_penunjang) = 'object'),
  add column kategori_triase text check (kategori_triase in ('hijau', 'kuning', 'merah')),
  add column alasan_triase jsonb not null default '[]' check (jsonb_typeof(alasan_triase) = 'array'),
  add column rekomendasi_klinis text;

-- =========================================================
-- 2) Mesin triase (server = penentu akhir). Harus selaras dengan nilaiKlinis() di lib/triase.js.
--   MERAH : usia hamil >= 20 mgg dengan TD >= 140/90 | TD >= 160/110 kapan saja | >= 1 red flag (>= 20 mgg)
--           | proteinuria >= +1 (atau rasio P/K >= 0,3) disertai hipertensi | trombosit < 100.000
--           | kreatinin > 1,1 | SGOT/SGPT >= 80 U/L (2x batas atas 40) | sFlt-1/PlGF > 85 (>= 20 mgg)
--   KUNING: >= 1 faktor tinggi | >= 2 faktor sedang | MAP >= 90 pada < 20 mgg | skrining kombinasi T1 abnormal
--           | sFlt-1/PlGF > 38 (>= 20 mgg)
--   HIJAU : selain itu
--  Faktor tinggi: 5 checkbox + kehamilan multipel.
--  Faktor sedang: usia >= 35, nulipara (P0), IVF, IMT >= 30, MAP >= 90 (< 20 mgg) + 5 checkbox.
-- =========================================================
create or replace function public.jnum(j jsonb, k text) returns numeric
language sql immutable as
$$ select case when jsonb_typeof(j -> k) = 'number' then (j ->> k)::numeric end $$;

create or replace function public.hitung_skrining() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c_map_sendiri_kuning constant boolean := true;  -- false = MAP >= 90 hanya dihitung sebagai 1 faktor sedang
  a jsonb := coalesce(new.data_anamnesis, '{}'::jsonb);
  f jsonb := coalesce(new.data_fisik, '{}'::jsonb);
  p jsonb := coalesce(new.data_penunjang, '{}'::jsonb);
  gw int; sys numeric; dia numeric; map numeric; imt numeric;
  tg jsonb; sed jsonb; nt int; ns int;
  ht boolean; krisis boolean; dini boolean; lanjut boolean;
  prot boolean; organ boolean; komb boolean; flag boolean; merah boolean; kuning boolean;
begin
  gw := coalesce(new.usia_kehamilan_minggu, public.jnum(a, 'usia_kehamilan_minggu')::int);
  if gw is null or gw < 0 or gw > 42 then raise exception 'Usia kehamilan wajib diisi (0 sampai 42 minggu).'; end if;
  new.usia_kehamilan_minggu := gw;

  if tg_op = 'INSERT' and new.nama_pemeriksa is null and public.my_role() in ('nakes', 'rumah_sakit') then
    select nama into new.nama_pemeriksa from public.profiles where id = auth.uid();
  end if;

  sys := public.jnum(f, 'sbp'); dia := public.jnum(f, 'dbp');
  new.td_sistolik := sys::smallint; new.td_diastolik := dia::smallint;
  map := case when sys is not null and dia is not null then round((sys + 2 * dia) / 3.0, 1) end;
  imt := case when public.jnum(f, 'bb_kg') > 0 and public.jnum(f, 'tb_cm') > 0
    then round(public.jnum(f, 'bb_kg') / ((public.jnum(f, 'tb_cm') / 100.0) * (public.jnum(f, 'tb_cm') / 100.0)), 1) end;
  new.map_score := map;
  new.data_fisik := f || jsonb_build_object('map', map, 'imt', imt);

  dini := gw < 20; lanjut := not dini;
  ht := coalesce(sys >= 140 or dia >= 90, false);
  krisis := coalesce(sys >= 160 or dia >= 110, false);

  tg := case when jsonb_typeof(a -> 'faktor_tinggi') = 'array' then a -> 'faktor_tinggi' else '[]'::jsonb end;
  if a ->> 'jumlah_janin' = 'multipel' then tg := tg || to_jsonb('multipel'::text); end if;
  sed := case when jsonb_typeof(a -> 'faktor_sedang') = 'array' then a -> 'faktor_sedang' else '[]'::jsonb end;
  if coalesce(public.jnum(a, 'usia_ibu') >= 35, false) then sed := sed || to_jsonb('usia_35'::text); end if;
  if coalesce(public.jnum(a, 'partus') = 0, false) then sed := sed || to_jsonb('nulipara'::text); end if;
  if a ->> 'metode_konsepsi' = 'art' then sed := sed || to_jsonb('ivf'::text); end if;
  if coalesce(imt >= 30, false) then sed := sed || to_jsonb('imt_30'::text); end if;
  if dini and coalesce(map >= 90, false) then sed := sed || to_jsonb('map_90'::text); end if;
  new.faktor_risiko_tinggi := tg; new.faktor_risiko_sedang := sed;
  nt := jsonb_array_length(tg); ns := jsonb_array_length(sed);

  prot := coalesce(public.dipstik_level(p ->> 'protein_urin') >= 2, false) or coalesce(public.jnum(p, 'upcr') >= 0.3, false);
  organ := (prot and ht) or coalesce(public.jnum(p, 'trombosit') < 100000, false) or coalesce(public.jnum(p, 'kreatinin') > 1.1, false)
           or coalesce(public.jnum(p, 'sgot') >= 80, false) or coalesce(public.jnum(p, 'sgpt') >= 80, false);
  komb := coalesce((p ->> 'uta_pi_abnormal')::boolean, false) or coalesce((p ->> 'plgf_abnormal')::boolean, false)
          or coalesce(public.jnum(p, 'pappa_mom') < 0.4, false);
  flag := lanjut and case when jsonb_typeof(a -> 'red_flags') = 'array' then jsonb_array_length(a -> 'red_flags') > 0 else false end;

  merah := (lanjut and ht) or krisis or flag or organ or (lanjut and coalesce(public.jnum(p, 'sflt_plgf') > 85, false));
  kuning := nt >= 1 or ns >= 2 or komb or (lanjut and coalesce(public.jnum(p, 'sflt_plgf') > 38, false))
            or (c_map_sendiri_kuning and dini and coalesce(map >= 90, false));

  new.kategori_triase := case when merah then 'merah' when kuning then 'kuning' else 'hijau' end;
  new.status_risiko := case when merah or kuning then 'tinggi' when ns = 1 then 'sedang' else 'rendah' end;  -- kompatibel dengan fitur lama
  new.status_emergensi := merah;
  new.rekomendasi_klinis := case new.kategori_triase
    when 'merah' then 'MERAH (suspek preeklampsia / gawat darurat): rujuk SEGERA ke fasilitas rujukan (PONEK/RS) untuk evaluasi diagnosis dan tata laksana kegawatdaruratan obstetri. Tata laksana awal sebelum rujukan oleh tenaga medis sesuai PNPK.'
    when 'kuning' then 'KUNING (risiko tinggi preeklampsia): rujuk terencana ke dokter/Sp.OG untuk pertimbangan profilaksis: aspirin dosis rendah 80-150 mg/hari (paling efektif bila dimulai sebelum usia kehamilan 16 minggu) dan suplementasi kalsium 1.000-1.500 mg/hari, merujuk PNPK. Keputusan, dosis, dan pemberian oleh dokter. Jadwal ANC dirapatkan dan tekanan darah dipantau lebih sering.'
    else 'HIJAU (risiko rendah): lanjutkan ANC rutin sesuai jadwal, edukasi gizi seimbang, dan pemantauan tanda bahaya mingguan.' end;
  new.terverifikasi := coalesce(public.my_role() in ('nakes', 'rumah_sakit'), false);
  return new;
end $$;

-- =========================================================
-- 3) Hasil triase ikut terkirim saat nakes membuat rujukan
-- =========================================================
alter table public.rujukan
  add column skrining_id uuid references public.skrining_preeklampsia(id) on delete set null,
  add column kategori_triase text,
  add column ringkasan_klinis text;

create or replace function public.jaga_rujukan() returns trigger
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.faskes where id = new.tujuan_rs_id and tipe = 'rumah_sakit') then
      raise exception 'Tujuan rujukan harus berupa rumah sakit.';
    end if;
    new.pengirim_nakes_id := coalesce(auth.uid(), new.pengirim_nakes_id);
    -- salin hasil triase dan ringkasan klinis dari skrining terbaru pasien
    select * into s from public.skrining_preeklampsia where pasien_id = new.pasien_id order by created_at desc limit 1;
    if found then
      new.skrining_id := s.id;
      new.kategori_triase := s.kategori_triase;
      new.ringkasan_klinis := format('%s | usia kehamilan %s mgg | TD %s/%s mmHg | MAP %s%s',
        upper(coalesce(s.kategori_triase, '-')), s.usia_kehamilan_minggu,
        coalesce(s.td_sistolik::text, '-'), coalesce(s.td_diastolik::text, '-'), coalesce(s.map_score::text, '-'),
        case when jsonb_array_length(s.alasan_triase) > 0
          then ' | alasan: ' || (select string_agg(e, '; ') from jsonb_array_elements_text(s.alasan_triase) e) else '' end);
    end if;
  elsif public.my_role() = 'rumah_sakit' then
    -- RS hanya boleh mengubah status_rs dan catatan_rs
    new.pasien_id := old.pasien_id; new.pengirim_nakes_id := old.pengirim_nakes_id;
    new.tujuan_rs_id := old.tujuan_rs_id; new.jenis := old.jenis; new.alasan_rujukan := old.alasan_rujukan;
    new.skrining_id := old.skrining_id; new.kategori_triase := old.kategori_triase; new.ringkasan_klinis := old.ringkasan_klinis;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- =========================================================
-- 4) Pembersihan alur lama (opsional; hapus tanda komentar bila yakin tidak ada data penting)
-- =========================================================
-- drop table if exists public.skrining_dm_gestasional;
-- drop table if exists public.penilaian_klinis;
-- drop function if exists public.hitung_penilaian();
-- drop function if exists public.jaga_dm();
