import { redirect } from "next/navigation";
import { getProfil } from "@/lib/sesi";
import Kepala from "@/components/Kepala";
import { NavPil } from "@/components/tombol";

const NAV = {
  ibu_hamil: [["/dashboard/ibu", "Beranda"], ["/ibu/skrining", "Skrining"], ["/ibu/tanda-bahaya", "Tanda bahaya"], ["/konsultasi", "Konsultasi"], ["/ibu/edukasi", "Edukasi"], ["/ibu/profil", "Profil"]],
  nakes: [["/nakes", "Pasien"], ["/konsultasi", "Konsultasi"], ["/nakes/profil", "Profil"]],
  rumah_sakit: [["/rs", "Rujukan masuk"], ["/konsultasi", "Konsultasi"], ["/rs/profil", "Profil"]],
};

export default async function Shell({ children }) {
  const p = await getProfil();
  if (!p) redirect("/login");

  return (
    <div className="mx-auto min-h-dvh w-full max-w-6xl bg-[#fdf2f6] pb-10 sm:my-4 sm:min-h-0 sm:overflow-hidden sm:rounded-[2rem] sm:shadow-xl sm:shadow-[#c2185b]/10">
      <Kepala profil={p}>
        <nav className="relative -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none]">
          {(NAV[p.role] || []).map(([h, l]) => <NavPil key={h} href={h}>{l}</NavPil>)}
        </nav>
      </Kepala>
      <div className="px-4 sm:px-6 pt-4">{children}</div>
    </div>
  );
}
