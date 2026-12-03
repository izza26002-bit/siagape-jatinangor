"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AvatarPeran, IkonKonsultasi } from "@/components/ilustrasi";
import { Spinner, Tombol } from "@/components/tombol";

export default function Chat({ me, peran, awal }) {
  const sb = useMemo(() => createClient(), []);
  const [kontak, setKontak] = useState(null);
  const [sel, setSel] = useState(awal);
  const [pesan, setPesan] = useState([]);
  const [teks, setTeks] = useState("");
  const [unread, setUnread] = useState({});
  const [err, setErr] = useState("");
  const [kirimBusy, setKirimBusy] = useState(false);
  const [muatPesan, setMuatPesan] = useState(false);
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
    setMuatPesan(true);
    sb.from("pesan_konsultasi").select("id,pengirim_id,penerima_id,isi_pesan,created_at")
      .or(`and(pengirim_id.eq.${me},penerima_id.eq.${sel}),and(pengirim_id.eq.${sel},penerima_id.eq.${me})`)
      .order("created_at", { ascending: false }).limit(200) // 200 pesan TERBARU (sebelumnya 300 pesan terlama)
      .then(({ data }) => { setPesan((data || []).reverse()); setMuatPesan(false); });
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

  useEffect(() => { bawah.current?.scrollIntoView({ block: "end" }); }, [pesan]);

  async function kirim(e) {
    e.preventDefault();
    const t = teks.trim();
    if (!t || !sel) return;
    setErr(""); setTeks(""); setKirimBusy(true);
    const { data, error } = await sb.from("pesan_konsultasi").insert({ penerima_id: sel, isi_pesan: t }).select().single();
    setKirimBusy(false);
    if (error) { setTeks(t); return setErr("Pesan gagal terkirim: " + error.message); }
    setPesan((p) => (p.some((x) => x.id === data.id) ? p : [...p, data]));
  }

  const lawan = kontak?.find((k) => k.id === sel);

  const judulDaftar = peran === "ibu_hamil" ? "Bidan & dokter Anda" : "Ibu hamil";

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-[#fde4e4] p-3 text-xs font-semibold text-[#a4161a]">
        Konsultasi ini bukan untuk kegawatan. Bila ada tanda bahaya (nyeri kepala hebat, pandangan kabur, nyeri ulu hati, kejang, perdarahan), segera ke IGD atau hubungi 112.
      </div>

      {!sel ? (
        <section className="sp-masuk rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <IkonKonsultasi className="size-11" />
            <div><h2 className="font-extrabold">{judulDaftar}</h2><p className="text-xs text-[#7a6573]">Pilih kontak untuk mulai konsultasi</p></div>
          </div>
          {kontak === null && <p className="mt-3 flex items-center gap-2 text-sm text-[#7a6573]"><Spinner />Memuat kontak...</p>}
          {kontak?.length === 0 && <p className="mt-3 text-sm text-[#7a6573]">{peran === "ibu_hamil" ? "Belum ada tenaga kesehatan yang terhubung. Pastikan faskes terisi pada profil Anda." : "Belum ada ibu hamil yang terhubung."}</p>}
          <ul className="mt-2 divide-y divide-[#f6e3eb]">
            {kontak?.map((k) => (
              <li key={k.id} className="flex items-center gap-3 py-2.5">
                <div className="relative shrink-0">
                  <AvatarPeran role={k.role} id={k.id} className="size-12" />
                  {unread[k.id] && <span className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-white bg-[#c2185b]" aria-label="pesan baru" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{k.nama}</p>
                  <p className="text-xs text-[#7a6573]">{k.role === "nakes" ? "Tenaga kesehatan" : k.role === "rumah_sakit" ? "Rumah sakit" : "Ibu hamil"}{unread[k.id] ? " · pesan baru" : ""}</p>
                </div>
                <button onClick={() => setSel(k.id)} className="rounded-full bg-[#4f7df3] px-4 py-2 text-xs font-bold text-white transition active:scale-[.97]">Chat</button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="sp-masuk flex h-[68dvh] flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="flex items-center gap-3 bg-[#fce4ec] px-3 py-2.5">
            <button onClick={() => setSel(null)} aria-label="Kembali ke daftar kontak" className="grid size-9 place-items-center rounded-full bg-white text-lg font-bold text-[#c2185b] transition active:scale-95">←</button>
            {lawan && <AvatarPeran role={lawan.role} id={lawan.id} className="size-10" />}
            <div className="min-w-0"><p className="truncate font-extrabold">{lawan?.nama || "Memuat..."}</p>
              <p className="text-[11px] text-[#7a6573]">{lawan?.role === "ibu_hamil" ? "Ibu hamil" : "Tenaga kesehatan"}</p></div>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto bg-[#fffafc] p-3">
            {muatPesan && <p className="flex items-center justify-center gap-2 py-6 text-sm text-[#7a6573]"><Spinner />Memuat pesan...</p>}
            {!muatPesan && !pesan.length && <p className="py-6 text-center text-sm text-[#7a6573]">Belum ada pesan. Sapa {lawan?.nama?.split(" ")[0] || "kontak"} lebih dulu.</p>}
            {pesan.map((m) => (
              <div key={m.id} className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-3.5 py-2 text-sm ${m.pengirim_id === me ? "ml-auto rounded-br-md bg-[#c2185b] text-white" : "rounded-bl-md bg-[#eef3ff] text-[#24305e]"}`}>
                {m.isi_pesan}
                <div className={`mt-1 text-[10px] ${m.pengirim_id === me ? "text-white/70" : "text-[#5b6a99]"}`}>{new Date(m.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</div>
              </div>
            ))}
            <div ref={bawah} />
          </div>
          {err && <p role="alert" className="px-3 pt-2 text-xs text-[#a4161a]">{err}</p>}
          <form onSubmit={kirim} className="flex gap-2 border-t border-[#f6e3eb] p-2.5">
            <input value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={2000} placeholder="Tulis pesan..." className="min-w-0 flex-1 rounded-full border border-[#f3c6d8] bg-[#fffafc] px-4 py-2.5 text-sm outline-none focus:border-[#c2185b]" />
            <Tombol type="submit" busy={kirimBusy} teksBusy="Mengirim" disabled={!teks.trim()} className="!rounded-full">Kirim</Tombol>
          </form>
        </section>
      )}
    </div>
  );
}
