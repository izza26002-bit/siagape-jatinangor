import { redirect } from "next/navigation";
import { getProfil } from "@/lib/sesi";
import Chat from "./Chat";

export default async function KonsultasiPage({ searchParams }) {
  const sp = await searchParams;
  const p = await getProfil(); // sudah diambil Shell pada request yang sama (cache)
  if (!p) redirect("/login");
  return <Chat me={p.id} peran={p.role} awal={typeof sp?.dengan === "string" ? sp.dengan : null} />;
}
