import { redirect } from "next/navigation";
import { getProfil } from "@/lib/sesi";
import Kepala from "@/components/Kepala";

export default async function DashboardLayout({ children }) {
  const profil = await getProfil();
  if (!profil) redirect("/login");

  return (
    <div className="mx-auto min-h-dvh w-full max-w-6xl bg-[#fdf2f6] pb-10 sm:my-4 sm:min-h-0 sm:overflow-hidden sm:rounded-[2rem] sm:shadow-xl sm:shadow-[#c2185b]/10">
      <Kepala profil={profil} />
      <div className="px-4 pt-4">{children}</div>
    </div>
  );
}
