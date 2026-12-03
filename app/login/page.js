"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
    router.replace("/dashboard"); // middleware mengarahkan ke dasbor sesuai peran
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-sm px-5 py-16">
      <h1 className="text-2xl font-bold">Masuk ke SiagaPE</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <input name="email" type="email" required placeholder="Email" autoComplete="email"
          className="w-full rounded-lg border border-[#d9c9d3] bg-white px-3 py-2" />
        <input name="password" type="password" required placeholder="Kata sandi" autoComplete="current-password"
          className="w-full rounded-lg border border-[#d9c9d3] bg-white px-3 py-2" />
        {error && <p role="alert" className="text-sm text-[#a4161a]">{error}</p>}
        <button disabled={loading}
          className="w-full rounded-lg bg-[#c2185b] py-2.5 font-semibold text-white disabled:opacity-50">
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>
      <p className="mt-4 text-sm">Belum punya akun? <Link href="/register" className="font-semibold text-[#c2185b]">Daftar</Link></p>
    </main>
  );
}
