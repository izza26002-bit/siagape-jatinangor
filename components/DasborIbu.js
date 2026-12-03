import { AvatarPeran, IkonEdukasi, IkonJadwal, IkonKonsultasi, IkonScanKIA, IkonSkrining, IkonTandaBahaya, IlustrasiBelumSkrining } from "@/components/ilustrasi";
import { KartuLink, NavLink } from "@/components/tombol";
import { WARNA } from "@/lib/triase";
import { RISIKO, hariIni, selisihHari } from "@/lib/ui";

// Komponen presentasi dasbor ibu (tanpa query): data diterima lewat props dari halaman.

/* ---------- Status skrining ---------- */
export function BelumDiskrining({ href = "/ibu/skrining", tombol = true }) {
  return (
    <section className="sp-masuk flex items-center gap-3 rounded-3xl border border-[#e2dde5] bg-[#f4f2f5] p-4 text-[#4d4552]">
      <IlustrasiBelumSkrining className="size-14 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="inline-block rounded-full bg-[#8d8592] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">Belum Diskrining</span>
        <p className="mt-1 text-sm font-bold">Lakukan skrining awal (&lt; 20 minggu)</p>
        <p className="text-xs text-[#6f6774]">Status risiko belum dapat ditentukan sebelum skrining pertama.</p>
        {tombol && <NavLink href={href} teksBusy="Memuat..." className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#c2185b] px-3.5 py-1.5 text-xs font-bold text-white">Mulai skrining →</NavLink>}
      </div>
    </section>
  );
}

export function KartuStatus({ skrining: s }) {
  if (!s) return <BelumDiskrining />;
  const w = s.kategori_triase ? WARNA[s.kategori_triase] : null;
  if (!w) {
    // data format lama (sebelum triase 3 warna): tampilkan status risiko apa adanya, tanpa label warna
    const r = RISIKO[s.status_risiko];
    return (
      <section className="rounded-3xl border border-[#f3d3e0] bg-white p-4">
        <p className="text-xs font-bold text-[#7a6573]">Hasil skrining terakhir · {s.tanggal_pemeriksaan || "-"}</p>
        <p className="mt-1 text-sm">Risiko: {r ? <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r[1]}`}>{r[0]}</span> : <b>{s.status_risiko || "-"}</b>}
          {s.status_emergensi && <b className="text-[#a4161a]"> · EMERGENSI, segera ke fasilitas kesehatan</b>}</p>
        <NavLink href="/ibu/skrining" className="mt-2 inline-block text-xs font-bold text-[#c2185b] underline">Perbarui skrining</NavLink>
      </section>
    );
  }
  return (
    <section className={`sp-masuk rounded-3xl p-4 ${w.kelas}`}>
      <p className="text-xs font-bold opacity-80">Hasil skrining terakhir · {s.tanggal_pemeriksaan}</p>
      <p className="mt-1 font-extrabold">{w.judul}</p>
      <p className="mt-1 text-sm">{w.ibu}</p>
      {s.kategori_triase === "merah" && <a href="tel:112" className="mt-2 inline-block rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#b3141a]">Hubungi 112 (darurat)</a>}
    </section>
  );
}

/* ---------- Kartu pengingat jadwal ---------- */
export function KartuPengingat({ jadwal }) {
  const j = jadwal?.[0];
  if (!j) {
    return (
      <section className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-[#eef3ff] to-[#f1ecff] p-4 text-[#3554b8]">
        <IkonJadwal className="size-12 shrink-0" />
        <div>
          <p className="text-sm font-extrabold">Belum ada jadwal kontrol</p>
          <p className="text-xs text-[#5b6a99]">Jadwal ANC dibuat oleh bidan/dokter atau otomatis setelah skrining.</p>
        </div>
      </section>
    );
  }
  const t = new Date(j.tanggal_rencana + "T00:00:00");
  const sisa = selisihHari(hariIni(), j.tanggal_rencana);
  const label = sisa === 0 ? "Hari ini" : sisa === 1 ? "Besok" : `${sisa} hari lagi`;
  return (
    <section aria-label="Pengingat jadwal kontrol" className="sp-masuk flex items-stretch gap-3 rounded-3xl bg-gradient-to-br from-[#4f7df3] to-[#7b61e8] p-3 text-white shadow-lg shadow-[#4f7df3]/25">
      <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-white py-2 text-[#3554b8]">
        <span className="text-[11px] font-extrabold uppercase">{t.toLocaleDateString("id-ID", { weekday: "short" })}</span>
        <span className="text-4xl font-black leading-none">{t.getDate()}</span>
        <span className="text-[11px] font-bold uppercase">{t.toLocaleDateString("id-ID", { month: "short", year: "2-digit" })}</span>
      </div>
      <div className="min-w-0 flex-1 py-1">
        <span className="inline-block rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-extrabold">{label}</span>
        <p className="mt-1 font-extrabold leading-tight">Kontrol kehamilan (ANC)</p>
        <p className="text-xs opacity-90">{t.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {j.minggu_kehamilan ? ` · minggu ke-${j.minggu_kehamilan}` : ""}</p>
        <p className="mt-1 text-[11px] opacity-90">Bawa Buku KIA Anda.</p>
      </div>
    </section>
  );
}

/* ---------- Grid menu bergambar ---------- */
const MENU = [
  ["/ibu/skrining", "Skrining Preeklampsia", IkonSkrining, "bg-[#fce4ec]"],
  ["/ibu/skrining#scan-kia", "Scan Buku KIA", IkonScanKIA, "bg-[#eef3ff]"],
  ["/ibu/tanda-bahaya", "Tanda Bahaya", IkonTandaBahaya, "bg-[#fff0f0]"],
  ["#jadwal", "Jadwal ANC", IkonJadwal, "bg-[#f1ecff]"],
  ["/konsultasi", "Konsultasi", IkonKonsultasi, "bg-[#e9f4ff]"],
  ["/ibu/edukasi", "Edukasi", IkonEdukasi, "bg-[#fff6e0]"],
];

export function MenuGrid() {
  const isi = (Ikon, label) => <><Ikon className="size-11" /><span className="text-center text-[11.5px] font-extrabold leading-tight text-[#4a2c3d]">{label}</span></>;
  const kelas = "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-3xl p-2 shadow-sm ring-1 ring-black/[.03]";
  return (
    <nav aria-label="Menu utama" className="grid grid-cols-3 gap-2.5">
      {MENU.map(([href, label, Ikon, bg]) => href.startsWith("#")
        ? <a key={href} href={href} className={`${kelas} ${bg} transition active:scale-[.97]`}>{isi(Ikon, label)}</a>
        : <KartuLink key={href} href={href} className={`${kelas} ${bg}`}>{isi(Ikon, label)}</KartuLink>)}
    </nav>
  );
}

/* ---------- Daftar tenaga kesehatan ---------- */
export function DaftarNakes({ nakes }) {
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm">
      <h2 className="font-extrabold">Bidan &amp; dokter Anda</h2>
      {nakes?.length ? (
        <ul className="mt-2 divide-y divide-[#f6e3eb]">
          {nakes.map((n) => (
            <li key={n.id} className="flex items-center gap-3 py-2.5">
              <AvatarPeran role="nakes" id={n.id} className="size-11 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{n.nama}</p>
                <p className="text-xs text-[#7a6573]">Tenaga kesehatan · faskes Anda</p>
              </div>
              <NavLink href={`/konsultasi?dengan=${n.id}`} teksBusy="..." className="inline-flex items-center gap-1 rounded-full bg-[#4f7df3] px-3.5 py-2 text-xs font-bold text-white">Chat</NavLink>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-sm text-[#7a6573]">Belum ada tenaga kesehatan terhubung. Pastikan faskes terisi di <NavLink href="/ibu/profil" className="font-bold text-[#c2185b] underline">Profil</NavLink>.</p>}
    </section>
  );
}

/* ---------- Jadwal lengkap ---------- */
export function DaftarJadwal({ jadwal }) {
  return (
    <section id="jadwal" className="scroll-mt-4 rounded-3xl bg-white p-4 shadow-sm">
      <h2 className="font-extrabold">Jadwal ANC berikutnya</h2>
      {jadwal?.length ? (
        <ul className="mt-2 space-y-2">
          {jadwal.map((j) => {
            const t = new Date(j.tanggal_rencana + "T00:00:00");
            return (
              <li key={j.id} className="flex items-center gap-3 rounded-2xl bg-[#f5f7ff] p-2.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-center leading-none text-[#3554b8] shadow-sm">
                  <span><b className="block text-base">{t.getDate()}</b><span className="text-[10px] font-bold uppercase">{t.toLocaleDateString("id-ID", { month: "short" })}</span></span>
                </span>
                <div className="text-sm"><p className="font-bold">{t.toLocaleDateString("id-ID", { weekday: "long" })}</p>
                  <p className="text-xs text-[#5b6a99]">Minggu ke-{j.minggu_kehamilan ?? "-"} · {j.status_kunjungan}</p></div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-1 text-sm text-[#7a6573]">Belum ada jadwal.</p>}
    </section>
  );
}
