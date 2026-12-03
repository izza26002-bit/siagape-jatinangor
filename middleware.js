import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const HOME = { ibu_hamil: "/dashboard/ibu", nakes: "/nakes", rumah_sakit: "/rs" };
const ALLOW = {
  ibu_hamil: ["/dashboard/ibu", "/ibu", "/konsultasi"],
  nakes: ["/nakes", "/konsultasi"],
  rumah_sakit: ["/rs", "/konsultasi"],
};
const PROTECTED = ["/dashboard", "/ibu", "/nakes", "/rs", "/konsultasi"];
const ROLE_COOKIE = "sp_role"; // sama dengan lib/sesi.js
const ROLE_TTL = 10 * 60; // detik; perubahan peran oleh admin berlaku paling lambat 10 menit
const under = (path, base) => path === base || path.startsWith(base + "/");

export async function middleware(request) {
  let res = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          res = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );

  const redirect = (path) => {
    const r = NextResponse.redirect(new URL(path, request.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED.some((b) => under(path, b));

  // getClaims(): menyegarkan sesi bila perlu, lalu memverifikasi JWT secara lokal (tanpa round-trip ke
  // Supabase Auth bila proyek memakai JWT signing keys). Sebelumnya getUser() selalu memanggil server Auth.
  let uid = null;
  if (typeof supabase.auth.getClaims === "function") {
    const { data } = await supabase.auth.getClaims();
    uid = data?.claims?.sub ?? null;
  } else {
    const { data } = await supabase.auth.getUser();
    uid = data?.user?.id ?? null;
  }

  if (!uid) {
    if (request.cookies.get(ROLE_COOKIE)) res.cookies.delete(ROLE_COOKIE);
    return isProtected ? redirect("/login") : res;
  }

  // Peran disimpan sementara di cookie httpOnly (terikat ke id pengguna) agar tidak query profil di setiap
  // klik. Ini hanya untuk pengalihan halaman; akses data tetap dijaga RLS di database.
  let role = null;
  const [cUid, cRole] = (request.cookies.get(ROLE_COOKIE)?.value || "").split(":");
  if (cUid === uid && HOME[cRole]) role = cRole;
  else {
    const { data: profil } = await supabase.from("profiles").select("role").eq("id", uid).single();
    role = profil?.role ?? null;
    if (HOME[role]) res.cookies.set(ROLE_COOKIE, `${uid}:${role}`, { httpOnly: true, sameSite: "lax", path: "/", maxAge: ROLE_TTL, secure: process.env.NODE_ENV === "production" });
  }

  const home = HOME[role];
  if (!home) return isProtected ? redirect("/login") : res;

  if (["/login", "/register", "/dashboard"].includes(path)) return redirect(home);
  if (isProtected && !ALLOW[role].some((b) => under(path, b))) return redirect(home); // cegah akses halaman peran lain
  return res;
}

export const config = {
  matcher: ["/login", "/register", "/dashboard/:path*", "/ibu/:path*", "/nakes/:path*", "/rs/:path*", "/konsultasi/:path*"],
};
