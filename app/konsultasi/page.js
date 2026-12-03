import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Chat from "./Chat";

export default async function KonsultasiPage({ searchParams }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return <Chat me={user.id} peran={p.role} awal={typeof sp?.dengan === "string" ? sp.dengan : null} />;
}
