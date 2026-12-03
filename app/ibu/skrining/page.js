import { redirect } from "next/navigation";
import { getUserId } from "@/lib/sesi";
import SkriningPasien from "@/components/SkriningPasien";

export default async function SkriningIbuPage() {
  const uid = await getUserId();
  if (!uid) redirect("/login");
  return <SkriningPasien pasienId={uid} mode="ibu" />;
}
