"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function FormEditProfil({ profil }) {
  const supabase = createClient();
  const router = useRouter();

  const [nama, setNama] = useState(profil?.nama || "");
  const [noWa, setNoWa] = useState(profil?.no_wa || "");
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState({ tipe: "", teks: "" });

  const handleSimpan = async (e) => {
    e.preventDefault();
    setLoading(true);
    setPesan({ tipe: "", teks: "" });

    if (noWa && !/^\+?\d{8,15}$/.test(noWa.trim())) {
      setLoading(false);
      return setPesan({ tipe: "error", teks: "Nomor WhatsApp harus 8–15 digit angka." });
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        nama: nama.trim(),
        no_wa: noWa.trim() || null,
      })
      .eq("id", profil.id);

    setLoading(false);

    if (error) {
      setPesan({ tipe: "error", teks: "Gagal menyimpan profil: " + error.message });
    } else {
      setPesan({ tipe: "sukses", teks: "Profil berhasil diperbarui!" });
      router.refresh();
    }
  };

  return (
    <form onSubmit={handleSimpan} className="bg-white rounded-2xl p-6 border border-[#e4dfe8] shadow-sm max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">
        Edit Profil Pengguna
      </h2>

      {pesan.teks && (
        <div className={`p-3 rounded-xl text-sm font-medium ${
          pesan.tipe === "error" ? "bg-[#fde4e4] text-[#a4161a]" : "bg-[#e3f4ea] text-[#1f7a4d]"
        }`}>
          {pesan.teks}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1">
          Nama Lengkap
        </label>
        <input
          type="text"
          required
          maxLength={100}
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Masukkan nama lengkap"
          className="w-full rounded-xl border border-[#d9c9d3] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#c2185b]"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1">
          Nomor WhatsApp
        </label>
        <input
          type="tel"
          inputMode="tel"
          value={noWa}
          onChange={(e) => setNoWa(e.target.value)}
          placeholder="Contoh: 6281234567890"
          className="w-full rounded-xl border border-[#d9c9d3] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#c2185b]"
        />
      </div>

      <div className="pt-2 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Kembali
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#c2185b] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
