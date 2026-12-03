import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const NAV = {
  ibu_hamil: [["/dashboard/ibu", "Dasbor"], ["/ibu/profil", "Profil"], ["/ibu/skrining", "Skrining"], ["/ibu/tanda-bahaya", "Tanda bahaya"], ["/ibu/edukasi", "Edukasi"], ["/konsultasi", "Konsultasi"]],
  nakes: [["/nakes", "Pasien"], ["/konsultasi", "Konsultasi"]],
  rumah_sakit: [["/rs", "Rujukan masuk"], ["/konsultasi", "Konsultasi"]],
};
const LABEL = { ibu_hamil: "Ibu hamil", nakes: "Tenaga kesehatan", rumah_sakit: "Rumah sakit" };

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function Shell({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await supabase.from("profiles").select("nama,role").eq("id", user.id).single();

  return (
    <div className="mx-auto max-w-5xl px-5 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dfe8] pb-4">
        <div>
          <p className="text-lg font-bold">SiagaPE</p>
          <p className="text-sm text-[#6c5d69]">{p?.nama} · {LABEL[p?.role]}</p>
        </div>
        <nav className="flex flex-wrap items-center gap-2 text-sm">
          {(NAV[p?.role] || []).map(([h, l]) => (
            <Link key={h} href={h} className="rounded-full border border-[#d9c9d3] bg-white px-3 py-1.5 font-semibold">{l}</Link>
          ))}
          <form action={logout}><button className="rounded-full border border-[#c2185b] px-3 py-1.5 font-semibold text-[#c2185b]">Keluar</button></form>
        </nav>
      </header>
      {children}
    </div>
  );
}
