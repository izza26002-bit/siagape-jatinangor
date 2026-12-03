"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSupabase, ROLE_COOKIE } from "@/lib/sesi";

export async function logout() {
  const supabase = await getSupabase();
  await supabase.auth.signOut();
  (await cookies()).delete(ROLE_COOKIE);
  redirect("/login");
}
