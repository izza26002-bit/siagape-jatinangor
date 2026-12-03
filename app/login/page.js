"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthBingkai, { field } from "@/components/AuthBingkai";
import { NavLink, Tombol } from "@/components/tombol";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: f.get("email"),
      password: f.get("password"),
    });
    if (error) {
      setError("Email atau kata sandi salah, atau email belum dikonfirmasi.");
      setLoading(false);
      return;
    }
    router.replace("/dashboard"); // middleware mengarahkan ke dasbor sesuai peran; tombol tetap "Memuat..." sampai pindah
    router.refresh();
  }

  return (
    <AuthBingkai judul="Selamat datang, Bunda" sub="Masuk untuk memantau kehamilan dan mendeteksi dini preeklampsia.">
      <form onSubmit={onSubmit} className="mt-5 space-y-3">
        <input name="email" type="email" required placeholder="Email" autoComplete="email" className={field} />
        <input name="password" type="password" required placeholder="Kata sandi" autoComplete="current-password" className={field} />
        {error && <p role="alert" className="rounded-2xl bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{error}</p>}
        <Tombol type="submit" busy={loading} teksBusy="Memuat..." ukuran="besar" className="w-full">Masuk</Tombol>
      </form>
      <p className="mt-5 text-center text-sm text-[#7a6573]">
        Belum punya akun? <NavLink href="/register" className="font-bold text-[#c2185b]">Daftar sekarang</NavLink>
      </p>
    </AuthBingkai>
  );
}
