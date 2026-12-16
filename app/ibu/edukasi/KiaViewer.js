"use client";

import { useState } from "react";

export const KIA_URL = "https://kesprimkom.kemkes.go.id/assets/uploads/contents/others/Buku_KIA_2024.pdf";
const VIEWER_URL = `https://google.com{encodeURIComponent(KIA_URL)}&embedded=true`;

export default function KiaViewer() {
  const [buka, setBuka] = useState(false);
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <a href={KIA_URL} target="_blank" rel="noopener" className="rounded-lg bg-[#c2185b] px-4 py-2 font-semibold text-white">
          Buka / unduh Buku KIA 2024 (PDF resmi)
        </a>
        <button type="button" onClick={() => setBuka((b) => !b)} className="rounded-lg border border-[#c2185b] px-4 py-2 font-semibold text-[#c2185b]">
          {buka ? "Sembunyikan pembaca" : "Baca di halaman ini"}
        </button>
      </div>
      {buka && (
        <>
          <iframe
            src={VIEWER_URL}
            title="Buku KIA 2024"
            loading="lazy"
            className="mt-3 h-[75vh] w-full rounded-lg border border-[#e4dfe8] bg-white"
          />
          <p className="mt-1 text-xs text-[#6c5d69]">
            Bila pembaca kosong atau lambat (file besar), gunakan tombol buka / unduh di atas.
          </p>
        </>
      )}
    </div>
  );
}
