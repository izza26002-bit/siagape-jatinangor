import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function DashboardLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profil } = await supabase.from("profiles").select("nama,role").eq("id", user.id).single();
  const label = { ibu_hamil: "Ibu hamil", nakes: "Tenaga kesehatan", rumah_sakit: "Rumah sakit" }[profil?.role];

  return (
    <div className="mx-auto max-w-4xl px-5 py-6">
      <header className="mb-6 flex items-center justify-between border-b border-[#e4dfe8] pb-4">
        <div>
          <p className="text-lg font-bold">SiagaPE</p>
          <p className="text-sm text-[#6c5d69]">{profil?.nama} · {label}</p>
        </div>
        <form action={logout}>
          <button className="rounded-lg border border-[#c2185b] px-3 py-1.5 text-sm font-semibold text-[#c2185b]">Keluar</button>
        </form>
      </header>
      {children}
    </div>
  );
}
