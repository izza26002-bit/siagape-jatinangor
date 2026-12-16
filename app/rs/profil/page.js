import { redirect } from "next/navigation";
import { getProfil } from "@/lib/sesi";
import Shell from "@/components/Shell";
import FormEditProfil from "@/components/FormEditProfil";

export default async function HalamanProfil() {
  const profil = await getProfil();
  if (!profil) redirect("/login");

  return (
    <Shell judul="Pengaturan Profil" subjudul="Perbarui nama dan nomor kontak Anda">
      <FormEditProfil profil={profil} />
    </Shell>
  );
}
