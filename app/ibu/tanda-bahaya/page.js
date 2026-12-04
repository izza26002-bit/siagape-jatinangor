import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfil, getSupabase } from "@/lib/sesi";
import TandaBahayaForm from "./TandaBahayaForm";

export default async function TandaBahayaPage() {
  const [supabase, p] = await Promise.all([getSupabase(), getProfil()]);
  if (!p) redirect("/login");
  const user = { id: p.id };

const [{ data: nakes }, { data: riwayat }] = await Promise.all([
  p.faskes_id
    ? supabase.from("profiles").select("id,nama,no_wa").eq("role", "nakes").eq("faskes_id", p.faskes_id).limit(3)
    : Promise.resolve({ data: [] }),
  supabase.from("ceklist_tanda_bahaya").select("minggu_ke,gejala_tercentang,is_red_flag,perlu_periksa,pemeriksaan_kehamilan,kelas_ibu_hamil").eq("pasien_id", user.id).order("minggu_ke", { ascending: false }).limit(12),
]);
  const gw = p?.hpht ? Math.min(42, Math.max(4, Math.floor((Date.now() - new Date(p.hpht).getTime()) / (7 * 864e5)))) : "";

  return (
    <main>
      <Link href="/dashboard/ibu" className="text-sm font-semibold text-[#c2185b]">← Dasbor</Link>
      <h1 className="mt-2 text-2xl font-bold">Lembar Pemantauan Ibu Hamil</h1>
      <p className="mb-6 text-[#6c5d69]">Diisi oleh ibu setiap minggu (Trimester I, II, dan III). Beri tanda ✓ setiap periksa ke dokter dan cek kondisi mingguan Ibu.</p>
      <TandaBahayaForm pasienId={user.id} mingguAwal={gw} nakes={nakes || []} riwayatAwal={riwayat || []} />
    </main>
  );
}
