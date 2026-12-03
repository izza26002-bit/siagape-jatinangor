-- =====================================================================
-- 007: Perbaikan performa (jalankan SETELAH 006, sekali saja, di Supabase > SQL Editor).
-- Tidak mengubah siapa boleh melihat apa; hanya cara database memeriksanya.
--
-- 1) RLS: sebelumnya fungsi boleh_lihat(pasien_id) dijalankan untuk SETIAP baris (tiap panggilan
--    melakukan join profiles + rujukan). Dengan ratusan baris skrining, dasbor nakes menjadi lambat.
--    Sekarang daftar pasien yang boleh dilihat dihitung SEKALI per query lewat pasien_saya(),
--    dan auth.uid()/my_role()/my_faskes() dibungkus (select ...) agar dievaluasi sekali (initPlan).
-- 2) View "satu baris terbaru per pasien" untuk dasbor (tidak lagi menarik seluruh riwayat).
-- 3) Indeks tambahan untuk pola query aplikasi.
-- =====================================================================
begin;

-- ---------- 1) daftar pasien yang boleh diakses pengguna saat ini (aturan sama dengan terhubung()) ----------
create or replace function public.pasien_saya() returns setof uuid
language sql stable security definer set search_path = public as $$
  select auth.uid()
  union
  select ibu.id
  from public.profiles s
  join public.profiles ibu on ibu.faskes_id = s.faskes_id and ibu.role = 'ibu_hamil'
  where s.id = auth.uid() and s.role = 'nakes' and s.faskes_id is not null
  union
  select r.pasien_id
  from public.profiles s
  join public.rujukan r on r.tujuan_rs_id = s.faskes_id
  join public.profiles ibu on ibu.id = r.pasien_id and ibu.role = 'ibu_hamil'
  where s.id = auth.uid() and s.role = 'rumah_sakit'
$$;
revoke execute on function public.pasien_saya() from public, anon;
grant execute on function public.pasien_saya() to authenticated;

-- boleh_lihat() tetap ada untuk kompatibilitas, tetapi kini memakai aturan yang sama
create or replace function public.boleh_lihat(p_ibu uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select p_ibu in (select public.pasien_saya()) $$;

-- ---------- profiles ----------
drop policy if exists profil_baca on public.profiles;
create policy profil_baca on public.profiles for select to authenticated using (
  id in (select public.pasien_saya())
  or (role = 'nakes' and faskes_id is not null and faskes_id = (select public.my_faskes()))  -- ibu melihat nakes di faskesnya
);
drop policy if exists profil_ubah_sendiri on public.profiles;
create policy profil_ubah_sendiri on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- skrining preeklampsia ----------
drop policy if exists skrining_baca on public.skrining_preeklampsia;
create policy skrining_baca on public.skrining_preeklampsia for select to authenticated
  using (pasien_id in (select public.pasien_saya()));
drop policy if exists skrining_tambah on public.skrining_preeklampsia;
create policy skrining_tambah on public.skrining_preeklampsia for insert to authenticated with check (
  pasien_id = (select auth.uid())
  or ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya())));
drop policy if exists skrining_ubah_nakes on public.skrining_preeklampsia;
create policy skrining_ubah_nakes on public.skrining_preeklampsia for update to authenticated
  using ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya()))
  with check ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya()));

-- ---------- jadwal ANC ----------
drop policy if exists jadwal_baca on public.jadwal_anc;
create policy jadwal_baca on public.jadwal_anc for select to authenticated
  using (pasien_id in (select public.pasien_saya()));
drop policy if exists jadwal_kelola on public.jadwal_anc;
create policy jadwal_kelola on public.jadwal_anc for all to authenticated
  using ((select public.my_role()) in ('nakes', 'rumah_sakit') and pasien_id in (select public.pasien_saya()))
  with check ((select public.my_role()) in ('nakes', 'rumah_sakit') and pasien_id in (select public.pasien_saya()));

-- ---------- ceklist tanda bahaya ----------
drop policy if exists ceklist_baca on public.ceklist_tanda_bahaya;
create policy ceklist_baca on public.ceklist_tanda_bahaya for select to authenticated
  using (pasien_id in (select public.pasien_saya()));
drop policy if exists ceklist_tambah on public.ceklist_tanda_bahaya;
create policy ceklist_tambah on public.ceklist_tanda_bahaya for insert to authenticated
  with check (pasien_id = (select auth.uid()));
drop policy if exists ceklist_ubah on public.ceklist_tanda_bahaya;
create policy ceklist_ubah on public.ceklist_tanda_bahaya for update to authenticated
  using (pasien_id = (select auth.uid())) with check (pasien_id = (select auth.uid()));

-- ---------- rujukan ----------
drop policy if exists rujukan_baca on public.rujukan;
create policy rujukan_baca on public.rujukan for select to authenticated using (
  pasien_id = (select auth.uid())
  or pengirim_nakes_id = (select auth.uid())
  or ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya()))
  or ((select public.my_role()) = 'rumah_sakit' and tujuan_rs_id = (select public.my_faskes())));
drop policy if exists rujukan_tambah on public.rujukan;
create policy rujukan_tambah on public.rujukan for insert to authenticated with check (
  (select public.my_role()) = 'nakes' and pengirim_nakes_id = (select auth.uid())
  and pasien_id in (select public.pasien_saya()));
drop policy if exists rujukan_ubah_rs on public.rujukan;
create policy rujukan_ubah_rs on public.rujukan for update to authenticated
  using ((select public.my_role()) = 'rumah_sakit' and tujuan_rs_id = (select public.my_faskes()))
  with check ((select public.my_role()) = 'rumah_sakit' and tujuan_rs_id = (select public.my_faskes()));

-- ---------- pesan konsultasi ----------
drop policy if exists pesan_baca on public.pesan_konsultasi;
create policy pesan_baca on public.pesan_konsultasi for select to authenticated
  using (pengirim_id = (select auth.uid()) or penerima_id = (select auth.uid()));
drop policy if exists pesan_kirim on public.pesan_konsultasi;
create policy pesan_kirim on public.pesan_konsultasi for insert to authenticated
  with check (pengirim_id = (select auth.uid()) and public.boleh_pesan(pengirim_id, penerima_id));

-- ---------- keluarga ibu ----------
drop policy if exists keluarga_baca on public.keluarga_ibu;
create policy keluarga_baca on public.keluarga_ibu for select to authenticated
  using (pasien_id in (select public.pasien_saya()));
drop policy if exists keluarga_tambah on public.keluarga_ibu;
create policy keluarga_tambah on public.keluarga_ibu for insert to authenticated
  with check (pasien_id = (select auth.uid()));
drop policy if exists keluarga_ubah on public.keluarga_ibu;
create policy keluarga_ubah on public.keluarga_ibu for update to authenticated
  using (pasien_id = (select auth.uid())) with check (pasien_id = (select auth.uid()));

-- ---------- skrining DM gestasional (hanya bila tabelnya masih ada) ----------
do $$
begin
  if to_regclass('public.skrining_dm_gestasional') is not null then
    execute 'drop policy if exists dm_baca on public.skrining_dm_gestasional';
    execute $p$create policy dm_baca on public.skrining_dm_gestasional for select to authenticated
      using (pasien_id in (select public.pasien_saya()))$p$;
    execute 'drop policy if exists dm_tambah on public.skrining_dm_gestasional';
    execute $p$create policy dm_tambah on public.skrining_dm_gestasional for insert to authenticated with check (
      pasien_id = (select auth.uid())
      or ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya())))$p$;
    execute 'drop policy if exists dm_ubah_nakes on public.skrining_dm_gestasional';
    execute $p$create policy dm_ubah_nakes on public.skrining_dm_gestasional for update to authenticated
      using ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya()))
      with check ((select public.my_role()) = 'nakes' and pasien_id in (select public.pasien_saya()))$p$;
  end if;
end $$;

-- ---------- 2) view "terbaru per pasien" untuk dasbor (security_invoker: RLS pemanggil tetap berlaku) ----------
create or replace view public.v_skrining_terakhir with (security_invoker = true) as
select distinct on (pasien_id)
  id, pasien_id, td_sistolik, td_diastolik, map_score, status_risiko, status_emergensi,
  kategori_triase, alasan_triase, usia_kehamilan_minggu, faktor_risiko_sedang, faktor_risiko_tinggi,
  tanggal_pemeriksaan, created_at
from public.skrining_preeklampsia
order by pasien_id, created_at desc;

create or replace view public.v_jadwal_berikut with (security_invoker = true) as
select distinct on (pasien_id) id, pasien_id, tanggal_rencana, minggu_kehamilan
from public.jadwal_anc
where status_kunjungan = 'terjadwal'
order by pasien_id, tanggal_rencana;

create or replace view public.v_rujukan_terakhir with (security_invoker = true) as
select distinct on (pasien_id) id, pasien_id, jenis, status_rs, catatan_rs, created_at
from public.rujukan
order by pasien_id, created_at desc;

revoke all on public.v_skrining_terakhir, public.v_jadwal_berikut, public.v_rujukan_terakhir from anon;
grant select on public.v_skrining_terakhir, public.v_jadwal_berikut, public.v_rujukan_terakhir to authenticated;

-- ---------- 3) indeks ----------
create index if not exists profiles_faskes_role_idx on public.profiles (faskes_id, role);
create index if not exists rujukan_pasien_created_idx on public.rujukan (pasien_id, created_at desc);
create index if not exists rujukan_rs_created_idx on public.rujukan (tujuan_rs_id, created_at desc);
create index if not exists rujukan_pengirim_idx on public.rujukan (pengirim_nakes_id);
create index if not exists jadwal_terjadwal_idx on public.jadwal_anc (pasien_id, tanggal_rencana) where status_kunjungan = 'terjadwal';
create index if not exists ceklist_redflag_idx on public.ceklist_tanda_bahaya (created_at) where is_red_flag;

commit;

analyze public.profiles, public.skrining_preeklampsia, public.jadwal_anc, public.rujukan,
        public.ceklist_tanda_bahaya, public.pesan_konsultasi;
