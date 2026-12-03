"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hitungIMT } from "@/lib/rules";

const inp = "w-full rounded-lg border border-[#d9c9d3] bg-white px-2 py-1.5 text-sm";
const GOL = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const PEND = ["Tidak sekolah", "SD", "SMP", "SMA/SMK", "Diploma", "Sarjana", "Pascasarjana"];
const v = (x) => (x === null || x === undefined ? "" : String(x));

// Kolom tabel Identitas: [label, [kunci ibu, tipe], [kunci suami/keluarga, tipe]]
const IDENTITAS = [
  ["Nama", ["nama", "text"], ["k_nama", "text"]],
  ["NIK", ["nik", "nik"], ["k_nik", "nik"]],
  ["No. JKN", ["no_jkn", "jkn"], ["k_no_jkn", "jkn"]],
  ["Fasilitas Kesehatan TK1", ["faskes_id", "puskesmas"], ["k_faskes_tk1", "text"]],
  ["Fasilitas Kesehatan Rujukan", ["faskes_rujukan_id", "rs"], ["k_faskes_rujukan", "text"]],
  ["Tempat Lahir", ["tempat_lahir", "text"], ["k_tempat_lahir", "text"]],
  ["Tanggal Lahir", ["tanggal_lahir", "date"], ["k_tanggal_lahir", "date"]],
  ["Pendidikan", ["pendidikan", PEND], ["k_pendidikan", PEND]],
  ["Pekerjaan", ["pekerjaan", "text"], ["k_pekerjaan", "text"]],
  ["Alamat Rumah", ["alamat_domisili", "text"], ["k_alamat", "text"]],
  ["Telepon", ["no_wa", "tel"], ["k_telepon", "tel"]],
  ["Golongan Darah", ["golongan_darah", GOL], ["k_golongan_darah", GOL]],
];
const PEMBIAYAAN = [
  ["Asuransi Lain", ["asuransi_lain", "text"], ["k_asuransi_lain", "text"]],
  ["Nomor", ["asuransi_lain_nomor", "text"], ["k_asuransi_lain_nomor", "text"]],
  ["Tanggal Berlaku", ["asuransi_lain_berlaku", "date"], ["k_asuransi_lain_berlaku", "date"]],
];
const IBU_TEKS = ["nama", "nik", "no_jkn", "tempat_lahir", "tanggal_lahir", "pendidikan", "pekerjaan", "alamat_domisili", "no_wa", "golongan_darah",
  "asuransi_lain", "asuransi_lain_nomor", "asuransi_lain_berlaku", "no_reg_kohort_ibu", "no_reg_kohort_bayi", "no_reg_kohort_balita",
  "no_catatan_medik_rs", "hpht", "riwayat_penyakit_ibu", "faskes_id", "faskes_rujukan_id", "puskesmas_domisili_id"];
const IBU_ANGKA = { gravida: "gravida", partus: "partus", abortus: "abortus", jumlah_anak_hidup: "jumlah_anak_hidup", tinggi: "tinggi_badan_cm", berat: "berat_badan_pra_hamil_kg" };
const KEL = ["nama", "nik", "no_jkn", "faskes_tk1", "faskes_rujukan", "tempat_lahir", "tanggal_lahir", "pendidikan", "pekerjaan", "alamat", "telepon", "golongan_darah", "asuransi_lain", "asuransi_lain_nomor", "asuransi_lain_berlaku"];

export default function ProfilForm({ userId, awal, kel, faskes }) {
  const supabase = useMemo(() => createClient(), []);
  const [f, setF] = useState(() => {
    const o = {};
    IBU_TEKS.forEach((k) => (o[k] = v(awal[k])));
    Object.entries(IBU_ANGKA).forEach(([k, col]) => (o[k] = v(awal[col])));
    KEL.forEach((k) => (o["k_" + k] = v(kel[k])));
    return o;
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const imt = hitungIMT(f.berat, f.tinggi);
  const g = f.gravida === "" ? null : +f.gravida, p = +f.partus || 0, a = +f.abortus || 0;
  const gpaSalah = g !== null && g < p + a;
  const usia = f.tanggal_lahir ? Math.floor((Date.now() - new Date(f.tanggal_lahir).getTime()) / (365.25 * 864e5)) : null;

  function Cell([k, t]) {
    const common = { value: f[k], onChange: set(k), className: inp, "aria-label": k };
    if (Array.isArray(t)) return <select {...common}><option value="">-</option>{t.map((x) => <option key={x}>{x}</option>)}</select>;
    if (t === "puskesmas" || t === "rs") {
      const tipe = t === "rs" ? "rumah_sakit" : "puskesmas";
      return <select {...common}><option value="">-</option>{faskes.filter((x) => x.tipe === tipe).map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>;
    }
    if (t === "date") return <input type="date" {...common} />;
    if (t === "nik") return <input {...common} inputMode="numeric" maxLength={16} />;
    if (t === "jkn") return <input {...common} inputMode="numeric" maxLength={13} />;
    if (t === "tel") return <input {...common} inputMode="tel" placeholder="62812..." />;
    return <input {...common} maxLength={k === "nama" || k === "k_nama" ? 100 : 300} />;
  }
  const Tabel = (baris, judul) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-sm">
        <thead><tr className="bg-[#fdf3c7]"><th className="w-1/3 p-2">{judul}</th><th className="p-2">Ibu</th><th className="p-2">Suami/Keluarga</th></tr></thead>
        <tbody>{baris.map(([l, i, s]) => (
          <tr key={l} className="border-t border-[#e4dfe8]"><th className="bg-[#faf6f8] p-2 font-medium">{l}</th><td className="p-1.5">{Cell(i)}</td><td className="p-1.5">{Cell(s)}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
  const Baris = (l, k, props = {}) => (
    <label key={k} className="block text-xs text-[#6c5d69]">{l}
      <input value={f[k]} onChange={set(k)} className={inp} {...props} />
    </label>
  );

  async function simpan(e) {
    e.preventDefault();
    setErr(""); setOk("");
    for (const [k, re, m] of [["nik", /^\d{16}$/, "NIK ibu harus 16 digit"], ["k_nik", /^\d{16}$/, "NIK suami/keluarga harus 16 digit"],
      ["no_jkn", /^\d{13}$/, "No. JKN ibu harus 13 digit"], ["k_no_jkn", /^\d{13}$/, "No. JKN suami/keluarga harus 13 digit"],
      ["no_wa", /^\+?\d{8,15}$/, "Telepon ibu tidak valid (8 sampai 15 digit)"], ["k_telepon", /^\+?\d{8,15}$/, "Telepon suami/keluarga tidak valid (8 sampai 15 digit)"]]) {
      if (f[k] && !re.test(f[k])) return setErr(m + ".");
    }
    if (f.tanggal_lahir && new Date(f.tanggal_lahir) > new Date()) return setErr("Tanggal lahir tidak boleh di masa depan.");
    if (gpaSalah) return setErr("Kehamilan ke- (G) tidak boleh lebih kecil dari persalinan + keguguran.");
    setBusy(true);
    const s = (x) => (String(x).trim() === "" ? null : String(x).trim());
    const ibu = {};
    IBU_TEKS.forEach((k) => (ibu[k] = s(f[k])));
    ibu.nama = f.nama.trim();
    Object.entries(IBU_ANGKA).forEach(([k, col]) => (ibu[col] = f[k] === "" ? null : +f[k]));
    const { error } = await supabase.from("profiles").update(ibu).eq("id", userId);
    let e2 = null;
    if (!error && KEL.some((k) => f["k_" + k] !== "")) {
      const row = { pasien_id: userId, updated_at: new Date().toISOString() };
      KEL.forEach((k) => (row[k] = s(f["k_" + k])));
      e2 = (await supabase.from("keluarga_ibu").upsert(row, { onConflict: "pasien_id" })).error;
    }
    setBusy(false);
    if (error || e2) return setErr("Gagal menyimpan: " + (error || e2).message);
    setOk("Profil tersimpan.");
  }

  return (
    <form onSubmit={simpan} className="space-y-5">
      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        {Tabel(IDENTITAS, "Identitas")}
        <p className="mt-2 text-xs text-[#6c5d69]">Kolom Anak pada Buku KIA diisi setelah bayi lahir dan belum tersedia di aplikasi ini. Mengubah Fasilitas Kesehatan TK1 menentukan tenaga kesehatan mana yang dapat melihat data Anda.</p>
      </section>

      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        <h2 className="mb-2 rounded bg-[#8a8a8f] px-2 py-1 text-sm font-semibold text-white">Pembiayaan Lain</h2>
        {Tabel(PEMBIAYAAN, "Pembiayaan")}
      </section>

      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        <h2 className="mb-2 rounded bg-[#8a8a8f] px-2 py-1 text-sm font-semibold text-white">Fasilitas Pelayanan Kesehatan</h2>
        <p className="mb-2 text-sm font-semibold">Primer</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-[#6c5d69]">Puskesmas Domisili
            <select value={f.puskesmas_domisili_id} onChange={set("puskesmas_domisili_id")} className={inp}><option value="">-</option>
              {faskes.filter((x) => x.tipe === "puskesmas").map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
          </label>
          {Baris("No. Reg. Kohort Ibu", "no_reg_kohort_ibu")}
          {Baris("No. Reg. Kohort Bayi", "no_reg_kohort_bayi")}
          {Baris("No. Reg. Kohort Balita dan Anak Pra-Sekolah", "no_reg_kohort_balita")}
        </div>
        <p className="mb-2 mt-4 text-sm font-semibold">Sekunder</p>
        <div className="grid gap-3 sm:grid-cols-2">{Baris("No. Catatan Medik RS", "no_catatan_medik_rs")}</div>
      </section>

      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        <h2 className="mb-1 font-semibold">Riwayat Singkat Kesehatan Ibu <span className="rounded bg-[#2e9b5a] px-2 py-0.5 text-xs text-white">Diisi oleh Tenaga Kesehatan</span></h2>
        <p className="mb-3 text-xs text-[#6c5d69]">Dapat diisi sementara oleh ibu dan diverifikasi tenaga kesehatan saat kontrol.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="block text-xs text-[#6c5d69]">Usia Ibu (dari tanggal lahir)<input readOnly value={usia ?? ""} className={inp + " bg-[#faf6f8]"} /></label>
          {Baris("Kehamilan ke- (G)", "gravida", { type: "number", min: 0, max: 20 })}
          {Baris("Jumlah persalinan (P)", "partus", { type: "number", min: 0, max: 20 })}
          {Baris("Riwayat keguguran (A)", "abortus", { type: "number", min: 0, max: 20 })}
          {Baris("Jumlah anak lahir hidup", "jumlah_anak_hidup", { type: "number", min: 0, max: 20 })}
          {Baris("HPHT", "hpht", { type: "date" })}
          {Baris("Tinggi badan (cm)", "tinggi", { type: "number", min: 100, max: 220, step: "0.1" })}
          {Baris("Berat badan sebelum hamil (kg)", "berat", { type: "number", min: 25, max: 250, step: "0.1" })}
        </div>
        <label className="mt-3 block text-xs text-[#6c5d69]">Riwayat Penyakit Ibu
          <textarea value={f.riwayat_penyakit_ibu} onChange={set("riwayat_penyakit_ibu")} maxLength={500} rows={2} className={inp} />
        </label>
        <p className="mt-3 text-sm">Status GPA: <b>{g !== null ? `G${g}P${p}A${a}` : "-"}</b>{gpaSalah && <span className="ml-2 text-[#a4161a]">G tidak boleh lebih kecil dari P + A</span>}</p>
        <p className="mt-1 text-sm">IMT sebelum hamil: <b>{imt !== null ? imt.toFixed(1) + " kg/m²" : "-"}</b>
          {imt !== null && imt > 30 && <span className="ml-2 text-[#7a5200]">IMT &gt; 30 termasuk faktor risiko sedang preeklampsia (lembar KIA)</span>}</p>
      </section>

      {err && <p role="alert" className="rounded-lg bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{err}</p>}
      {ok && <p role="status" className="rounded-lg bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">{ok}</p>}
      <button disabled={busy} className="rounded-lg bg-[#c2185b] px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Menyimpan..." : "Simpan identitas"}</button>
      <p className="text-xs text-[#6c5d69]">NIK, No. JKN, dan alamat adalah data pribadi. Hanya Anda, tenaga kesehatan di faskes Anda, dan rumah sakit yang menerima rujukan Anda yang dapat melihatnya.</p>
    </form>
  );
}
