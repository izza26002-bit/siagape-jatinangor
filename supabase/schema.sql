-- =====================================================================
-- SiagaPE: skema database + Row Level Security (Supabase / PostgreSQL)
-- Jalankan seluruh isi file ini di Supabase > SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- tipe & tabel dasar ----------
create type public.app_role as enum ('ibu_hamil', 'nakes', 'rumah_sakit');

-- Fasilitas kesehatan (puskesmas / rumah sakit). Tabel pendukung untuk profiles.faskes_id dan rujukan.
create table public.faskes (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tipe text not null check (tipe in ('puskesmas', 'rumah_sakit')),
  alamat text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null check (char_length(nama) between 2 and 100),
  role public.app_role not null default 'ibu_hamil',
  role_diminta public.app_role,              -- peran yang diajukan saat daftar (menunggu verifikasi admin)
  no_wa text check (no_wa is null or no_wa ~ '^\+?[0-9]{8,15}$'),
  faskes_id uuid references public.faskes(id),
  hpht date,                                  -- hari pertama haid terakhir (untuk hitung usia kehamilan)
  created_at timestamptz not null default now()
);

create table public.skrining_preeklampsia (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.profiles(id) on delete cascade,
  diisi_oleh uuid default auth.uid() references public.profiles(id),
  td_sistolik smallint check (td_sistolik between 50 and 300),
  td_diastolik smallint check (td_diastolik between 30 and 200),
  map_score numeric(5,1),                     -- dihitung otomatis oleh trigger
  faktor_risiko_sedang jsonb not null default '[]' check (jsonb_typeof(faktor_risiko_sedang) = 'array'),
  faktor_risiko_tinggi jsonb not null default '[]' check (jsonb_typeof(faktor_risiko_tinggi) = 'array'),
  status_risiko text check (status_risiko in ('rendah', 'sedang', 'tinggi')),  -- dihitung trigger
  status_emergensi boolean not null default false,                              -- dihitung trigger
  hasil_ocr_mentah text,
  terverifikasi boolean not null default false,
  created_at timestamptz not null default now(),
  check ((td_sistolik is null) = (td_diastolik is null))
);

create table public.jadwal_anc (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.profiles(id) on delete cascade,
  tanggal_rencana date not null,
  minggu_kehamilan smallint check (minggu_kehamilan between 1 and 42),
  status_kunjungan text not null default 'terjadwal'
    check (status_kunjungan in ('terjadwal', 'selesai', 'terlewat', 'dibatalkan')),
  dibuat_oleh uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.ceklist_tanda_bahaya (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.profiles(id) on delete cascade,
  minggu_ke smallint not null check (minggu_ke between 4 and 42),
  gejala_tercentang jsonb not null default '[]' check (jsonb_typeof(gejala_tercentang) = 'array'),
  is_red_flag boolean not null default false,  -- dihitung trigger
  created_at timestamptz not null default now(),
  unique (pasien_id, minggu_ke)
);

create table public.rujukan (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.profiles(id) on delete cascade,
  pengirim_nakes_id uuid not null default auth.uid() references public.profiles(id),
  tujuan_rs_id uuid not null references public.faskes(id),
  jenis text not null default 'terencana' check (jenis in ('terencana', 'emergensi')),
  alasan_rujukan text not null check (char_length(alasan_rujukan) between 3 and 1000),
  status_rs text not null default 'baru'
    check (status_rs in ('baru', 'diterima', 'dijadwalkan', 'dirawat', 'selesai', 'ditolak')),
  catatan_rs text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pesan_konsultasi (
  id bigint generated always as identity primary key,
  pengirim_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  penerima_id uuid not null references public.profiles(id) on delete cascade,
  isi_pesan text not null check (char_length(isi_pesan) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (pengirim_id <> penerima_id)
);

create index on public.profiles (faskes_id);
create index on public.skrining_preeklampsia (pasien_id, created_at desc);
create index on public.jadwal_anc (pasien_id, tanggal_rencana);
create index on public.rujukan (pasien_id);
create index on public.rujukan (tujuan_rs_id, status_rs);
create index on public.pesan_konsultasi (pengirim_id, created_at desc);
create index on public.pesan_konsultasi (penerima_id, created_at desc);

-- ---------- fungsi bantu (security definer agar RLS tidak saling memanggil) ----------
create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.my_faskes() returns uuid
language sql stable security definer set search_path = public as
$$ select faskes_id from public.profiles where id = auth.uid() $$;

-- Apakah staf (nakes/RS) berhak mengakses data seorang ibu?
--  nakes      : satu faskes dengan ibu
--  rumah_sakit: ada rujukan untuk ibu tsb ke faskes si staf
create or replace function public.terhubung(p_ibu uuid, p_staf uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles ibu
    join public.profiles s on s.id = p_staf
    where ibu.id = p_ibu and ibu.role = 'ibu_hamil'
      and (
        (s.role = 'nakes' and s.faskes_id is not null and s.faskes_id = ibu.faskes_id)
        or (s.role = 'rumah_sakit' and exists (
              select 1 from public.rujukan r
              where r.pasien_id = ibu.id and r.tujuan_rs_id = s.faskes_id))
      )
  )
$$;

create or replace function public.boleh_lihat(p_ibu uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select auth.uid() = p_ibu or public.terhubung(p_ibu, auth.uid()) $$;

-- Boleh berkirim pesan hanya antara ibu dan staf yang terhubung dengannya.
create or replace function public.boleh_pesan(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.terhubung(p_a, p_b) or public.terhubung(p_b, p_a)
$$;

-- ---------- trigger: pendaftaran otomatis membuat profil ----------
-- Keamanan: peran SELALU 'ibu_hamil'. Peran nakes / rumah_sakit hanya dicatat sebagai
-- permintaan (role_diminta) dan harus disetujui admin lewat SQL Editor / service role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_faskes uuid;
  v_diminta public.app_role;
begin
  begin v_faskes := nullif(m->>'faskes_id', '')::uuid; exception when others then v_faskes := null; end;
  if not exists (select 1 from public.faskes where id = v_faskes) then v_faskes := null; end if;
  if m->>'role_diminta' in ('nakes', 'rumah_sakit') then v_diminta := (m->>'role_diminta')::public.app_role; end if;

  insert into public.profiles (id, nama, role, role_diminta, no_wa, faskes_id, hpht)
  values (
    new.id,
    coalesce(nullif(trim(m->>'nama'), ''), split_part(new.email, '@', 1)),
    'ibu_hamil',
    v_diminta,
    nullif(m->>'no_wa', ''),
    v_faskes,
    case when v_diminta is null then nullif(m->>'hpht', '')::date end
  );
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- trigger: cegah pengguna mengubah perannya sendiri ----------
create or replace function public.jaga_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then  -- permintaan dari klien; SQL Editor/service role tidak terkena
    if new.role is distinct from old.role or new.role_diminta is distinct from old.role_diminta then
      raise exception 'Peran tidak dapat diubah oleh pengguna.';
    end if;
    if old.role in ('nakes', 'rumah_sakit') and new.faskes_id is distinct from old.faskes_id then
      raise exception 'Faskes tenaga kesehatan hanya dapat diubah oleh admin.';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
for each row execute function public.jaga_profil();

-- ---------- trigger: perhitungan risiko dilakukan server (aturan PNPK) ----------
-- Risiko tinggi: >= 1 faktor risiko tinggi ATAU >= 2 faktor risiko sedang (MAP >= 90 dihitung sebagai faktor sedang).
-- Emergensi: TD >= 160/110 mmHg. Catatan: lembar KIA menulis MAP > 90, PNPK menulis >= 90; di sini mengikuti PNPK.
create or replace function public.hitung_skrining() returns trigger
language plpgsql security definer set search_path = public as $$
declare n_sedang int; n_tinggi int;
begin
  new.map_score := case when new.td_sistolik is not null
    then round((2 * new.td_diastolik + new.td_sistolik) / 3.0, 1) end;
  n_sedang := jsonb_array_length(new.faktor_risiko_sedang);
  n_tinggi := jsonb_array_length(new.faktor_risiko_tinggi);
  if coalesce(new.map_score >= 90, false) and not (new.faktor_risiko_sedang ? 'map_90') then
    n_sedang := n_sedang + 1;
  end if;
  new.status_risiko := case
    when n_tinggi >= 1 or n_sedang >= 2 then 'tinggi'
    when n_sedang = 1 then 'sedang'
    else 'rendah' end;
  new.status_emergensi := coalesce(new.td_sistolik >= 160 or new.td_diastolik >= 110, false);
  new.terverifikasi := coalesce(public.my_role() = 'nakes', false);
  return new;
end $$;

create trigger skrining_hitung before insert or update on public.skrining_preeklampsia
for each row execute function public.hitung_skrining();

create or replace function public.hitung_red_flag() returns trigger
language plpgsql as $$
begin
  new.is_red_flag := new.gejala_tercentang ?| array[
    'sakit_kepala_berat','pandangan_kabur','nyeri_ulu_hati','mual_muntah_hebat','kejang',
    'sesak_berat','bengkak_mendadak','gerakan_janin_berkurang','perdarahan','ketuban_pecah_tanpa_kontraksi'];
  return new;
end $$;

create trigger ceklist_red_flag before insert or update on public.ceklist_tanda_bahaya
for each row execute function public.hitung_red_flag();

-- ---------- trigger: rujukan ----------
create or replace function public.jaga_rujukan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.faskes where id = new.tujuan_rs_id and tipe = 'rumah_sakit') then
      raise exception 'Tujuan rujukan harus berupa rumah sakit.';
    end if;
    new.pengirim_nakes_id := coalesce(auth.uid(), new.pengirim_nakes_id);
  elsif public.my_role() = 'rumah_sakit' then
    -- RS hanya boleh mengubah status_rs dan catatan_rs
    new.pasien_id := old.pasien_id; new.pengirim_nakes_id := old.pengirim_nakes_id;
    new.tujuan_rs_id := old.tujuan_rs_id; new.jenis := old.jenis; new.alasan_rujukan := old.alasan_rujukan;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger rujukan_guard before insert or update on public.rujukan
for each row execute function public.jaga_rujukan();

-- ---------- Row Level Security ----------
alter table public.faskes enable row level security;
alter table public.profiles enable row level security;
alter table public.skrining_preeklampsia enable row level security;
alter table public.jadwal_anc enable row level security;
alter table public.ceklist_tanda_bahaya enable row level security;
alter table public.rujukan enable row level security;
alter table public.pesan_konsultasi enable row level security;

-- faskes: daftar fasilitas dapat dibaca siapa saja (dipakai di form daftar); hanya admin yang mengubah
create policy faskes_baca on public.faskes for select to anon, authenticated using (true);

-- profiles
create policy profil_baca on public.profiles for select to authenticated using (
  id = auth.uid()
  or public.boleh_lihat(id)
  or (role = 'nakes' and faskes_id is not null and faskes_id = public.my_faskes())  -- ibu melihat nakes di faskesnya
);
create policy profil_ubah_sendiri on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- skrining: ibu mengisi sendiri (tidak terverifikasi), nakes mengisi/memverifikasi untuk pasien di faskesnya
create policy skrining_baca on public.skrining_preeklampsia for select to authenticated
  using (public.boleh_lihat(pasien_id));
create policy skrining_tambah on public.skrining_preeklampsia for insert to authenticated with check (
  pasien_id = auth.uid() or (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id)));
create policy skrining_ubah_nakes on public.skrining_preeklampsia for update to authenticated
  using (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id))
  with check (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id));

-- jadwal ANC: ibu membaca; nakes dan RS (yang terhubung) mengelola
create policy jadwal_baca on public.jadwal_anc for select to authenticated
  using (public.boleh_lihat(pasien_id));
create policy jadwal_kelola on public.jadwal_anc for all to authenticated
  using (public.my_role() in ('nakes', 'rumah_sakit') and public.boleh_lihat(pasien_id))
  with check (public.my_role() in ('nakes', 'rumah_sakit') and public.boleh_lihat(pasien_id));

-- ceklist tanda bahaya: ibu mengisi sendiri; nakes/RS membaca
create policy ceklist_baca on public.ceklist_tanda_bahaya for select to authenticated
  using (public.boleh_lihat(pasien_id));
create policy ceklist_tambah on public.ceklist_tanda_bahaya for insert to authenticated
  with check (pasien_id = auth.uid());
create policy ceklist_ubah on public.ceklist_tanda_bahaya for update to authenticated
  using (pasien_id = auth.uid()) with check (pasien_id = auth.uid());

-- rujukan: nakes membuat; RS memperbarui status; ibu hanya membaca miliknya
create policy rujukan_baca on public.rujukan for select to authenticated using (
  pasien_id = auth.uid()
  or pengirim_nakes_id = auth.uid()
  or (public.my_role() = 'nakes' and public.boleh_lihat(pasien_id))
  or (public.my_role() = 'rumah_sakit' and tujuan_rs_id = public.my_faskes()));
create policy rujukan_tambah on public.rujukan for insert to authenticated with check (
  public.my_role() = 'nakes' and pengirim_nakes_id = auth.uid() and public.boleh_lihat(pasien_id));
create policy rujukan_ubah_rs on public.rujukan for update to authenticated
  using (public.my_role() = 'rumah_sakit' and tujuan_rs_id = public.my_faskes())
  with check (public.my_role() = 'rumah_sakit' and tujuan_rs_id = public.my_faskes());

-- pesan: hanya pengirim/penerima yang dapat membaca; kirim hanya antara ibu dan staf terhubung
create policy pesan_baca on public.pesan_konsultasi for select to authenticated
  using (pengirim_id = auth.uid() or penerima_id = auth.uid());
create policy pesan_kirim on public.pesan_konsultasi for insert to authenticated
  with check (pengirim_id = auth.uid() and public.boleh_pesan(pengirim_id, penerima_id));

-- ---------- hak akses tabel ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.faskes to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.skrining_preeklampsia, public.ceklist_tanda_bahaya to authenticated;
grant select, insert, update, delete on public.jadwal_anc to authenticated;
grant select, insert, update on public.rujukan to authenticated;
grant select, insert on public.pesan_konsultasi to authenticated;

-- ---------- realtime (notifikasi status rujukan & pesan) ----------
alter publication supabase_realtime add table public.rujukan, public.pesan_konsultasi;

-- ---------- data contoh (FIKTIF; ganti dengan faskes sebenarnya) ----------
insert into public.faskes (nama, tipe, alamat) values
  ('Puskesmas Contoh A', 'puskesmas', 'Alamat fiktif'),
  ('Puskesmas Contoh B', 'puskesmas', 'Alamat fiktif'),
  ('RSUD Contoh', 'rumah_sakit', 'Alamat fiktif');

-- ---------- menyetujui akun nakes / RS (jalankan manual oleh admin) ----------
-- update public.profiles
--   set role = 'nakes', faskes_id = '<id faskes>', role_diminta = null
--   where id = '<id user>';
