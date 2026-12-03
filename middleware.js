import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const HOME = { ibu_hamil: "/dashboard/ibu", nakes: "/nakes", rumah_sakit: "/rs" };
const ALLOW = {
  ibu_hamil: ["/dashboard/ibu", "/ibu", "/konsultasi"],
  nakes: ["/nakes", "/konsultasi"],
  rumah_sakit: ["/rs", "/konsultasi"],
};
const PROTECTED = ["/dashboard", "/ibu", "/nakes", "/rs", "/konsultasi"];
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
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return isProtected ? redirect("/login") : res;

  const { data: profil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const home = HOME[profil?.role];
  if (!home) return isProtected ? redirect("/login") : res;

  if (["/login", "/register", "/dashboard"].includes(path)) return redirect(home);
  if (isProtected && !ALLOW[profil.role].some((b) => under(path, b))) return redirect(home); // cegah akses halaman peran lain
  return res;
}

export const config = {
  matcher: ["/login", "/register", "/dashboard/:path*", "/ibu/:path*", "/nakes/:path*", "/rs/:path*", "/konsultasi/:path*"],
};
