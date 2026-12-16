import { redirect } from "next/navigation";
import { getProfil } from "@/lib/sesi";
import FormEditProfil from "@/components/FormEditProfil";

export default async function HalamanProfil() {
  const profil = await getProfil();
  if (!profil) redirect("/login");

  return <FormEditProfil profil={profil} />;
}

