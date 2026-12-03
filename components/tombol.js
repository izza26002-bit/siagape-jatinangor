"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";

// Komponen tombol dengan umpan balik instan: begitu diklik, teks berganti ("Memuat..." / "Menyimpan...")
// dan ikon berputar muncul, sehingga pengguna tahu aksinya sedang diproses.

export function Spinner({ className = "size-4" }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="3" opacity=".25" />
      <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export const GAYA = {
  utama: "bg-[#c2185b] text-white shadow-sm shadow-[#c2185b]/30 hover:bg-[#ad1457]",
  gelap: "bg-[#3b2433] text-white hover:bg-[#2a1824]",
  garis: "border-2 border-[#c2185b] bg-white text-[#c2185b] hover:bg-[#fce4ec]",
  lembut: "bg-[#fce4ec] text-[#c2185b] hover:bg-[#f8bbd0]",
  biru: "bg-[#4f7df3] text-white hover:bg-[#3d6be0]",
  bahaya: "bg-[#c62828] text-white hover:bg-[#b71c1c]",
};
export const UKURAN = { kecil: "rounded-full px-3 py-1.5 text-xs", sedang: "rounded-2xl px-4 py-2.5 text-sm", besar: "rounded-2xl px-5 py-3.5 text-base" };
const dasar = "inline-flex items-center justify-center gap-2 font-bold transition active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60";

export function Tombol({ busy = false, teksBusy = "Memuat...", gaya = "utama", ukuran = "sedang", className = "", children, disabled, ...p }) {
  return (
    <button {...p} disabled={busy || disabled} aria-busy={busy || undefined} className={`${dasar} ${GAYA[gaya]} ${UKURAN[ukuran]} ${className}`}>
      {busy ? <><Spinner />{teksBusy}</> : children}
    </button>
  );
}

// Untuk <form action={serverAction}>: status "pending" dibaca otomatis dari form induk
export function TombolSubmit({ teksBusy = "Memproses...", ...p }) {
  const { pending } = useFormStatus();
  return <Tombol type="submit" busy={pending} teksBusy={teksBusy} {...p} />;
}

// Link yang menampilkan spinner selama halaman tujuan dimuat
function IsiLink({ children, teksBusy }) {
  const { pending } = useLinkStatus();
  return pending ? <span className="inline-flex items-center gap-2"><Spinner />{teksBusy ?? children}</span> : children;
}

export function NavLink({ href, className = "", children, teksBusy, ...p }) {
  return (
    <Link href={href} prefetch className={`transition active:scale-[.97] ${className}`} {...p}>
      <IsiLink teksBusy={teksBusy}>{children}</IsiLink>
    </Link>
  );
}

// Varian untuk kartu bergambar: konten tetap terlihat, overlay spinner muncul di atasnya
function OverlayLink() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="absolute inset-0 grid place-items-center rounded-[inherit] bg-white/70 text-[#c2185b]"><Spinner className="size-6" /></span>
  ) : null;
}

export function KartuLink({ href, className = "", children, ...p }) {
  return (
    <Link href={href} prefetch className={`relative transition active:scale-[.97] ${className}`} {...p}>
      {children}
      <OverlayLink />
    </Link>
  );
}

// Pil navigasi di header: aktif sesuai halaman, spinner saat berpindah
export function NavPil({ href, children }) {
  const path = usePathname();
  const aktif = path === href || path.startsWith(href + "/");
  return (
    <NavLink href={href} aria-current={aktif ? "page" : undefined}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${aktif ? "bg-white text-[#c2185b] shadow" : "bg-white/15 text-white hover:bg-white/25"}`}>
      {children}
    </NavLink>
  );
}
