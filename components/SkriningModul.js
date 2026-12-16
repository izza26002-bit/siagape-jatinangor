"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DIPSTIK, SAMPLE, jadwalANC, parseOCR } from "@/lib/rules";
import { hariIni } from "@/lib/ui";
import { IlustrasiBelumSkrining } from "@/components/ilustrasi";
import { Spinner, Tombol } from "@/components/tombol";
import { TINGGI_ITEMS, SEDANG_ITEMS, GEJALA_ITEMS, WARNA, BADGE, nilaiKlinis } from "@/lib/triase";

const inp = "w-full rounded-xl border border-[#f3c6d8] bg-[#fffafc] px-3 py-2.5 text-sm outline-none focus:border-[#c2185b] focus:ring-4 focus:ring-[#c2185b]/10";
const sec = "rounded-3xl bg-white p-4 shadow-sm";
const nul = (x) => (x === "" || x === undefined || x === null ? null : +x);
const fmt = (t) => t.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.75));
    return new File([blob], "kia.jpg", { type: "image/jpeg" });
  } catch { return file; }
}

export default function SkriningModul({ pasienId, awal, mode, kembali, namaSaya }) {
  const supabase = useMemo(() => createClient(), []);
  const ibu = mode === "ibu";
  const fileRef = useRef(null);
  const [d, setD] = useState({
    tanggal: hariIni(), pemeriksa: ibu ? "" : namaSaya, hpht: "", gw: "", usia: "", gravida: "", partus: "", abortus: "",
    konsepsi: "alami", janin: "tunggal", ft: {}, fs: {}, gj: {}, berat: "", tb: "", sys: "", dia: "", tfu: "", djj: "", edema: false,
    protein: "", hb: "", trombosit: "", gula: "", uta: "", uta_abn: false, plgf: "", plgf_abn: false, pappa: "",
    upcr: "", sgot: "", sgpt: "", kreat: "", sflt: "", ...awal,
  });
  const [tab, setTab] = useState("A");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [sumber, setSumber] = useState("manual");
  const [notice, setNotice] = useState("");
  const [aksi, setAksi] = useState(""); // "ekstrak" | "simpan" | ""
  const busy = !!aksi;
  const setBusy = (v, nama) => setAksi(v ? nama : "");
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(null);
  const r = useMemo(() => nilaiKlinis(d), [d]);
  const W = WARNA[r.warna];
  // Keamanan klinis: HIJAU (risiko rendah) hanya ditampilkan bila data minimal sudah ada (usia kehamilan +
  // tekanan darah). Temuan MERAH/KUNING tetap langsung ditampilkan begitu terdeteksi.
  const tdLengkap = d.sys !== "" && d.dia !== "";
  const belumDinilai = r.warna === "hijau" && !(d.gw !== "" && tdLengkap);
  const gw = d.gw === "" ? null : +d.gw;
  const jadwal = r.warna === "kuning" && gw !== null ? jadwalANC(gw) : [];
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggle = (g, k) => (e) => setD((x) => ({ ...x, [g]: { ...x[g], [k]: e.target.checked } }));

  const Num = (k, l, p = {}) => (
    <label key={k} className="text-xs text-[#6c5d69]">{l}
      <input type="number" inputMode="decimal" step="any" min="0" value={d[k]} onChange={set(k)} className={inp} {...p} />
    </label>
  );
  const Cek = (g, [k, l]) => (
    <label key={k} className="flex items-start gap-3 py-1.5 text-sm">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={!!d[g][k]} onChange={toggle(g, k)} /><span>{l}</span>
    </label>
  );

  function hitungHpht() {
    if (!d.hpht) return;
    setD((x) => ({ ...x, gw: Math.max(0, Math.floor((new Date(d.tanggal) - new Date(d.hpht)) / (7 * 864e5))) }));
  }

    async function ekstrak() {
    if (!file) return setErr("Pilih foto halaman Buku KIA terlebih dahulu.");
    setBusy(true, "ekstrak"); setErr(""); setSaved(null);
    try {
      const fd = new FormData();
      fd.append("file", await shrink(file));
      const res = await fetch("/api/ocr", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "OCR gagal");

      const p = parseOCR(j.text);
      const ex = j.extracted || {};
      setOcrText(j.text); setSumber("ocr");

        // Petakan kode risiko terdeteksi ke kunci checkbox TINGGI_ITEMS, SEDANG_ITEMS, & dropdown
      const ftBaru = { ...d.ft };
      const fsBaru = { ...d.fs };
      const daftarTerdeteksi = ex.kriteriaTerdeteksi || [];
      let konsepsiBaru = d.konsepsi;
      let janinBaru = d.janin;
      let partusBaru = d.partus;
      let usiaBaru = d.usia;

      for (const item of daftarTerdeteksi) {
        if (TINGGI_ITEMS.some(([k]) => k === item.kode)) ftBaru[item.kode] = true;
        if (SEDANG_ITEMS.some(([k]) => k === item.kode)) fsBaru[item.kode] = true;
        if (item.kode === "art") konsepsiBaru = "art";
        if (item.kode === "multipel") janinBaru = "multipel";
        if (item.kode === "nulipara" && partusBaru === "") partusBaru = "0";
        if (item.kode === "usia_35" && usiaBaru === "") usiaBaru = "35";
      }

      setD((x) => ({
        ...x,
        sys: ex.sbp ?? p.sys ?? x.sys,
        dia: ex.dbp ?? p.dia ?? x.dia,
        tb: p.tinggi ?? x.tb,
        berat: ex.beratBadan ?? p.berat ?? x.berat,
        protein: ex.proteinuria ?? x.protein,
        ft: ftBaru,
        fs: fsBaru,
        konsepsi: konsepsiBaru,
        janin: janinBaru,
        partus: partusBaru,
        usia: usiaBaru,
      }));

      const infoTambahan = [];
      if (ex.proteinuria) infoTambahan.push(`Proteinuria ${ex.proteinuria}`);
      if (daftarTerdeteksi.length) {
        infoTambahan.push(`Tercentang: ${daftarTerdeteksi.map((k) => k.label).join(", ")}`);
      }

      setNotice(
        Object.keys(p).length || infoTambahan.length
          ? `Teks terbaca${infoTambahan.length ? ` (${infoTambahan.join(" | ")})` : ""}. Periksa kembali angka dan centang, lalu klik "Simpan skrining" di bawah.`
          : "Teks terbaca, tetapi belum ada kotak yang dicentang pada lembar foto. Silakan centang manual lalu simpan."
      );

    } catch (e) {
      setSumber("contoh"); setOcrText("");
      setD((x) => ({ ...x, sys: SAMPLE.sys, dia: SAMPLE.dia, tb: SAMPLE.tinggi, berat: SAMPLE.berat, usia: SAMPLE.usia, partus: SAMPLE.partus }));
      setNotice(`OCR tidak tersedia (${e.message}). Form diisi DATA CONTOH untuk demonstrasi; koreksi sebelum menyimpan.`);
    } finally { setBusy(false); }
  }

  async function simpan() {
    if (gw === null || gw < 0 || gw > 42) return setErr("Isi usia kehamilan (0 sampai 42 minggu).");
    if ((d.sys === "") !== (d.dia === "")) return setErr("Isi sistolik dan diastolik bersamaan, atau kosongkan keduanya.");
    setBusy(true, "simpan"); setErr("");
    const keys = (o) => Object.keys(o).filter((k) => o[k]);
    const { data, error } = await supabase.from("skrining_preeklampsia").insert({
      pasien_id: pasienId, tanggal_pemeriksaan: d.tanggal, usia_kehamilan_minggu: gw,
      nama_pemeriksa: d.pemeriksa.trim() || null, hasil_ocr_mentah: ocrText || null,
      alasan_triase: r.alasan,
      data_anamnesis: {
        usia_ibu: nul(d.usia), hpht: d.hpht || null, gravida: nul(d.gravida), partus: nul(d.partus), abortus: nul(d.abortus),
        metode_konsepsi: d.konsepsi, jumlah_janin: d.janin, faktor_tinggi: keys(d.ft), faktor_sedang: keys(d.fs),
        red_flags: gw >= 20 ? keys(d.gj) : [], sumber,
      },
      data_fisik: { bb_kg: nul(d.berat), tb_cm: nul(d.tb), sbp: nul(d.sys), dbp: nul(d.dia), tfu_cm: nul(d.tfu), djj: nul(d.djj), edema_nondependen: !!d.edema },
      data_penunjang: ibu ? {} : {
        protein_urin: d.protein || null, hemoglobin: nul(d.hb), trombosit: nul(d.trombosit), gula_darah: nul(d.gula),
        uta_pi_mom: nul(d.uta), uta_pi_abnormal: !!d.uta_abn, plgf: nul(d.plgf), plgf_abnormal: !!d.plgf_abn, pappa_mom: nul(d.pappa),
        upcr: nul(d.upcr), sgot: nul(d.sgot), sgpt: nul(d.sgpt), kreatinin: nul(d.kreat), sflt_plgf: nul(d.sflt),
      },
    }).select().single();
    if (error) { setBusy(false); return setErr("Gagal menyimpan: " + error.message); }

    let jumlah = null;
    if (data.kategori_triase === "kuning") { // otomatis buat jadwal ANC rapat (tiap 2 minggu dari mgg 20, tiap minggu dari mgg 28)
      const j = await supabase.rpc("buat_jadwal_anc", { p_pasien: pasienId, p_usia_minggu: gw });
      if (j.error) setErr("Skrining tersimpan, tetapi jadwal ANC gagal dibuat: " + j.error.message); else jumlah = j.data;
    }
    setSaved({ ...data, jumlah });
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {/* Hasil triase real-time */}
      {belumDinilai ? (
        <div role="status" className="sticky top-2 z-10 flex items-center gap-3 rounded-3xl border border-[#e2dde5] bg-[#f4f2f5] p-4 text-[#4d4552] shadow">
          <IlustrasiBelumSkrining className="size-12 shrink-0" />
          <div>
            <span className="inline-block rounded-full bg-[#8d8592] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">Belum Diskrining</span>
            <p className="mt-1 text-sm font-bold">{d.gw === "" ? "Isi usia kehamilan dan tekanan darah untuk melihat hasil triase." : "Tekanan darah belum diisi: risiko belum dapat dinilai."}</p>
            <p className="text-xs">Lakukan skrining awal (&lt; 20 minggu). {ibu && !tdLengkap ? "Bila belum diukur, tenaga kesehatan akan melengkapinya." : ""}</p>
          </div>
        </div>
      ) : (
      <div role={r.warna === "merah" ? "alert" : "status"} className={`sticky top-2 z-10 rounded-3xl p-4 shadow ${W.kelas}`}>
        <p className="text-lg font-bold">{W.judul}</p>
        <p className="text-sm">{ibu ? W.ibu : W.nakes}</p>
        {r.warna === "merah" && ibu && <a href="tel:112" className="mt-2 inline-block rounded-full bg-white px-4 py-2 font-bold text-[#b3141a]">Hubungi 112 (darurat)</a>}
      </div>
      )}

      {/* Unggah foto + ekstraksi */}
      <section id="scan-kia" className={sec + " scroll-mt-4"}>
        <h2 className="font-semibold">Scan foto halaman Buku KIA (opsional)</h2>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const g = e.target.files[0]; if (g) { setFile(g); setPreview(URL.createObjectURL(g)); setErr(""); } }} />
        <div className="mt-2 flex flex-wrap gap-2">
          <Tombol type="button" gaya="garis" onClick={() => fileRef.current.click()}>{file ? "Ganti foto" : "Pilih foto"}</Tombol>
          <Tombol type="button" onClick={ekstrak} busy={aksi === "ekstrak"} disabled={busy} teksBusy="Membaca foto...">Ekstrak Data</Tombol>
        </div>
        {preview && <img src={preview} alt="Pratinjau halaman KIA" className="mt-2 max-h-48 rounded-lg border border-[#e4dfe8]" />}
        {notice && <p className="mt-2 rounded-lg bg-[#fff1d6] p-2 text-sm text-[#7a5200]">{notice}</p>}
      </section>

      {/* MODUL 1 */}
      <details open className={sec}>
        <summary className="cursor-pointer font-semibold">Modul 1: Data dasar dan anamnesis</summary>
        <h3 className="mt-3 text-sm font-semibold">A. Demografi dan kehamilan</h3>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="text-xs text-[#6c5d69]">Tanggal<input type="date" value={d.tanggal} onChange={set("tanggal")} className={inp} /></label>
          {Num("usia", "Usia ibu (tahun)")}
          {Num("gw", "Usia kehamilan (minggu) *")}
          <div className="col-span-2 text-xs text-[#6c5d69]">HPHT atau USG TM1
            <div className="flex gap-1"><input type="date" value={d.hpht} onChange={set("hpht")} className={inp} /><button type="button" onClick={hitungHpht} className="shrink-0 rounded-xl border-2 border-[#c2185b] px-3 text-xs font-bold text-[#c2185b] active:scale-95">Hitung</button></div>
          </div>
          {Num("gravida", "Gravida (G)")}{Num("partus", "Partus (P)")}{Num("abortus", "Abortus (A)")}
          <label className="text-xs text-[#6c5d69]">Metode konsepsi
            <select value={d.konsepsi} onChange={set("konsepsi")} className={inp}><option value="alami">Alami</option><option value="art">IVF / bayi tabung</option></select></label>
          <label className="text-xs text-[#6c5d69]">Jumlah janin
            <select value={d.janin} onChange={set("janin")} className={inp}><option value="tunggal">Tunggal</option><option value="multipel">Multipel (kembar)</option></select></label>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-[#a4161a]">B. Faktor risiko tinggi</h3>
        {TINGGI_ITEMS.map((it) => Cek("ft", it))}
        <h3 className="mt-3 text-sm font-semibold text-[#7a5200]">C. Faktor risiko sedang</h3>
        {SEDANG_ITEMS.map((it) => Cek("fs", it))}
        {gw !== null && gw >= 20 ? (<>
          <h3 className="mt-3 text-sm font-semibold text-[#a4161a]">D. Red flags (usia kehamilan ≥ 20 minggu)</h3>
          {GEJALA_ITEMS.map((it) => Cek("gj", it))}
        </>) : <p className="mt-3 text-xs text-[#6c5d69]">D. Skrining red flags muncul otomatis bila usia kehamilan ≥ 20 minggu.</p>}
      </details>

      {/* MODUL 2 */}
      <details open className={sec}>
        <summary className="cursor-pointer font-semibold">Modul 2: Pemeriksaan fisik</summary>
        {ibu && <p className="mt-2 text-xs text-[#6c5d69]">Isi yang Ibu ketahui saja. Tekanan darah boleh dikosongkan bila belum diukur; tenaga kesehatan akan melengkapinya.</p>}
        <div className="mt-3 grid grid-cols-2 gap-3">
          {Num("berat", "BB sebelum hamil / TM1 (kg)")}{Num("tb", "Tinggi badan (cm)")}
          {Num("sys", "Sistolik (mmHg)")}{Num("dia", "Diastolik (mmHg)")}
          {!ibu && <>{Num("tfu", "TFU (cm)")}{Num("djj", "DJJ (x/menit)")}
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" className="size-5" checked={d.edema} onChange={set("edema")} />Edema non-dependen wajah/tangan</label></>}
        </div>
        <p className="mt-3 text-sm">IMT: <b>{r.imt !== null ? r.imt.toFixed(1) + " kg/m²" : "-"}</b> · MAP: <b>{r.map !== null ? r.map.toFixed(1) + " mmHg" : "-"}</b></p>
      </details>

      {/* MODUL 3 */}
      {ibu ? (
        <p className={sec + " text-sm text-[#6c5d69]"}>Modul 3 (pemeriksaan penunjang: urin, darah, USG Doppler, dan penanda biokimia) diisi oleh tenaga kesehatan atau rumah sakit. Ibu dapat menyimpan skrining awal tanpa modul ini.</p>
      ) : (
        <details className={sec}>
          <summary className="cursor-pointer font-semibold">Modul 3: Pemeriksaan penunjang (opsional)</summary>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            {[["A", "A. Skrining dasar (FKTP)"], ["B", "B. Skrining lanjutan RS (11-13+6 mgg)"], ["C", "C. Panel konfirmasi RS (≥ 20 mgg)"]].map(([k, l]) => (
              <button type="button" key={k} onClick={() => setTab(k)} className={`rounded-full border px-3 py-1 ${tab === k ? "border-[#c2185b] bg-[#c2185b] text-white" : "border-[#d9c9d3]"}`}>{l}</button>
            ))}
          </div>
          {tab === "A" && (
            <div className="mt-3 grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="text-xs text-[#6c5d69]">Protein urin (dipstik)<select value={d.protein} onChange={set("protein")} className={inp}><option value="">-</option>{DIPSTIK.map((x) => <option key={x}>{x}</option>)}</select></label>
              {Num("hb", "Hemoglobin (g/dL)")}{Num("trombosit", "Trombosit (/µL), alert < 100.000")}{Num("gula", "Gula darah puasa/sewaktu (mg/dL)")}
            </div>
          )}
          {tab === "B" && (<>
            {gw !== null && (gw < 11 || gw > 14) && <p className="mt-3 text-xs text-[#7a5200]">Skrining kombinasi dianjurkan pada usia kehamilan 11 sampai 13+6 minggu.</p>}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>{Num("uta", "Mean UtA-PI (MoM)")}<label className="mt-1 flex gap-2 text-xs"><input type="checkbox" checked={d.uta_abn} onChange={set("uta_abn")} />Abnormal (&gt; persentil 95 / notching bilateral)</label></div>
              <div>{Num("plgf", "PlGF (pg/mL atau MoM)")}<label className="mt-1 flex gap-2 text-xs"><input type="checkbox" checked={d.plgf_abn} onChange={set("plgf_abn")} />Abnormal (&lt; persentil 5)</label></div>
              <div>{Num("pappa", "PAPP-A (MoM)")}<p className="mt-1 text-xs text-[#6c5d69]">Abnormal bila &lt; 0,4 MoM (otomatis)</p></div>
            </div>
          </>)}
          {tab === "C" && (<>
            {gw !== null && gw < 20 && <p className="mt-3 text-xs text-[#7a5200]">Panel konfirmasi dianjurkan pada usia kehamilan ≥ 20 minggu bila terdeteksi hipertensi atau risiko tinggi.</p>}
            <div className="mt-3 grid grid-cols-2 gap-3">
              {Num("upcr", "Rasio protein/kreatinin urin (positif ≥ 0,3)")}{Num("sgot", "SGOT/AST (U/L)")}{Num("sgpt", "SGPT/ALT (U/L)")}
              {Num("kreat", "Kreatinin serum (mg/dL, abnormal > 1,1)")}{Num("sflt", "Rasio sFlt-1/PlGF (> 38 tinggi; > 85 sangat tinggi)")}
            </div>
          </>)}
        </details>
      )}

      {/* Dasar triase */}
      <section className={sec}>
        <h2 className="font-semibold">Dasar penilaian</h2>
        {[["Kriteria merah", r.merah], ["Kriteria kuning", r.kuning], ["Catatan dan peringatan", r.peringatan]].map(([l, a]) => a.length > 0 && (
          <div key={l} className="mt-2"><p className="text-sm font-semibold">{l}</p><ul className="list-disc pl-5 text-sm">{a.map((x) => <li key={x}>{x}</li>)}</ul></div>
        ))}
        {!r.merah.length && !r.kuning.length && !r.peringatan.length && <p className="mt-1 text-sm text-[#6c5d69]">Tidak ada temuan.</p>}
        {jadwal.length > 0 && <p className="mt-3 text-sm"><b>Jadwal ANC rapat otomatis</b> (tiap 2 minggu mulai minggu 20, tiap minggu mulai minggu 28): {jadwal.length} kunjungan, {jadwal.slice(0, 5).map((j) => `mgg ${j.minggu} (${fmt(j.tanggal)})`).join(", ")}{jadwal.length > 5 ? ", ..." : ""}</p>}
        <label className="mt-4 block text-xs text-[#6c5d69]">{ibu ? "Nama tenaga kesehatan pemeriksa (bila ada)" : "Nama pemeriksa"}
          <input value={d.pemeriksa} onChange={set("pemeriksa")} maxLength={100} className={inp} /></label>
      </section>

      {err && <p role="alert" className="rounded-lg bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{err}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Tombol type="button" gaya="gelap" ukuran="besar" onClick={simpan} busy={aksi === "simpan"} disabled={busy || !!saved} teksBusy="Menyimpan...">{saved ? "Tersimpan ✓" : "Simpan skrining"}</Tombol>
        {saved && <Link href={kembali} className="text-sm font-bold text-[#c2185b] underline">Kembali</Link>}
      </div>
      {saved && (
        <div className="rounded-lg bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">
          <p>Tersimpan. Hasil dari database: <b className={`rounded-full px-2 py-0.5 ${BADGE[saved.kategori_triase][1]}`}>{BADGE[saved.kategori_triase][0]}</b>
            {saved.kategori_triase !== r.warna && " (berbeda dari pratinjau; gunakan hasil database)"}
            {saved.jumlah !== null && ` · ${saved.jumlah} jadwal ANC baru ditambahkan.`}</p>
          {!ibu && <p className="mt-1">{saved.rekomendasi_klinis}</p>}
          {!ibu && <p className="mt-1 text-xs">Hasil triase dan ringkasan klinis ini otomatis terlampir bila Anda membuat rujukan dari dasbor.</p>}
        </div>
      )}
      <p className="text-xs text-[#6c5d69]">Alat bantu dukungan keputusan, bukan diagnosis. Keputusan klinis, pemberian obat/suplemen, dan tata laksana tetap oleh dokter atau tenaga medis sesuai PNPK.</p>
    </div>
  );
}
