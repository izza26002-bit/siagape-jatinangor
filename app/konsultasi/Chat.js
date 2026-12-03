"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Chat({ me, peran, awal }) {
  const sb = useMemo(() => createClient(), []);
  const [kontak, setKontak] = useState(null);
  const [sel, setSel] = useState(awal);
  const [pesan, setPesan] = useState([]);
  const [teks, setTeks] = useState("");
  const [unread, setUnread] = useState({});
  const [err, setErr] = useState("");
  const selRef = useRef(sel);
  const bawah = useRef(null);
  selRef.current = sel;

  // Daftar kontak mengikuti RLS; ibu melihat nakes di faskesnya, staf melihat ibu yang terhubung.
  useEffect(() => {
    sb.from("profiles").select("id,nama,role").neq("id", me).order("nama").then(({ data }) =>
      setKontak((data || []).filter((k) => (peran === "ibu_hamil" ? k.role !== "ibu_hamil" : k.role === "ibu_hamil"))));
  }, [sb, me, peran]);

  useEffect(() => {
    if (!sel) return setPesan([]);
    setUnread((u) => ({ ...u, [sel]: false }));
    sb.from("pesan_konsultasi").select("*")
      .or(`and(pengirim_id.eq.${me},penerima_id.eq.${sel}),and(pengirim_id.eq.${sel},penerima_id.eq.${me})`)
      .order("created_at").limit(300).then(({ data }) => setPesan(data || []));
  }, [sb, me, sel]);

  // Realtime: pesan masuk untuk saya (RLS tetap berlaku)
  useEffect(() => {
    const ch = sb.channel("chat-" + me)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pesan_konsultasi", filter: `penerima_id=eq.${me}` }, ({ new: m }) => {
        if (m.pengirim_id === selRef.current) setPesan((p) => (p.some((x) => x.id === m.id) ? p : [...p, m]));
        else setUnread((u) => ({ ...u, [m.pengirim_id]: true }));
      }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb, me]);

  useEffect(() => { bawah.current?.scrollIntoView({ behavior: "smooth" }); }, [pesan]);

  async function kirim(e) {
    e.preventDefault();
    const t = teks.trim();
    if (!t || !sel) return;
    setErr(""); setTeks("");
    const { data, error } = await sb.from("pesan_konsultasi").insert({ penerima_id: sel, isi_pesan: t }).select().single();
    if (error) { setTeks(t); return setErr("Pesan gagal terkirim: " + error.message); }
    setPesan((p) => (p.some((x) => x.id === data.id) ? p : [...p, data]));
  }

  const lawan = kontak?.find((k) => k.id === sel);

  return (
    <div>
      <div className="mb-3 rounded-lg bg-[#fde4e4] p-3 text-sm text-[#a4161a]">
        Konsultasi ini bukan untuk kegawatan. Bila ada tanda bahaya (nyeri kepala hebat, pandangan kabur, nyeri ulu hati, kejang, perdarahan), segera ke IGD atau hubungi 112.
      </div>
      <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
        <aside className="rounded-xl border border-[#e4dfe8] bg-white p-2">
          <p className="px-2 py-1 text-xs font-semibold text-[#6c5d69]">{peran === "ibu_hamil" ? "Tenaga kesehatan" : "Ibu hamil"}</p>
          {kontak === null && <p className="p-2 text-sm text-[#6c5d69]">Memuat...</p>}
          {kontak?.length === 0 && <p className="p-2 text-sm text-[#6c5d69]">{peran === "ibu_hamil" ? "Belum ada tenaga kesehatan yang terhubung. Pastikan faskes terisi pada profil Anda." : "Belum ada ibu hamil yang terhubung."}</p>}
          {kontak?.map((k) => (
            <button key={k.id} onClick={() => setSel(k.id)} className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm ${sel === k.id ? "bg-[#fdebf2] font-semibold" : "hover:bg-[#faf6f8]"}`}>
              <span>{k.nama}</span>{unread[k.id] && <span className="size-2.5 rounded-full bg-[#c2185b]" aria-label="pesan baru" />}
            </button>
          ))}
        </aside>

        <section className="flex h-[60vh] flex-col rounded-xl border border-[#e4dfe8] bg-white">
          <div className="border-b border-[#e4dfe8] p-3 font-semibold">{lawan ? lawan.nama : "Pilih kontak untuk mulai"}</div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {pesan.map((m) => (
              <div key={m.id} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.pengirim_id === me ? "ml-auto bg-[#c2185b] text-white" : "bg-[#faf6f8]"}`}>
                {m.isi_pesan}
                <div className={`mt-1 text-[10px] ${m.pengirim_id === me ? "text-white/70" : "text-[#6c5d69]"}`}>{new Date(m.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</div>
              </div>
            ))}
            <div ref={bawah} />
          </div>
          {err && <p role="alert" className="px-3 text-xs text-[#a4161a]">{err}</p>}
          <form onSubmit={kirim} className="flex gap-2 border-t border-[#e4dfe8] p-3">
            <input value={teks} onChange={(e) => setTeks(e.target.value)} disabled={!sel} maxLength={2000} placeholder="Tulis pesan..." className="flex-1 rounded-lg border border-[#d9c9d3] px-3 py-2 disabled:bg-[#faf6f8]" />
            <button disabled={!sel || !teks.trim()} className="rounded-lg bg-[#c2185b] px-4 py-2 font-semibold text-white disabled:opacity-40">Kirim</button>
          </form>
        </section>
      </div>
    </div>
  );
}
