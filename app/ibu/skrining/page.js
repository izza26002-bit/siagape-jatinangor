import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SkriningPasien from "@/components/SkriningPasien";

export default async function SkriningIbuPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <div className="px-5 py-8"><SkriningPasien pasienId={user.id} mode="ibu" /></div>;
}
