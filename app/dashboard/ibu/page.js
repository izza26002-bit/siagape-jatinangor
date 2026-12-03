import { redirect } from "next/navigation";
import { getProfil, getSupabase } from "@/lib/sesi";
import IbuLive from "@/components/IbuLive";
import { NavLink } from "@/components/tombol";
import { DaftarJadwal, DaftarNakes, KartuPengingat, KartuStatus, MenuGrid } from "@/components/DasborIbu";

export default async function DasborIbu() {
  const [supabase, profil] = await Promise.all([getSupabase(), getProfil()]); // profil sudah diambil layout (cache)
  if (!profil) redirect("/login");
  const uid = profil.id;
  const [{ data: skrining }, { data: jadwal }, { data: nakes }] = await Promise.all([
    supabase.from("skrining_preeklampsia").select("kategori_triase,status_risiko,status_emergensi,tanggal_pemeriksaan,created_at").eq("pasien_id", uid).order("created_at", { ascending: false }).limit(1),
    supabase.from("jadwal_anc").select("id,tanggal_rencana,minggu_kehamilan,status_kunjungan").eq("pasien_id", uid).eq("status_kunjungan", "terjadwal").gte("tanggal_rencana", new Date().toLocaleDateString("sv-SE")).order("tanggal_rencana").limit(5),
    // RLS: hanya tenaga kesehatan di faskes ibu ini yang terlihat
    supabase.from("profiles").select("id,nama").eq("role", "nakes").order("nama").limit(5),
  ]);

  return (
    <div className="space-y-4">
      {profil.role_diminta && (
        <p className="rounded-2xl bg-[#fff1d6] p-3 text-sm text-[#7a5200]">
          Permintaan akun sebagai <b>{profil.role_diminta}</b> menunggu verifikasi admin. Sementara ini Anda masuk sebagai ibu hamil.
        </p>
      )}
      <KartuPengingat jadwal={jadwal} />
      <KartuStatus skrining={skrining?.[0]} />
      <IbuLive userId={uid} />
      <div className="flex items-center justify-between pt-1">
        <h2 className="font-extrabold">Menu</h2>
        <NavLink href="/ibu/profil" className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#c2185b] shadow-sm">Profil saya</NavLink>
      </div>
      <MenuGrid />
      <DaftarNakes nakes={nakes} />
      <DaftarJadwal jadwal={jadwal} />
      <p className="px-1 text-xs text-[#7a6573]">SiagaPE bukan pengganti pemeriksaan dokter atau bidan. Bila ada tanda bahaya, segera ke fasilitas kesehatan.</p>
    </div>
  );
}
