// Animasi loading khas SiagaPE: logo berdenyut + garis detak jantung, lalu kerangka kartu.
// Dipakai oleh loading.js sehingga perpindahan menu langsung menampilkan respons.
export default function Memuat({ baris = 3 }) {
  return (
    <div role="status" aria-live="polite" className="mx-auto w-full max-w-md px-4 py-6">
      <div className="flex flex-col items-center gap-2 py-6 text-[#c2185b]">
        <svg viewBox="0 0 48 48" className="sp-denyut size-14" aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="#c2185b" />
          <path d="M24 37s-12-7.2-12-15.6C12 17 15 14 18.6 14c2.4 0 4.3 1.3 5.4 3.2C25.1 15.3 27 14 29.4 14 33 14 36 17 36 21.4 36 29.8 24 37 24 37z" fill="#fff" />
        </svg>
        <svg viewBox="0 0 120 24" className="h-6 w-32" aria-hidden="true">
          <path className="sp-detak" d="M2 12h34l6-9 8 18 6-12 4 3h58" fill="none" stroke="#c2185b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="text-sm font-bold">Memuat...</p>
      </div>
      <div className="animate-pulse space-y-3">
        {Array.from({ length: baris }, (_, i) => <div key={i} className="h-20 rounded-3xl bg-white/80" />)}
      </div>
    </div>
  );
}
