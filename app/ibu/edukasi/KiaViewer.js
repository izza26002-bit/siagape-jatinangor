"use client";

export const KIA_URL = "https://kesprimkom.kemkes.go.id/assets/uploads/contents/others/Buku_KIA_2024.pdf";

const BAB_PENTING = [
  { judul: "Identitas & Riwayat Ibu", hal: "Hal. 2" },
  { judul: "Tanda Bahaya Kehamilan TM 1, 2 & 3", hal: "Hal. 8, 17, 20" },
  { judul: "Pemantauan Mingguan Ibu Hamil", hal: "Hal. 10–13" },
  { judul: "Persiapan Melahirkan (P4K)", hal: "Hal. 18" },
  { judul: "Pencatatan & Skrining oleh Nakes", hal: "Hal. 96–108" },
];

export default function KiaViewer() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <a
          href={KIA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#c2185b] px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
        >
          📖 Baca Lengkap Buku KIA 2024 (PDF Resmi) ↗
        </a>
      </div>

      <div className="rounded-2xl border border-[#f3d3e0] bg-[#fffafc] p-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#c2185b] mb-2">
          Panduan Halaman Penting di Buku KIA 2024
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {BAB_PENTING.map((b) => (
            <li key={b.judul} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-[#f6e3eb]">
              <span className="font-semibold text-slate-700">{b.judul}</span>
              <span className="rounded-full bg-[#fce4ec] px-2.5 py-0.5 font-bold text-[#c2185b] shrink-0 ml-2">
                {b.hal}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-[11px] text-[#7a6573]">
          Ketuk tombol merah di atas untuk membuka seluruh halaman Buku KIA di pembaca PDF penuh perangkat Anda (mendukung pencarian halaman dan simpan offline).
        </p>
      </div>
    </div>
  );
}
