import { AvatarPeran, Logo } from "@/components/ilustrasi";
import { TombolSubmit } from "@/components/tombol";
import { logout } from "@/lib/aksi";
import { usiaMinggu } from "@/lib/ui";

const LABEL = { ibu_hamil: "Ibu hamil", nakes: "Tenaga kesehatan", rumah_sakit: "Rumah sakit" };
export const trimester = (w) => (w <= 13 ? "Trimester I" : w <= 27 ? "Trimester II" : "Trimester III");

// Header sapaan: avatar + "Halo, Nama" + ringkasan usia kehamilan (ibu) atau peran (staf)
export default function Kepala({ profil, children }) {
  const ibu = profil.role === "ibu_hamil";
  const mg = ibu ? usiaMinggu(profil.hpht) : null;
  const namaDepan = (profil.nama || "").split(" ")[0];
  return (
    <header className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-[#c2185b] to-[#e0558a] px-4 pb-5 pt-4 text-white">
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -top-12 size-44 opacity-15" aria-hidden="true"><circle cx="100" cy="100" r="90" fill="#fff" /></svg>
      <div className="relative flex items-center gap-1.5 text-xs font-bold opacity-90">
        <Logo className="size-6" /><span>SiagaPE</span>
        <form action={logout} className="ml-auto">
          <TombolSubmit gaya="lembut" ukuran="kecil" teksBusy="Keluar..." className="!bg-white/20 !text-white hover:!bg-white/30">Keluar</TombolSubmit>
        </form>
      </div>
      <div className="relative mt-3 flex items-center gap-3">
        <div className="rounded-full bg-white p-0.5 shadow-md"><AvatarPeran role={profil.role} id={profil.id} className="size-14" /></div>
        <div className="min-w-0">
          <p className="truncate text-xl font-extrabold">Halo, {ibu ? "Bunda " : ""}{namaDepan}</p>
          {ibu ? (
            mg !== null ? (
              <p className="mt-0.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true"><path d="M8 14s-5.5-3.3-5.5-7.1C2.5 4.8 4 3.3 5.8 3.3c1 0 1.8.5 2.2 1.2.4-.7 1.2-1.2 2.2-1.2 1.8 0 3.3 1.5 3.3 3.6C13.5 10.7 8 14 8 14z" fill="currentColor" /></svg>
                Minggu ke-{mg} · {trimester(mg)}
              </p>
            ) : <p className="text-xs opacity-90">Isi HPHT di Profil untuk melihat usia kehamilan</p>
          ) : <p className="text-xs font-semibold opacity-90">{LABEL[profil.role]}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}
