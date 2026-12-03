import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfil, getSupabase } from "@/lib/sesi";
import { BADGE } from "@/lib/triase";
import SkriningModul from "@/components/SkriningModul";

const KEMBALI = { ibu: "/dashboard/ibu", nakes: "/nakes", rs: "/rs" };

// Server component bersama untuk /ibu/skrining, /nakes/skrining/[id], dan /rs/skrining/[id].
// Semua query tunduk pada RLS: hanya data yang berhak dilihat pengguna.
export default async function SkriningPasien({ pasienId, mode }) {
  const [supabase, me] = await Promise.all([getSupabase(), getProfil()]); // profil sendiri: cache per request
  if (!me) redirect("/login");
  const kembali = KEMBALI[mode];

  // Satu query riwayat (5 terakhir) sekaligus dipakai untuk faktor risiko skrining terbaru; profil pasien
  // tidak di-query ulang bila pasien = pengguna sendiri (mode ibu).
  const [{ data: pasien }, { data: riwayat }] = await Promise.all([
    me.id === pasienId ? Promise.resolve({ data: me }) : supabase.from("profiles").select("*").eq("id", pasienId).maybeSingle(),
    supabase.from("skrining_preeklampsia").select("id,tanggal_pemeriksaan,usia_kehamilan_minggu,kategori_triase,faktor_risiko_sedang,faktor_risiko_tinggi").eq("pasien_id", pasienId).order("created_at", { ascending: false }).limit(5),
  ]);
  const p = pasien, skr = riwayat;
  if (!p) return <p className="rounded-lg bg-[#fde4e4] p-4 text-[#a4161a]">Pasien tidak ditemukan atau tidak terhubung dengan Anda. <Link href={kembali} className="underline">Kembali</Link></p>;

  const tin = skr?.[0]?.faktor_risiko_tinggi || [], sed = skr?.[0]?.faktor_risiko_sedang || [];
  const has = (a, ...k) => k.some((x) => a.includes(x));
  const awal = {
    hpht: p.hpht || "",
    gw: p.hpht ? Math.max(0, Math.floor((Date.now() - new Date(p.hpht).getTime()) / (7 * 864e5))) : "",
    usia: p.tanggal_lahir ? Math.floor((Date.now() - new Date(p.tanggal_lahir).getTime()) / (365.25 * 864e5)) : "",
    gravida: p.gravida ?? "", partus: p.partus ?? "", abortus: p.abortus ?? "",
    berat: p.berat_badan_pra_hamil_kg ?? "", tb: p.tinggi_badan_cm ?? "",
    konsepsi: has(sed, "ivf", "art") ? "art" : "alami",
    janin: has(tin, "multipel") ? "multipel" : "tunggal",
    ft: { riwayat_pe: has(tin, "riwayat_pe"), hipertensi_kronis: has(tin, "hipertensi_kronis"), dm_pregestasional: has(tin, "dm_pregestasional", "diabetes"), ginjal_kronis: has(tin, "ginjal_kronis", "ginjal"), autoimun: has(tin, "autoimun", "aps") },
    fs: { riwayat_keluarga: has(sed, "riwayat_keluarga"), bblr_iugr: has(sed, "bblr_iugr"), luaran_buruk: has(sed, "luaran_buruk"), jarak_10_tahun: has(sed, "jarak_10_tahun"), ses_rendah: has(sed, "ses_rendah") },
  };

  return (
    <div>
      <Link href={kembali} className="text-sm font-semibold text-[#c2185b]">← {mode === "ibu" ? "Dasbor" : "Kembali"}</Link>
      <h1 className="mt-2 text-2xl font-bold">{mode === "ibu" ? "Skrining Preeklampsia" : `Skrining: ${p.nama}`}</h1>
      <p className="mb-4 text-sm text-[#6c5d69]">Tiga modul klinis dengan triase tiga warna. Terisi awal dari profil dan skrining sebelumnya; semua kolom dapat dikoreksi.</p>
      {riwayat?.length > 0 && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#6c5d69]">Skrining sebelumnya:
          {riwayat.map((r) => <span key={r.id} className={`rounded-full px-2 py-0.5 font-semibold ${BADGE[r.kategori_triase]?.[1] || "bg-[#eee] text-[#444]"}`}>{r.tanggal_pemeriksaan} · mgg {r.usia_kehamilan_minggu} · {BADGE[r.kategori_triase]?.[0] || "format lama"}</span>)}
        </p>
      )}
      <SkriningModul pasienId={pasienId} awal={awal} mode={mode} kembali={kembali} namaSaya={me?.nama || ""} />
    </div>
  );
}
