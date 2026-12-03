"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthBingkai, { field } from "@/components/AuthBingkai";
import { NavLink, Tombol } from "@/components/tombol";

const PERAN = [["ibu_hamil", "Ibu hamil"], ["nakes", "Tenaga kesehatan"], ["rumah_sakit", "Rumah sakit"]];

export default function RegisterPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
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
    if (error) { setLoading(false); return setError(error.message); }
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
    } else {
      setLoading(false);
      setInfo("Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.");
    }
  }

  return (
    <AuthBingkai judul="Daftar akun SiagaPE" sub="Satu akun untuk memantau kehamilan bersama bidan dan dokter Anda.">
      {info ? (
        <p className="mt-5 rounded-2xl bg-[#e3f4ea] p-4 text-[#1f7a4d]">{info}</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-3">
          <div role="radiogroup" aria-label="Daftar sebagai" className="grid grid-cols-3 gap-1 rounded-2xl bg-[#fce4ec] p-1 text-xs font-bold">
            {PERAN.map(([k, l]) => (
              <button type="button" role="radio" aria-checked={peran === k} key={k} onClick={() => setPeran(k)}
                className={`rounded-xl px-2 py-2.5 transition ${peran === k ? "bg-white text-[#c2185b] shadow-sm" : "text-[#8a6a7c]"}`}>{l}</button>
            ))}
          </div>
          {peran !== "ibu_hamil" && <p className="rounded-2xl bg-[#eef3ff] p-3 text-xs text-[#3554b8]">Akun {peran === "nakes" ? "tenaga kesehatan" : "rumah sakit"} aktif setelah diverifikasi admin.</p>}
          <input name="nama" required minLength={2} placeholder="Nama lengkap" className={field} />
          <input name="no_wa" inputMode="tel" placeholder="No. WhatsApp (mis. 62812...)" pattern="\+?[0-9]{8,15}" className={field} />
          <select name="faskes_id" required className={field} defaultValue="">
            <option value="" disabled>{tipe === "puskesmas" ? "Pilih puskesmas / faskes" : "Pilih rumah sakit"}</option>
            {faskes.filter((x) => x.tipe === tipe).map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select>
          {peran === "ibu_hamil" && (
            <label className="block text-sm font-semibold text-[#7a6573]">HPHT (hari pertama haid terakhir)
              <input name="hpht" type="date" className={field + " mt-1"} />
            </label>
          )}
          <input name="email" type="email" required placeholder="Email" autoComplete="email" className={field} />
          <input name="password" type="password" required minLength={8} placeholder="Kata sandi (min. 8 karakter)" autoComplete="new-password" className={field} />
          {error && <p role="alert" className="rounded-2xl bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{error}</p>}
          <Tombol type="submit" busy={loading} teksBusy="Mendaftarkan..." ukuran="besar" className="w-full">Daftar</Tombol>
        </form>
      )}
      <p className="mt-5 text-center text-sm text-[#7a6573]">
        Sudah punya akun? <NavLink href="/login" className="font-bold text-[#c2185b]">Masuk</NavLink>
      </p>
    </AuthBingkai>
  );
}
