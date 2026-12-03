"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BADGE } from "@/lib/triase";
import { Badge, RISIKO, STATUS_RS, labelRS, kelasRS, usiaMinggu } from "@/lib/ui";

export default function RSDashboard() {
  const sb = useMemo(() => createClient(), []);
  const [rows, setRows] = useState(null);
  const [skr, setSkr] = useState({});
  const [edit, setEdit] = useState({});   // perubahan yang belum disimpan, per id rujukan
  const [tab, setTab] = useState("semua");
  const [msg, setMsg] = useState("");
  const [baru, setBaru] = useState(false);

  const load = useCallback(async () => {
    // RLS: hanya rujukan yang ditujukan ke rumah sakit ini
    const { data, error } = await sb.from("rujukan")
      .select("id,jenis,alasan_rujukan,status_rs,catatan_rs,created_at,kategori_triase,ringkasan_klinis,pasien:profiles!pasien_id(id,nama,hpht,no_wa)")
      .order("created_at", { ascending: false });
    if (error) return setMsg("Gagal memuat: " + error.message);
    setRows(data);
    const ids = [...new Set(data.map((r) => r.pasien?.id).filter(Boolean))];
    if (!ids.length) return;
    const { data: s } = await sb.from("skrining_preeklampsia")
      .select("pasien_id,td_sistolik,td_diastolik,map_score,status_risiko,status_emergensi,faktor_risiko_sedang,faktor_risiko_tinggi")
      .in("pasien_id", ids).order("created_at", { ascending: false });
    const m = {}; (s || []).forEach((x) => { if (!m[x.pasien_id]) m[x.pasien_id] = x; });
    setSkr(m);
  }, [sb]);

  useEffect(() => {
    load();
    const ch = sb.channel("rs-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "rujukan" }, (p) => { if (p.eventType === "INSERT") setBaru(true); load(); })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb, load]);

  async function simpan(r) {
    const e = edit[r.id] || {};
    const { error } = await sb.from("rujukan").update({ status_rs: e.status ?? r.status_rs, catatan_rs: e.catatan ?? r.catatan_rs ?? null }).eq("id", r.id);
    if (error) return setMsg("Gagal menyimpan: " + error.message);
    setEdit(({ [r.id]: _, ...rest }) => rest);
    setMsg("Tersimpan. Nakes dan ibu hamil melihat perubahan ini langsung.");
    load();
  }

  if (!rows) return <p className="text-sm text-[#6c5d69]">{msg || "Memuat..."}</p>;
  const shown = rows.filter((r) => tab === "semua" || r.status_rs === tab);

  return (
    <div className="space-y-4">
      {baru && <p role="status" className="rounded-lg bg-[#fff1d6] p-3 text-sm text-[#7a5200]">Rujukan baru masuk. <button className="underline" onClick={() => setBaru(false)}>Tutup</button></p>}
      <div className="flex flex-wrap gap-2 text-sm">
        {[["semua", "Semua"], ...Object.entries(STATUS_RS).map(([k, v]) => [k, v[0]])].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-3 py-1 ${tab === k ? "border-[#c2185b] bg-[#c2185b] text-white" : "border-[#d9c9d3] bg-white"}`}>
            {l} ({k === "semua" ? rows.length : rows.filter((r) => r.status_rs === k).length})
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-[#6c5d69]">Diperbarui otomatis (realtime)</span>
      </div>
      {msg && <p role="status" className="rounded-lg bg-[#e3f4ea] p-3 text-sm text-[#1f7a4d]">{msg}</p>}

      {shown.map((r) => {
        const s = skr[r.pasien?.id], e = edit[r.id] || {};
        const status = e.status ?? r.status_rs;
        return (
          <article key={r.id} className={`rounded-xl border bg-white p-4 ${r.jenis === "emergensi" && r.status_rs === "baru" ? "border-[#b3141a]" : "border-[#e4dfe8]"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-base">{r.pasien?.nama}</b>
              {usiaMinggu(r.pasien?.hpht) !== null && <span className="text-xs text-[#6c5d69]">{usiaMinggu(r.pasien.hpht)} minggu</span>}
              {r.jenis === "emergensi" ? <Badge k="bg-[#b3141a] text-white" t="Emergensi" /> : <Badge k="bg-[#eee] text-[#444]" t="Terencana" />}
              <Badge k={kelasRS(r.status_rs)} t={labelRS(r.status_rs)} />
              <span className="ml-auto text-xs text-[#6c5d69]">{new Date(r.created_at).toLocaleString("id-ID")}</span>
            </div>
            <p className="mt-2 text-sm"><b>Alasan rujukan:</b> {r.alasan_rujukan}</p>
            {r.ringkasan_klinis && <p className="mt-1 text-sm">{r.kategori_triase && <Badge k={BADGE[r.kategori_triase][1]} t={"Triase " + BADGE[r.kategori_triase][0]} />} <span className="text-[#6c5d69]">{r.ringkasan_klinis}</span></p>}
            {s && (
              <p className="mt-1 text-sm text-[#6c5d69]">
                Skrining terakhir: TD {s.td_sistolik ?? "-"}/{s.td_diastolik ?? "-"} mmHg, MAP {s.map_score ?? "-"},{" "}
                <Badge k={RISIKO[s.status_risiko]?.[1]} t={`risiko ${s.status_risiko}`} />, faktor tinggi {s.faktor_risiko_tinggi.length}, faktor sedang {s.faktor_risiko_sedang.length}
              </p>
            )}
            <div className="mt-3 grid gap-2 sm:grid-cols-[220px_1fr]">
              <select value={status} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, status: ev.target.value } })} className="rounded-lg border border-[#d9c9d3] bg-white px-2 py-2 text-sm">
                {Object.entries(STATUS_RS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}
              </select>
              <textarea rows={2} placeholder="Catatan medis rumah sakit" value={e.catatan ?? r.catatan_rs ?? ""}
                onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, catatan: ev.target.value } })} className="rounded-lg border border-[#d9c9d3] bg-white p-2 text-sm" />
            </div>
            <button disabled={!edit[r.id]} onClick={() => simpan(r)} className="mt-3 rounded-lg bg-[#241b22] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Simpan perubahan</button>
            {r.pasien?.id && <Link href={`/rs/skrining/${r.pasien.id}`} className="ml-2 inline-block rounded-lg border border-[#c2185b] px-4 py-2 text-sm font-semibold text-[#c2185b]">Skrining</Link>}
          </article>
        );
      })}
      {!shown.length && <p className="rounded-xl border border-[#e4dfe8] bg-white p-6 text-center text-[#6c5d69]">Tidak ada rujukan.</p>}
    </div>
  );
}
