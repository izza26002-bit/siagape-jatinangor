"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BADGE } from "@/lib/triase";
import { Badge, RISIKO, STATUS_RS, labelRS, kelasRS, usiaMinggu } from "@/lib/ui";
import { AvatarIbu } from "@/components/ilustrasi";
import Memuat from "@/components/Memuat";
import { NavLink, Tombol } from "@/components/tombol";

export default function RSDashboard() {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState(null);
  const [skr, setSkr] = useState({});
  const [edit, setEdit] = useState({});   // perubahan yang belum disimpan, per id rujukan
  const [tab, setTab] = useState("semua");
  const [msg, setMsg] = useState("");
  const [baru, setBaru] = useState(false);
  const [sibuk, setSibuk] = useState(null); // id rujukan yang sedang disimpan

  const load = useCallback(async () => {
    // RLS: hanya rujukan yang ditujukan ke rumah sakit ini
    const { data, error } = await sb.from("rujukan")
      .select("id,jenis,alasan_rujukan,status_rs,catatan_rs,created_at,kategori_triase,ringkasan_klinis,pasien:profiles!pasien_id(id,nama,hpht,no_wa)")
      .order("created_at", { ascending: false });
    if (error) return setMsg("Gagal memuat: " + error.message);
    setRows(data);
    const ids = [...new Set(data.map((r) => r.pasien?.id).filter(Boolean))];
    if (!ids.length) return;
    // v_skrining_terakhir (migrasi 007): satu baris terbaru per pasien, bukan seluruh riwayat
    const { data: s } = await sb.from("v_skrining_terakhir")
      .select("pasien_id,td_sistolik,td_diastolik,map_score,status_risiko,status_emergensi,faktor_risiko_sedang,faktor_risiko_tinggi")
      .in("pasien_id", ids);
    const m = {}; (s || []).forEach((x) => { m[x.pasien_id] = x; });
    setSkr(m);
  }, [sb]);

  useEffect(() => {
    load();
    let t;
    const ch = sb.channel("rs-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rujukan" }, (p) => {
        if (p.eventType === "INSERT") setBaru(true);
        clearTimeout(t); t = setTimeout(load, 500); // event beruntun = satu kali muat ulang
      })
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [sb, load]);

  async function simpan(r) {
    const e = edit[r.id] || {};
    setSibuk(r.id);
    const { error } = await sb.from("rujukan").update({ status_rs: e.status ?? r.status_rs, catatan_rs: e.catatan ?? r.catatan_rs ?? null }).eq("id", r.id);
    setSibuk(null);
    if (error) return setMsg("Gagal menyimpan: " + error.message);
    setEdit(({ [r.id]: _, ...rest }) => rest);
    setMsg("Tersimpan. Nakes dan ibu hamil melihat perubahan ini langsung.");
    // update lokal; tidak perlu memuat ulang semua rujukan (realtime juga akan menyinkronkan)
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, status_rs: e.status ?? x.status_rs, catatan_rs: e.catatan ?? x.catatan_rs } : x)));
  }

  if (!rows) return msg ? <p className="rounded-2xl bg-[#fde4e4] p-3 text-sm text-[#a4161a]">{msg}</p> : <Memuat />;
  const shown = rows.filter((r) => tab === "semua" || r.status_rs === tab);

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
          <div className="flex justify-end">
        <NavLink href="/rs/profil" className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#c2185b] shadow-sm border border-[#f3d3e0]">
          Edit Profil RS ✎
        </NavLink>
      </div>
      {baru && <p role="status" className="sp-masuk rounded-2xl bg-[#fff1d6] p-3 text-sm font-bold text-[#7a5200]">Rujukan baru masuk. <button className="underline" onClick={() => setBaru(false)}>Tutup</button></p>}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 text-xs font-bold [scrollbar-width:none]">
        {[["semua", "Semua"], ...Object.entries(STATUS_RS).map(([k, v]) => [k, v[0]])].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 transition ${tab === k ? "bg-[#c2185b] text-white" : "bg-white text-[#7a6573] shadow-sm"}`}>
            {l} ({k === "semua" ? rows.length : rows.filter((r) => r.status_rs === k).length})
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[#9a8794]">Diperbarui otomatis (realtime)</p>
      {msg && <p role="status" className="rounded-2xl bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">{msg}</p>}

       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {shown.map((r) => {
        const s = skr[r.pasien?.id], e = edit[r.id] || {};
        const status = e.status ?? r.status_rs;
        return (
          <article key={r.id} className={`rounded-3xl bg-white p-4 shadow-sm ${r.jenis === "emergensi" && r.status_rs === "baru" ? "ring-2 ring-[#b3141a]" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <AvatarIbu className="size-10 shrink-0" />
              <b className="text-base font-extrabold">{r.pasien?.nama}</b>
              {usiaMinggu(r.pasien?.hpht) !== null && <span className="text-xs text-[#6c5d69]">{usiaMinggu(r.pasien.hpht)} minggu</span>}
              {r.jenis === "emergensi" ? <Badge k="bg-[#b3141a] text-white" t="Emergensi" /> : <Badge k="bg-[#eee] text-[#444]" t="Terencana" />}
              <Badge k={kelasRS(r.status_rs)} t={labelRS(r.status_rs)} />
              <span className="w-full text-[11px] text-[#9a8794]">Masuk {new Date(r.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <p className="mt-2 text-sm"><b>Alasan rujukan:</b> {r.alasan_rujukan}</p>
            {r.ringkasan_klinis && <p className="mt-1 text-sm">{r.kategori_triase && <Badge k={BADGE[r.kategori_triase][1]} t={"Triase " + BADGE[r.kategori_triase][0]} />} <span className="text-[#6c5d69]">{r.ringkasan_klinis}</span></p>}
            {!s && <p className="mt-2"><Badge k="bg-[#8d8592] text-white" t="Belum Diskrining" /> <span className="text-xs text-[#6f6774]">Belum ada data skrining preeklampsia.</span></p>}
            {s && (
              <p className="mt-1 text-sm text-[#6c5d69]">
                Skrining terakhir: TD {s.td_sistolik ?? "-"}/{s.td_diastolik ?? "-"} mmHg, MAP {s.map_score ?? "-"},{" "}
                <Badge k={RISIKO[s.status_risiko]?.[1]} t={`risiko ${s.status_risiko}`} />, faktor tinggi {s.faktor_risiko_tinggi.length}, faktor sedang {s.faktor_risiko_sedang.length}
              </p>
            )}
            <div className="mt-3 grid gap-2">
              <select value={status} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, status: ev.target.value } })} className="rounded-xl border border-[#f3c6d8] bg-white px-3 py-2.5 text-sm">
                {Object.entries(STATUS_RS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}
              </select>
              <textarea rows={2} placeholder="Catatan medis rumah sakit" value={e.catatan ?? r.catatan_rs ?? ""}
                onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, catatan: ev.target.value } })} className="rounded-xl border border-[#f3c6d8] bg-white p-2.5 text-sm" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Tombol gaya="gelap" disabled={!edit[r.id]} busy={sibuk === r.id} teksBusy="Menyimpan..." onClick={() => simpan(r)}>Simpan perubahan</Tombol>
              {r.pasien?.id && <NavLink href={`/rs/skrining/${r.pasien.id}`} teksBusy="Memuat..." className="inline-flex items-center rounded-2xl border-2 border-[#c2185b] px-4 py-2 text-sm font-bold text-[#c2185b]">Skrining</NavLink>}
            </div>
          </article>
        );
      })}
</div>
      {!shown.length && <p className="rounded-3xl bg-white p-6 text-center text-[#6c5d69]">Tidak ada rujukan.</p>}
    </div>
  );
}
