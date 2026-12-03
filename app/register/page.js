"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const field = "w-full rounded-lg border border-[#d9c9d3] bg-white px-3 py-2";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [peran, setPeran] = useState("ibu_hamil");
  const [faskes, setFaskes] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from("faskes").select("id,nama,tipe").order("nama").then(({ data }) => setFaskes(data || []));
  }, []);

  const tipe = peran === "rumah_sakit" ? "rumah_sakit" : "puskesmas";

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const { data, error } = await supabase.auth.signUp({
      email: f.email,
      password: f.password,
      options: {
        data: {
          nama: f.nama,
          no_wa: f.no_wa || "",
          faskes_id: f.faskes_id || "",
          hpht: peran === "ibu_hamil" ? f.hpht || "" : "",
          // Hanya PERMINTAAN. Peran nakes/RS aktif setelah admin memverifikasi (lihat schema.sql).
          role_diminta: peran === "ibu_hamil" ? "" : peran,
        },
      },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
    } else {
      setInfo("Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.");
    }
  }

  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">Daftar akun SiagaPE</h1>
      {info ? (
        <p className="mt-6 rounded-lg bg-[#e3f4ea] p-4 text-[#1f7a4d]">{info}</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <select value={peran} onChange={(e) => setPeran(e.target.value)} className={field}>
            <option value="ibu_hamil">Ibu hamil</option>
            <option value="nakes">Tenaga kesehatan (perlu verifikasi admin)</option>
            <option value="rumah_sakit">Rumah sakit (perlu verifikasi admin)</option>
          </select>
          <input name="nama" required minLength={2} placeholder="Nama lengkap" className={field} />
          <input name="no_wa" placeholder="No. WhatsApp (mis. 62812...)" pattern="\+?[0-9]{8,15}" className={field} />
          <select name="faskes_id" required className={field} defaultValue="">
            <option value="" disabled>{tipe === "puskesmas" ? "Pilih puskesmas / faskes" : "Pilih rumah sakit"}</option>
            {faskes.filter((x) => x.tipe === tipe).map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select>
          {peran === "ibu_hamil" && (
            <label className="block text-sm text-[#6c5d69]">HPHT (hari pertama haid terakhir)
              <input name="hpht" type="date" className={field} />
            </label>
          )}
          <input name="email" type="email" required placeholder="Email" className={field} />
          <input name="password" type="password" required minLength={8} placeholder="Kata sandi (min. 8 karakter)" className={field} />
          {error && <p role="alert" className="text-sm text-[#a4161a]">{error}</p>}
          <button disabled={loading} className="w-full rounded-lg bg-[#c2185b] py-2.5 font-semibold text-white disabled:opacity-50">
            {loading ? "Memproses..." : "Daftar"}
          </button>
        </form>
      )}
      <p className="mt-4 text-sm">Sudah punya akun? <Link href="/login" className="font-semibold text-[#c2185b]">Masuk</Link></p>
    </main>
  );
}
