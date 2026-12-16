"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge, RISIKO, hariIni, usiaMinggu, fmtTgl, selisihHari, labelRS, kelasRS } from "@/lib/ui";
import { templatePengingat, waLink } from "@/lib/pesan";
import { BADGE } from "@/lib/triase";
import { AvatarIbu } from "@/components/ilustrasi";
import Memuat from "@/components/Memuat";
import { NavLink, Spinner, Tombol } from "@/components/tombol";

const btn = "inline-flex items-center gap-1.5 rounded-full border-2 border-[#f3c6d8] bg-white px-3 py-1.5 text-xs font-bold text-[#c2185b] transition active:scale-[.97] hover:bg-[#fce4ec] disabled:opacity-60";

export default function NakesDashboard() {
  const sb = useMemo(() => createClient(), []);
  const [d, setD] = useState(null);
  const [filter, setFilter] = useState("semua");
  const [msg, setMsg] = useState("");
  const [rujukFor, setRujukFor] = useState(null);
  const [form, setForm] = useState({ rs: "", jenis: "terencana", alasan: "" });
  const [sibuk, setSibuk] = useState(""); // aksi yang sedang berjalan, mis. "ingat:<id>"
  const jalan = (kunci, fn) => async (...a) => { setSibuk(kunci); try { await fn(...a); } finally { setSibuk(""); } };

  const rsList = useRef(null); // daftar RS jarang berubah: ambil sekali saja
  const load = useCallback(async () => {
    const dua = new Date(Date.now() - 14 * 864e5).toISOString();
    // Semua query tunduk pada RLS: hanya ibu hamil di faskes nakes ini.
    // v_* (migrasi 007) mengembalikan SATU baris terbaru per pasien, bukan seluruh riwayat skrining/rujukan/jadwal.
    const [pasien, skr, jad, ruj, rs, flag] = await Promise.all([
      sb.from("profiles").select("id,nama,no_wa,hpht").eq("role", "ibu_hamil").order("nama"),
      sb.from("v_skrining_terakhir").select("pasien_id,td_sistolik,td_diastolik,map_score,status_risiko,status_emergensi,kategori_triase,alasan_triase,usia_kehamilan_minggu,created_at"),
      sb.from("v_jadwal_berikut").select("id,pasien_id,tanggal_rencana,minggu_kehamilan"),
      sb.from("v_rujukan_terakhir").select("id,pasien_id,jenis,status_rs,catatan_rs"),
      rsList.current ? Promise.resolve({ data: rsList.current }) : sb.from("faskes").select("id,nama").eq("tipe", "rumah_sakit").order("nama"),
      sb.from("ceklist_tanda_bahaya").select("pasien_id,minggu_ke").eq("is_red_flag", true).gte("created_at", dua),
    ]);
    const err = [pasien, skr, jad, ruj].find((r) => r.error)?.error;
    if (err) return setMsg("Gagal memuat data: " + err.message);
    rsList.current = rs.data || null;
    const first = (rows) => { const m = {}; (rows || []).forEach((x) => { if (!m[x.pasien_id]) m[x.pasien_id] = x; }); return m; };
    setD({ pasien: pasien.data, skr: first(skr.data), jad: first(jad.data), ruj: first(ruj.data), rs: rs.data || [], flag: new Set((flag.data || []).map((x) => x.pasien_id)) });
  }, [sb]);

  useEffect(() => {
    load();
    // Banyak event realtime beruntun dikumpulkan jadi satu kali muat ulang
    let t;
    const nanti = () => { clearTimeout(t); t = setTimeout(load, 500); };
    const ch = sb.channel("nakes-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rujukan" }, nanti)          // status rujukan dari RS
      .on("postgres_changes", { event: "*", schema: "public", table: "ceklist_tanda_bahaya" }, nanti) // red flag dari ibu
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [sb, load]);

  const today = hariIni();
  const rows = useMemo(() => {
    if (!d) return [];
    return d.pasien.map((p) => {
      const s = d.skr[p.id], next = d.jad[p.id];
      const late = next && next.tanggal_rencana < today ? selisihHari(next.tanggal_rencana, today) : 0;
      const r = { p, s, next, late, flag: d.flag.has(p.id), rj: d.ruj[p.id], risk: s?.status_risiko, emer: !!s?.status_emergensi };
      r.skor = (r.emer ? 100 : 0) + (r.flag ? 50 : 0) + (late ? 30 : 0) + (r.risk === "tinggi" ? 20 : r.risk === "sedang" ? 10 : 0);
      return r;
    }).sort((a, b) => b.skor - a.skor);
  }, [d, today]);

  const shown = rows.filter((r) => filter === "semua" || (filter === "tinggi" && r.risk === "tinggi") || (filter === "terlambat" && r.late) || (filter === "flag" && r.flag) || (filter === "belum" && !r.s));
  const hitung = { tinggi: rows.filter((r) => r.risk === "tinggi").length, terlambat: rows.filter((r) => r.late).length, flag: rows.filter((r) => r.flag).length, belum: rows.filter((r) => !r.s).length };

  async function ingatkan(r) {
    const teks = templatePengingat({ nama: r.p.nama, jadwal: r.next, late: r.late > 0 });
    const w = r.p.no_wa ? window.open(waLink(r.p.no_wa, teks), "_blank", "noopener") : null; // dibuka sinkron agar tidak diblokir browser
    const { error } = await sb.from("pesan_konsultasi").insert({ penerima_id: r.p.id, isi_pesan: teks });
    setMsg(error ? "Pesan dalam aplikasi gagal: " + error.message : `Pengingat dikirim ke ${r.p.nama} (notifikasi dalam aplikasi${w ? " + WhatsApp" : "; tidak ada no. WhatsApp"}).`);
  }

  async function hadir(r) {
    const { error } = await sb.from("jadwal_anc").update({ status_kunjungan: "selesai" }).eq("id", r.next.id);
    setMsg(error ? error.message : `Kunjungan ${r.p.nama} ditandai selesai.`);
    if (!error) await load(); // jadwal berikutnya pasien ini perlu diambil ulang
  }

  function bukaRujuk(r) {
    const s = r.s;
    setRujukFor(r.p.id);
    setForm({ rs: d.rs[0]?.id || "", jenis: r.emer ? "emergensi" : "terencana",
      alasan: s ? (s.kategori_triase ? `Triase ${s.kategori_triase.toUpperCase()}: ${(s.alasan_triase || []).join("; ") || "-"}. ` : "") + `TD ${s.td_sistolik ?? "-"}/${s.td_diastolik ?? "-"} mmHg; MAP ${s.map_score ?? "-"}.` : "" });
  }

  async function kirimRujukan(r) {
    const { error } = await sb.from("rujukan").insert({ pasien_id: r.p.id, tujuan_rs_id: form.rs, jenis: form.jenis, alasan_rujukan: form.alasan });
    if (error) return setMsg("Rujukan gagal: " + error.message);
    setRujukFor(null); setMsg(`Rujukan ${r.p.nama} terkirim ke rumah sakit.`); load();
  }

  if (!d) return msg ? <p className="rounded-2xl bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{msg}</p> : <Memuat />;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
          <div className="flex justify-end">
        <NavLink href="/nakes/profil" className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#c2185b] shadow-sm border border-[#f3d3e0]">
          Edit Profil Nakes ✎
        </NavLink>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {[["Pasien", rows.length, "bg-white text-[#2d1b26]"], ["Risiko tinggi", hitung.tinggi, "bg-[#fce4ec] text-[#a4161a]"], ["ANC terlambat", hitung.terlambat, "bg-[#fff1d6] text-[#7a5200]"], ["Red flag 14 hari", hitung.flag, "bg-[#ffe3e3] text-[#b3141a]"], ["Belum diskrining", hitung.belum, "bg-[#f4f2f5] text-[#4d4552]"]].map(([l, n, k]) => (
          <div key={l} className={`rounded-3xl p-3 shadow-sm ${k}`}><b className="block text-2xl font-black">{n}</b><span className="text-xs font-bold opacity-80">{l}</span></div>
        ))}
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 text-xs font-bold [scrollbar-width:none]">
        {[["semua", "Semua"], ["tinggi", "Risiko tinggi"], ["terlambat", "Terlambat"], ["flag", "Red flag"], ["belum", "Belum diskrining"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 transition ${filter === k ? "bg-[#c2185b] text-white" : "bg-white text-[#7a6573] shadow-sm"}`}>{l}</button>
        ))}
      </div>
      <p className="text-[11px] text-[#9a8794]">Diperbarui otomatis (realtime)</p>
      {msg && <p role="status" className="rounded-2xl bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">{msg}</p>}

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {shown.map((r) => (
          <li key={r.p.id} className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <AvatarIbu className="size-11 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{r.p.nama}</p>
                <p className="text-xs text-[#7a6573]">{usiaMinggu(r.p.hpht) !== null ? `Minggu ke-${usiaMinggu(r.p.hpht)}` : "HPHT belum diisi"}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {r.s?.kategori_triase
                    ? <Badge k={BADGE[r.s.kategori_triase][1]} t={"Triase " + BADGE[r.s.kategori_triase][0]} />
                    : r.risk ? <Badge k={RISIKO[r.risk][1]} t={"Risiko " + RISIKO[r.risk][0]} />
                    : <Badge k="bg-[#8d8592] text-white" t="Belum Diskrining" />}
                  {r.flag && <Badge k="bg-[#b3141a] text-white" t="Red flag" />}
                  {r.late > 0 && <Badge k="bg-[#b3141a] text-white" t={`ANC terlambat ${r.late} hari`} />}
                  {r.rj && <Badge k={kelasRS(r.rj.status_rs)} t={"Rujukan: " + labelRS(r.rj.status_rs)} />}
                </div>
              </div>
            </div>
            {!r.s && <p className="mt-2 rounded-2xl bg-[#f4f2f5] p-2.5 text-xs text-[#4d4552]">Belum ada data skrining. Lakukan skrining awal (&lt; 20 minggu) sebelum menilai risiko.</p>}
            {r.s?.alasan_triase?.[0] && <p className="mt-2 text-xs text-[#7a6573]">{r.s.alasan_triase[0]}</p>}
            <p className="mt-2 text-xs text-[#4a2c3d]"><b>ANC berikutnya:</b> {r.next ? <>{fmtTgl(r.next.tanggal_rencana)} (mgg {r.next.minggu_kehamilan ?? "-"})</> : "belum ada jadwal"}</p>
            {r.rj?.catatan_rs && <p className="mt-1 text-xs text-[#7a6573]">Catatan RS: {r.rj.catatan_rs}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <NavLink className={btn + (r.s ? "" : " !border-[#c2185b] !bg-[#c2185b] !text-white")} href={`/nakes/skrining/${r.p.id}`} teksBusy="Memuat...">{r.s ? "Skrining" : "Skrining awal"}</NavLink>
              <button className={btn} disabled={!!sibuk} onClick={jalan("ingat:" + r.p.id, () => ingatkan(r))}>{sibuk === "ingat:" + r.p.id ? <><Spinner className="size-3.5" />Mengirim...</> : "Kirim pengingat"}</button>
              {r.next && <button className={btn} disabled={!!sibuk} onClick={jalan("hadir:" + r.p.id, () => hadir(r))}>{sibuk === "hadir:" + r.p.id ? <><Spinner className="size-3.5" />Menyimpan...</> : "Tandai hadir"}</button>}
              <button className={btn} onClick={() => (rujukFor === r.p.id ? setRujukFor(null) : bukaRujuk(r))}>Rujuk</button>
              <NavLink className={btn} href={`/konsultasi?dengan=${r.p.id}`} teksBusy="Memuat...">Chat</NavLink>
            </div>
            {rujukFor === r.p.id && (
              <div className="sp-masuk mt-3 space-y-2 rounded-2xl bg-[#fdf2f6] p-3">
                <select value={form.rs} onChange={(e) => setForm({ ...form, rs: e.target.value })} className="w-full rounded-xl border border-[#f3c6d8] bg-white px-3 py-2 text-sm">
                  {d.rs.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
                </select>
                <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })} className="w-full rounded-xl border border-[#f3c6d8] bg-white px-3 py-2 text-sm">
                  <option value="terencana">Rujuk terencana</option><option value="emergensi">Emergensi</option>
                </select>
                <textarea value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} rows={3} placeholder="Alasan rujukan" className="w-full rounded-xl border border-[#f3c6d8] bg-white p-2.5 text-sm" />
                <div className="flex gap-2">
                  <Tombol ukuran="kecil" busy={sibuk === "rujuk"} teksBusy="Mengirim..." onClick={jalan("rujuk", () => kirimRujukan(r))}>Kirim rujukan</Tombol>
                  <Tombol ukuran="kecil" gaya="garis" onClick={() => setRujukFor(null)}>Batal</Tombol>
                </div>
              </div>
            )}
          </li>
        ))}
        {!shown.length && <li className="rounded-3xl bg-white p-6 text-center text-sm text-[#7a6573]">Tidak ada pasien pada filter ini.</li>}
      </ul>
      <p className="text-xs text-[#7a6573]">Tampilan ini alat bantu pemantauan. Keputusan klinis tetap oleh tenaga medis sesuai PNPK.</p>
    </div>
  );
}
