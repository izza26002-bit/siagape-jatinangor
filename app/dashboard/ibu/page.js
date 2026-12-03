import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import IbuLive from "@/components/IbuLive";
import { WARNA } from "@/lib/triase";

export default async function DasborIbu() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: profil }, { data: skrining }, { data: jadwal }] = await Promise.all([
    supabase.from("profiles").select("role_diminta,hpht").eq("id", user.id).single(),
    supabase.from("skrining_preeklampsia").select("kategori_triase,status_risiko,status_emergensi,tanggal_pemeriksaan,created_at").order("created_at", { ascending: false }).limit(1),
    supabase.from("jadwal_anc").select("*").gte("tanggal_rencana", new Date().toLocaleDateString("sv-SE")).order("tanggal_rencana").limit(5),
  ]);
  const s = skrining?.[0];
  const w = s?.kategori_triase ? WARNA[s.kategori_triase] : null;

  return (
    <div className="space-y-5">
      {profil?.role_diminta && (
        <p className="rounded-lg bg-[#fff1d6] p-3 text-sm text-[#7a5200]">
          Permintaan akun sebagai <b>{profil.role_diminta}</b> menunggu verifikasi admin. Sementara ini Anda masuk sebagai ibu hamil.
        </p>
      )}
      <IbuLive userId={user.id} />
      <div className="flex flex-wrap gap-3">
        <Link href="/ibu/profil" className="rounded-lg border border-[#c2185b] px-4 py-2 font-semibold text-[#c2185b]">Profil</Link>
        <Link href="/ibu/skrining" className="rounded-lg bg-[#c2185b] px-4 py-2 font-semibold text-white">Skrining preeklampsia</Link>
        <Link href="/ibu/tanda-bahaya" className="rounded-lg bg-[#b3141a] px-4 py-2 font-semibold text-white">Pantau tanda bahaya</Link>
        <Link href="/ibu/edukasi" className="rounded-lg border border-[#c2185b] px-4 py-2 font-semibold text-[#c2185b]">Edukasi</Link>
        <Link href="/konsultasi" className="rounded-lg border border-[#c2185b] px-4 py-2 font-semibold text-[#c2185b]">Konsultasi</Link>
      </div>
      <section className={`rounded-xl p-4 ${w ? w.kelas : "border border-[#e4dfe8] bg-white"}`}>
        <h2 className="font-semibold">Hasil skrining terakhir</h2>
        {w ? <><p className="mt-1 font-semibold">{w.judul}</p><p className="text-sm">{w.ibu}</p><p className="mt-1 text-xs opacity-80">Tanggal {s.tanggal_pemeriksaan}</p></>
          : <p className="mt-1">{s ? <>Risiko: <b>{s.status_risiko}</b>{s.status_emergensi && " · EMERGENSI, segera ke fasilitas kesehatan"}</> : "Belum ada skrining."}</p>}
      </section>
      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        <h2 className="font-semibold">Jadwal ANC berikutnya</h2>
        {jadwal?.length ? <ul className="mt-1 list-disc pl-5">{jadwal.map((j) => <li key={j.id}>{j.tanggal_rencana} (minggu {j.minggu_kehamilan ?? "-"}) · {j.status_kunjungan}</li>)}</ul> : <p className="mt-1">Belum ada jadwal.</p>}
      </section>
      <p className="text-sm text-[#6c5d69]">SiagaPE bukan pengganti pemeriksaan dokter atau bidan. Bila ada tanda bahaya, segera ke fasilitas kesehatan.</p>
    </div>
  );
}
