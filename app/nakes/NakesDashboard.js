"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Badge, RISIKO, hariIni, usiaMinggu, fmtTgl, selisihHari, labelRS, kelasRS } from "@/lib/ui";
import { templatePengingat, waLink } from "@/lib/pesan";
import { BADGE } from "@/lib/triase";

const btn = "rounded-lg border border-[#c2185b] px-2.5 py-1 text-xs font-semibold text-[#c2185b] hover:bg-[#fdebf2]";

export default function NakesDashboard() {
  const sb = useMemo(() => createClient(), []);
  const [d, setD] = useState(null);
  const [filter, setFilter] = useState("semua");
  const [msg, setMsg] = useState("");
  const [rujukFor, setRujukFor] = useState(null);
  const [form, setForm] = useState({ rs: "", jenis: "terencana", alasan: "" });

  const load = useCallback(async () => {
    const dua = new Date(Date.now() - 14 * 864e5).toISOString();
    // Semua query tunduk pada RLS: hanya ibu hamil di faskes nakes ini.
    const [pasien, skr, jad, ruj, rs, flag] = await Promise.all([
      sb.from("profiles").select("id,nama,no_wa,hpht").eq("role", "ibu_hamil").order("nama"),
      sb.from("skrining_preeklampsia").select("pasien_id,td_sistolik,td_diastolik,map_score,status_risiko,status_emergensi,kategori_triase,alasan_triase,usia_kehamilan_minggu,created_at").order("created_at", { ascending: false }),
      sb.from("jadwal_anc").select("id,pasien_id,tanggal_rencana,minggu_kehamilan").eq("status_kunjungan", "terjadwal").order("tanggal_rencana"),
      sb.from("rujukan").select("id,pasien_id,jenis,status_rs,catatan_rs").order("created_at", { ascending: false }),
      sb.from("faskes").select("id,nama").eq("tipe", "rumah_sakit").order("nama"),
      sb.from("ceklist_tanda_bahaya").select("pasien_id,minggu_ke").eq("is_red_flag", true).gte("created_at", dua),
    ]);
    const err = [pasien, skr, jad, ruj].find((r) => r.error)?.error;
    if (err) return setMsg("Gagal memuat data: " + err.message);
    const first = (rows) => { const m = {}; (rows || []).forEach((x) => { if (!m[x.pasien_id]) m[x.pasien_id] = x; }); return m; };
    setD({ pasien: pasien.data, skr: first(skr.data), jad: first(jad.data), ruj: first(ruj.data), rs: rs.data || [], flag: new Set((flag.data || []).map((x) => x.pasien_id)) });
  }, [sb]);

  useEffect(() => {
    load();
    const ch = sb.channel("nakes-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rujukan" }, load)          // status rujukan dari RS
      .on("postgres_changes", { event: "*", schema: "public", table: "ceklist_tanda_bahaya" }, load) // red flag dari ibu
      .subscribe();
    return () => { sb.removeChannel(ch); };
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

  const shown = rows.filter((r) => filter === "semua" || (filter === "tinggi" && r.risk === "tinggi") || (filter === "terlambat" && r.late) || (filter === "flag" && r.flag));
  const hitung = { tinggi: rows.filter((r) => r.risk === "tinggi").length, terlambat: rows.filter((r) => r.late).length, flag: rows.filter((r) => r.flag).length };

  async function ingatkan(r) {
    const teks = templatePengingat({ nama: r.p.nama, jadwal: r.next, late: r.late > 0 });
    const w = r.p.no_wa ? window.open(waLink(r.p.no_wa, teks), "_blank", "noopener") : null; // dibuka sinkron agar tidak diblokir browser
    const { error } = await sb.from("pesan_konsultasi").insert({ penerima_id: r.p.id, isi_pesan: teks });
    setMsg(error ? "Pesan dalam aplikasi gagal: " + error.message : `Pengingat dikirim ke ${r.p.nama} (notifikasi dalam aplikasi${w ? " + WhatsApp" : "; tidak ada no. WhatsApp"}).`);
  }

  async function hadir(r) {
    const { error } = await sb.from("jadwal_anc").update({ status_kunjungan: "selesai" }).eq("id", r.next.id);
    setMsg(error ? error.message : `Kunjungan ${r.p.nama} ditandai selesai.`);
    load();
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

  if (!d) return <p className="text-sm text-[#6c5d69]">{msg || "Memuat..."}</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Pasien", rows.length], ["Risiko tinggi", hitung.tinggi], ["Kunjungan terlambat", hitung.terlambat], ["Red flag 14 hari", hitung.flag]].map(([l, n]) => (
          <div key={l} className="rounded-xl border border-[#e4dfe8] bg-white p-3"><b className="block text-2xl">{n}</b><span className="text-xs text-[#6c5d69]">{l}</span></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[["semua", "Semua"], ["tinggi", "Risiko tinggi"], ["terlambat", "Terlambat"], ["flag", "Red flag"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full border px-3 py-1 ${filter === k ? "border-[#c2185b] bg-[#c2185b] text-white" : "border-[#d9c9d3] bg-white"}`}>{l}</button>
        ))}
        <span className="ml-auto self-center text-xs text-[#6c5d69]">Diperbarui otomatis (realtime)</span>
      </div>
      {msg && <p role="status" className="rounded-lg bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">{msg}</p>}

      <div className="overflow-x-auto rounded-xl border border-[#e4dfe8] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-[#6c5d69]"><tr><th className="p-3">Ibu hamil</th><th className="p-3">Risiko</th><th className="p-3">Kunjungan ANC</th><th className="p-3">Rujukan</th><th className="p-3">Aksi</th></tr></thead>
          <tbody>
            {shown.map((r) => (<Fragment key={r.p.id}>
              <tr className="border-t border-[#e4dfe8] align-top">
                <td className="p-3"><b>{r.p.nama}</b><div className="text-xs text-[#6c5d69]">{usiaMinggu(r.p.hpht) !== null ? `${usiaMinggu(r.p.hpht)} minggu` : "HPHT belum diisi"}</div></td>
                <td className="p-3 space-y-1">
                  {r.s?.kategori_triase
                    ? <><Badge k={BADGE[r.s.kategori_triase][1]} t={"Triase " + BADGE[r.s.kategori_triase][0]} />
                        {r.s.alasan_triase?.[0] && <div className="max-w-52 text-xs text-[#6c5d69]">{r.s.alasan_triase[0]}</div>}</>
                    : r.risk ? <Badge k={RISIKO[r.risk][1]} t={RISIKO[r.risk][0]} /> : <span className="text-xs text-[#6c5d69]">Belum diskrining</span>}
                  {r.flag && <div><Badge k="bg-[#b3141a] text-white" t="Red flag" /></div>}
                </td>
                <td className="p-3">
                  {r.next ? <>{fmtTgl(r.next.tanggal_rencana)} <span className="text-xs text-[#6c5d69]">(mgg {r.next.minggu_kehamilan ?? "-"})</span></> : <span className="text-xs text-[#6c5d69]">Belum ada jadwal</span>}
                  {r.late > 0 && <div><Badge k="bg-[#b3141a] text-white" t={`Kunjungan ANC Terlambat ${r.late} hari`} /></div>}
                </td>
                <td className="p-3">{r.rj ? <><Badge k={kelasRS(r.rj.status_rs)} t={labelRS(r.rj.status_rs)} />{r.rj.catatan_rs && <div className="mt-1 max-w-48 text-xs text-[#6c5d69]">Catatan RS: {r.rj.catatan_rs}</div>}</> : <span className="text-xs text-[#6c5d69]">-</span>}</td>
                <td className="p-3"><div className="flex flex-wrap gap-1.5">
                  <button className={btn} onClick={() => ingatkan(r)}>Kirim Pengingat</button>
                  {r.next && <button className={btn} onClick={() => hadir(r)}>Tandai hadir</button>}
                  <button className={btn} onClick={() => bukaRujuk(r)}>Rujuk</button>
                  <Link className={btn} href={`/nakes/skrining/${r.p.id}`}>Skrining</Link>
                  <Link className={btn} href={`/konsultasi?dengan=${r.p.id}`}>Chat</Link>
                </div></td>
              </tr>
              {rujukFor === r.p.id && (
                <tr className="bg-[#faf6f8]"><td colSpan={5} className="p-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select value={form.rs} onChange={(e) => setForm({ ...form, rs: e.target.value })} className="rounded-lg border border-[#d9c9d3] bg-white px-2 py-1.5">
                      {d.rs.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
                    </select>
                    <select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })} className="rounded-lg border border-[#d9c9d3] bg-white px-2 py-1.5">
                      <option value="terencana">Rujuk terencana</option><option value="emergensi">Emergensi</option>
                    </select>
                    <div className="flex gap-2"><button className="rounded-lg bg-[#c2185b] px-3 py-1.5 text-sm font-semibold text-white" onClick={() => kirimRujukan(r)}>Kirim rujukan</button>
                      <button className={btn} onClick={() => setRujukFor(null)}>Batal</button></div>
                  </div>
                  <textarea value={form.alasan} onChange={(e) => setForm({ ...form, alasan: e.target.value })} rows={2} placeholder="Alasan rujukan" className="mt-2 w-full rounded-lg border border-[#d9c9d3] bg-white p-2 text-sm" />
                </td></tr>
              )}
            </Fragment>))}
            {!shown.length && <tr><td colSpan={5} className="p-4 text-center text-[#6c5d69]">Tidak ada pasien pada filter ini.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-[#6c5d69]">Tampilan ini alat bantu pemantauan. Keputusan klinis tetap oleh tenaga medis sesuai PNPK.</p>
    </div>
  );
}
