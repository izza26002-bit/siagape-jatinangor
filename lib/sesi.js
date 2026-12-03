import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Semua helper di sini memakai React cache(): dalam satu request, layout + halaman + komponen
// berbagi SATU klien Supabase, SATU cek login, dan SATU query profil (sebelumnya diulang 2-3 kali).

export const ROLE_COOKIE = "sp_role";

export const getSupabase = cache(() => createClient());

// getClaims() memverifikasi JWT secara lokal (tanpa panggilan jaringan) bila proyek Supabase memakai
// JWT signing keys asimetris; bila masih memakai secret lama, ia otomatis jatuh ke getUser().
export async function ambilUserId(supabase) {
  if (typeof supabase.auth.getClaims === "function") {
    const { data } = await supabase.auth.getClaims();
    return data?.claims?.sub ?? null;
  }
  const { data } = await supabase.auth.getUser();
  return data?.user?.id ?? null;
}

export const getUserId = cache(async () => ambilUserId(await getSupabase()));

export const getProfil = cache(async () => {
  const id = await getUserId();
  if (!id) return null;
  const supabase = await getSupabase();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).single();
  return data;
});
