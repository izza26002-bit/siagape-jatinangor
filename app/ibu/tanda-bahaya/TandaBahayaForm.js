"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Item sesuai kolom "Pemantauan Mingguan" pada Lembar Pemantauan Ibu Hamil, Buku KIA 2024.
const KIA = [
  ["demam_2_hari", "Demam lebih dari 2 hari"],
  ["sakit_kepala_berat", "Pusing/sakit kepala berat"],
  ["sulit_tidur_cemas", "Sulit tidur/cemas berlebih"],
  ["risiko_tb", "Risiko TB: batuk lebih dari 2 minggu atau kontak serumah dengan penderita TB"],
  ["gerakan_janin_berkurang", "Gerakan bayi: tidak ada atau kurang dari 10x dalam 12 jam setelah minggu ke-24"],
  ["nyeri_perut_hebat", "Nyeri perut hebat"],
  ["keluar_cairan", "Keluar cairan dari jalan lahir: sangat banyak atau berbau"],
  ["sakit_kencing", "Sakit saat kencing, atau keluar keputihan atau gatal di daerah kemaluan"],
  ["diare_berulang", "Diare berulang"],
];
// Tambahan khusus preeklampsia (PNPK dan tanda bahaya KIA); tidak ada pada kolom lembar pemantauan
const PNPK = [
  ["pandangan_kabur", "Pandangan kabur atau berkunang-kunang"],
  ["nyeri_ulu_hati", "Nyeri ulu hati atau perut kanan atas"],
  ["bengkak_mendadak", "Bengkak mendadak di wajah atau tangan"],
];
const GAWAT = [
  ["kejang", "Kejang atau pingsan"],
  ["sesak_berat", "Sesak napas berat"],
  ["perdarahan", "Perdarahan dari jalan lahir"],
];
const LABEL = Object.fromEntries([...KIA, ...PNPK, ...GAWAT]);
// Harus sama dengan daftar red flag pada trigger hitung_red_flag() di database
const MERAH = new Set(["sakit_kepala_berat", "pandangan_kabur", "nyeri_ulu_hati", "bengkak_mendadak", "gerakan_janin_berkurang", "nyeri_perut_hebat", "keluar_cairan", "kejang", "sesak_berat", "perdarahan"]);
const trimester = (w) => (w <= 12 ? "Trimester I" : w <= 27 ? "Trimester II" : "Trimester III");
const waNomor = (n) => { const d = (n || "").replace(/\D/g, ""); return d.startsWith("0") ? "62" + d.slice(1) : d; };
const dariRiwayat = (r) => ({ pilih: Object.fromEntries((r?.gejala_tercentang || []).map((k) => [k, true])), pk: !!r?.pemeriksaan_kehamilan, kelas: !!r?.kelas_ibu_hamil });

export default function TandaBahayaForm({ pasienId, mingguAwal, nakes, riwayatAwal }) {
  const supabase = useMemo(() => createClient(), []);
  const awal = dariRiwayat(riwayatAwal.find((x) => x.minggu_ke === mingguAwal));
  const [minggu, setMinggu] = useState(mingguAwal);
  const [pilih, setPilih] = useState(awal.pilih);
  const [pk, setPk] = useState(awal.pk);
  const [kelas, setKelas] = useState(awal.kelas);
  const [riwayat, setRiwayat] = useState(riwayatAwal);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  const gerakOK = +minggu > 24; // kolom gerakan bayi diabu-abukan sampai minggu ke-24 pada lembar KIA
  const dipilih = Object.keys(pilih).filter((k) => pilih[k] && (k !== "gerakan_janin_berkurang" || gerakOK));
  const merah = dipilih.some((k) => MERAH.has(k));
  const periksa = dipilih.length > 0; // KIA: ada kondisi tercentang, segera ke Puskesmas/Rumah Sakit
  const teks = `[PEMANTAUAN KIA] Minggu ke-${minggu || "?"}: ${dipilih.map((k) => LABEL[k]).join("; ")}. Mohon arahan segera.`;
  const nakesUtama = nakes[0];

  function gantiMinggu(v) {
    setMinggu(v); setInfo("");
    const d = dariRiwayat(riwayat.find((x) => x.minggu_ke === +v));
    setPilih(d.pilih); setPk(d.pk); setKelas(d.kelas);
  }

  async function simpan() {
    if (!minggu || +minggu < 4 || +minggu > 42) return setErr("Isi minggu kehamilan (4 sampai 42).");
    setBusy(true); setErr(""); setInfo("");
    const { data, error } = await supabase.from("ceklist_tanda_bahaya")
      .upsert({ pasien_id: pasienId, minggu_ke: +minggu, gejala_tercentang: dipilih, pemeriksaan_kehamilan: pk, kelas_ibu_hamil: kelas }, { onConflict: "pasien_id,minggu_ke" })
      .select().single();
    setBusy(false);
    if (error) return setErr("Gagal menyimpan: " + error.message + ". Bila ada kondisi yang tercentang, tetap segera periksa ke fasilitas kesehatan.");
    setRiwayat((r) => [data, ...r.filter((x) => x.minggu_ke !== data.minggu_ke)].sort((a, b) => b.minggu_ke - a.minggu_ke));
    setInfo(data.is_red_flag ? "Tersimpan. Status red flag: AKTIF." : data.perlu_periksa ? "Tersimpan. Ada kondisi yang perlu diperiksakan." : "Tersimpan. Tidak ada kondisi yang perlu diperiksakan minggu ini.");
  }

  async function kirimPesan() {
    setBusy(true); setErr("");
    const { error } = await supabase.from("pesan_konsultasi").insert({ penerima_id: nakesUtama.id, isi_pesan: teks });
    setBusy(false);
    setErr(error ? "Pesan gagal terkirim: " + error.message : "");
    if (!error) setInfo(`Pesan dikirim ke ${nakesUtama.nama}.`);
  }

  const Cek = ([k, l], disabled = false) => (
    <label key={k} className={`flex items-start gap-3 rounded-lg border border-[#e4dfe8] p-3 ${disabled ? "bg-[#ece8ee] text-[#8b8190]" : "bg-white"}`}>
      <input type="checkbox" className="mt-1 size-5" disabled={disabled} checked={!!pilih[k] && !disabled} onChange={(e) => setPilih((p) => ({ ...p, [k]: e.target.checked }))} />
      <span>{l}{disabled && <em className="ml-1 text-xs">(berlaku setelah minggu ke-24)</em>}</span>
    </label>
  );
  const Tombol = (darurat) => (
    <div className="mt-4 flex flex-wrap gap-3">
      {darurat && <a href="tel:112" className="rounded-lg bg-white px-5 py-3 text-lg font-bold text-[#b3141a]">Hubungi 112 (darurat)</a>}
      {nakesUtama?.no_wa && (
        <a href={`https://wa.me/${waNomor(nakesUtama.no_wa)}?text=${encodeURIComponent(teks)}`} target="_blank" rel="noopener"
          className="rounded-lg border-2 border-current px-5 py-3 font-bold">WhatsApp {nakesUtama.nama}</a>
      )}
      {nakesUtama && <button type="button" onClick={kirimPesan} disabled={busy} className="rounded-lg border-2 border-current px-5 py-3 font-bold disabled:opacity-60">Kirim kabar lewat aplikasi</button>}
    </div>
  );

  return (
    <div className="space-y-5">
      {merah ? (
        <div role="alert" aria-live="assertive" className="rounded-2xl bg-[#b3141a] p-5 text-white">
          <p className="text-2xl font-extrabold">TANDA BAHAYA!</p>
          <p className="mt-1 text-lg">Segera ke IGD, rumah sakit, atau puskesmas terdekat sekarang. Jangan menunggu jadwal ANC dan jangan menunggu balasan aplikasi.</p>
          {Tombol(true)}
          {!nakesUtama && <p className="mt-3 text-sm">Belum ada tenaga kesehatan yang terhubung dengan faskes Anda. Datanglah langsung ke puskesmas atau IGD.</p>}
        </div>
      ) : periksa && (
        <div role="alert" className="rounded-2xl bg-[#fff1d6] p-5 text-[#7a5200]">
          <p className="text-xl font-bold">Segera periksa ke Puskesmas/Rumah Sakit</p>
          <p className="mt-1">Sesuai Buku KIA, bila Ibu mengalami kondisi yang tercentang, segera periksakan diri ke Puskesmas atau Rumah Sakit.</p>
          {Tombol(false)}
        </div>
      )}

      <section className="rounded-xl border border-[#e4dfe8] bg-[#faf6f8] p-4">
        <label className="text-sm text-[#6c5d69]">Minggu kehamilan
          <input type="number" min="4" max="42" value={minggu} onChange={(e) => gantiMinggu(e.target.value)} className="mt-1 w-32 rounded-lg border border-[#d9c9d3] bg-white px-3 py-2" />
        </label>
        {minggu >= 4 && minggu <= 42 && <span className="ml-3 text-sm font-semibold">{trimester(+minggu)}</span>}

        <h2 className="mb-2 mt-5 text-sm font-semibold">Pelayanan kesehatan (beri ✓ bila sudah)</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex items-center gap-3 rounded-lg border border-[#e4dfe8] bg-white p-3"><input type="checkbox" className="size-5" checked={pk} onChange={(e) => setPk(e.target.checked)} />Pemeriksaan kehamilan (oleh dokter/bidan)</label>
          <label className="flex items-center gap-3 rounded-lg border border-[#e4dfe8] bg-white p-3"><input type="checkbox" className="size-5" checked={kelas} onChange={(e) => setKelas(e.target.checked)} />Kelas ibu hamil</label>
        </div>

        <h2 className="mb-2 mt-5 text-sm font-semibold">Pemantauan mingguan (Buku KIA 2024)</h2>
        <div className="space-y-2">{KIA.map((it) => Cek(it, it[0] === "gerakan_janin_berkurang" && !gerakOK))}</div>

        <h2 className="mb-2 mt-5 text-sm font-semibold text-[#a4161a]">Tambahan untuk deteksi preeklampsia (PNPK)</h2>
        <div className="space-y-2">{PNPK.map((it) => Cek(it))}</div>

        <h2 className="mb-2 mt-5 text-sm font-semibold text-[#a4161a]">Gejala gawat lainnya</h2>
        <div className="space-y-2">{GAWAT.map((it) => Cek(it))}</div>

        <button type="button" onClick={simpan} disabled={busy} className="mt-5 rounded-lg bg-[#241b22] px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Menyimpan..." : "Simpan pantauan minggu ini"}</button>
        {err && <p role="alert" className="mt-3 text-sm text-[#a4161a]">{err}</p>}
        {info && <p className="mt-3 text-sm text-[#1f7a4d]">{info}</p>}
      </section>

      <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
        <h2 className="font-semibold">Riwayat pantauan</h2>
        {riwayat.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {riwayat.map((r) => (
              <li key={r.minggu_ke}>
                Minggu {r.minggu_ke} ({trimester(r.minggu_ke)}):{" "}
                {r.is_red_flag ? <b className="text-[#a4161a]">Red flag ({r.gejala_tercentang.map((k) => LABEL[k] || k).join(", ")})</b>
                  : r.perlu_periksa ? <b className="text-[#7a5200]">Perlu diperiksa ({r.gejala_tercentang.map((k) => LABEL[k] || k).join(", ")})</b>
                  : <span className="text-[#1f7a4d]">Tidak ada kondisi</span>}
                {r.pemeriksaan_kehamilan && <span className="ml-2 text-xs text-[#6c5d69]">✓ periksa</span>}
                {r.kelas_ibu_hamil && <span className="ml-2 text-xs text-[#6c5d69]">✓ kelas ibu hamil</span>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-[#6c5d69]">Belum ada pantauan tersimpan.</p>}
      </section>
      <p className="text-xs text-[#6c5d69]">Alat bantu pemantauan, bukan diagnosis. Bila Ibu merasa ada yang tidak beres meski tidak tercentang di sini, tetap segera periksa ke fasilitas kesehatan.</p>
    </div>
  );
}
