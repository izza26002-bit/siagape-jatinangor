import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfilForm from "./ProfilForm";

export default async function ProfilPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: p }, { data: kel }, { data: faskes }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("keluarga_ibu").select("*").eq("pasien_id", user.id).maybeSingle(),
    supabase.from("faskes").select("id,nama,tipe").order("nama"),
  ]);

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <Link href="/dashboard/ibu" className="text-sm font-semibold text-[#c2185b]">← Dasbor</Link>
      <h1 className="mt-2 text-2xl font-bold">Identitas <span className="text-[#e0a030]">(Diisi oleh ibu)</span></h1>
      <p className="mb-6 text-[#6c5d69]">Mengikuti halaman Identitas Buku KIA 2024. Data ini dipakai untuk mengisi skrining secara otomatis.</p>
      <ProfilForm userId={user.id} awal={p || {}} kel={kel || {}} faskes={faskes || []} />
    </main>
  );
}
