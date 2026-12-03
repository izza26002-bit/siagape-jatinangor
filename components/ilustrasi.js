// Ilustrasi vektor SiagaPE (inline SVG, tanpa file gambar: tajam di semua layar dan tidak menambah request).
// Palet: pink Buku KIA #fce4ec / #f8bbd0, aksen #c2185b, biru pengingat #4f7df3.

const KULIT = "#f6cfb3";
const KULIT_GELAP = "#e9b393";
const RAMBUT = "#4a2c2a";

const svg = (label, viewBox, className, children) => (
  <svg viewBox={viewBox} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} xmlns="http://www.w3.org/2000/svg">
    {children}
  </svg>
);

/* ---------------- Logo ---------------- */
export function Logo({ className = "size-9" }) {
  return svg("SiagaPE", "0 0 48 48", className, <>
    <rect width="48" height="48" rx="14" fill="#c2185b" />
    <path d="M24 37s-12-7.2-12-15.6C12 17 15 14 18.6 14c2.4 0 4.3 1.3 5.4 3.2C25.1 15.3 27 14 29.4 14 33 14 36 17 36 21.4 36 29.8 24 37 24 37z" fill="#fff" />
    <path d="M14 25h6l2-4 3 8 2-4h7" fill="none" stroke="#c2185b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>);
}

/* ---------------- Hero: ibu hamil memegang Buku KIA ---------------- */
export function IlustrasiIbuKIA({ className = "w-full" }) {
  return svg("Ilustrasi ibu hamil memegang Buku KIA", "0 0 260 210", className, <>
    <circle cx="130" cy="112" r="92" fill="#f8bbd0" opacity=".6" />
    <circle cx="130" cy="112" r="70" fill="#fce4ec" opacity=".9" />
    {/* hiasan */}
    <path d="M38 70c0-6 7-8.5 10-3 3-5.5 10-3 10 3 0 7-10 12-10 12s-10-5-10-12z" fill="#ec407a" opacity=".55" />
    <path d="M206 52c0-4.5 5.4-6.4 7.6-2.3 2.2-4.1 7.6-2.2 7.6 2.3 0 5.3-7.6 9.1-7.6 9.1s-7.6-3.8-7.6-9.1z" fill="#4f7df3" opacity=".5" />
    <path d="M214 150l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#f48fb1" />
    <path d="M44 140l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#4f7df3" opacity=".6" />
    {/* bayangan */}
    <ellipse cx="128" cy="198" rx="54" ry="7" fill="#c2185b" opacity=".12" />
    {/* rambut belakang + sanggul */}
    <circle cx="106" cy="44" r="13" fill={RAMBUT} />
    <path d="M100 66c-6-30 40-38 46-10 2 10-1 22-6 28-2-14-16-26-40-18z" fill={RAMBUT} />
    {/* leher */}
    <rect x="119" y="74" width="14" height="14" rx="5" fill={KULIT_GELAP} />
    {/* gaun dengan perut hamil */}
    <path d="M104 88c14-8 34-8 46 0l4 24c34 10 38 60 10 86H92c2-36 2-74 12-110z" fill="#c2185b" />
    <path d="M150 112c30 10 34 56 12 84" fill="none" stroke="#ad1457" strokeWidth="3" strokeLinecap="round" opacity=".5" />
    <path d="M112 88c4 8 22 8 28 0" fill="none" stroke="#f8bbd0" strokeWidth="3" strokeLinecap="round" />
    {/* kepala */}
    <circle cx="126" cy="60" r="20" fill={KULIT} />
    <path d="M106 58c2-16 18-22 30-16 6 3 10 9 10 15-10-1-20-6-26-13-3 7-8 12-14 14z" fill={RAMBUT} />
    <path d="M118 63q2.5 2.5 5 0M131 63q2.5 2.5 5 0" fill="none" stroke={RAMBUT} strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="116" cy="69" r="3.2" fill="#f48fb1" opacity=".7" />
    <circle cx="139" cy="69" r="3.2" fill="#f48fb1" opacity=".7" />
    <path d="M123 71q4 3.5 8 0" fill="none" stroke="#b5544a" strokeWidth="1.8" strokeLinecap="round" />
    {/* lengan memegang buku */}
    <path d="M106 96c-10 16-10 36-2 46" fill="none" stroke="#ad1457" strokeWidth="11" strokeLinecap="round" />
    <path d="M148 96c6 10 4 26-4 38" fill="none" stroke="#ad1457" strokeWidth="11" strokeLinecap="round" />
    {/* Buku KIA */}
    <g transform="rotate(-8 128 132)">
      <rect x="100" y="112" width="52" height="40" rx="5" fill="#fff" />
      <rect x="102" y="110" width="50" height="40" rx="5" fill="#f48fb1" />
      <rect x="102" y="110" width="8" height="40" rx="3" fill="#ec407a" />
      <circle cx="132" cy="124" r="7" fill="#fff" opacity=".9" />
      <path d="M132 128.5s-4.5-2.7-4.5-5.7c0-1.6 1.1-2.8 2.4-2.8.9 0 1.6.5 2.1 1.2.5-.7 1.2-1.2 2.1-1.2 1.3 0 2.4 1.2 2.4 2.8 0 3-4.5 5.7-4.5 5.7z" fill="#c2185b" />
      <text x="131" y="144" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="inherit">KIA</text>
    </g>
    <circle cx="104" cy="142" r="6" fill={KULIT} />
    <circle cx="146" cy="134" r="6" fill={KULIT} />
  </>);
}

/* ---------------- Avatar ---------------- */
export function AvatarIbu({ className = "size-14" }) {
  return svg("Avatar ibu hamil", "0 0 64 64", className, <>
    <circle cx="32" cy="32" r="32" fill="#f8bbd0" />
    <circle cx="22" cy="17" r="7" fill={RAMBUT} />
    <path d="M12 64c0-14 9-22 20-22s20 8 20 22z" fill="#c2185b" />
    <path d="M26 42c2 4 10 4 12 0" fill="none" stroke="#fce4ec" strokeWidth="2" strokeLinecap="round" />
    <circle cx="32" cy="28" r="12" fill={KULIT} />
    <path d="M20 27c1-11 12-15 20-10 4 2 6 6 6 10-7 0-13-4-17-8-2 5-5 7-9 8z" fill={RAMBUT} />
    <circle cx="26" cy="33" r="2" fill="#f48fb1" opacity=".8" />
    <circle cx="38" cy="33" r="2" fill="#f48fb1" opacity=".8" />
    <path d="M29 34q3 2.6 6 0" fill="none" stroke="#b5544a" strokeWidth="1.5" strokeLinecap="round" />
  </>);
}

export function AvatarBidan({ className = "size-12" }) {
  return svg("Avatar bidan", "0 0 64 64", className, <>
    <circle cx="32" cy="32" r="32" fill="#e3ecff" />
    <clipPath id="clipAvatarBidan"><circle cx="32" cy="32" r="32" /></clipPath>
    <g clipPath="url(#clipAvatarBidan)"><g transform="translate(32 34) scale(1.3) translate(-32 -34)">
    <path d="M12 64c0-14 9-21 20-21s20 7 20 21z" fill="#fff" />
    <path d="M24 44l8 9 8-9" fill="none" stroke="#4f7df3" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M22 46c-2 8 2 12 6 12" fill="none" stroke="#5c6b8a" strokeWidth="2" strokeLinecap="round" />
    <circle cx="28" cy="58" r="2.4" fill="#5c6b8a" />
    {/* hijab */}
    <path d="M17 32c0-10 7-17 15-17s15 7 15 17c0 7-4 12-8 14H25c-4-2-8-7-8-14z" fill="#4f7df3" />
    <ellipse cx="32" cy="31" rx="9.5" ry="10.5" fill={KULIT} />
    <path d="M28 31q1.6 1.6 3.2 0M33 31q1.6 1.6 3.2 0" fill="none" stroke={RAMBUT} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M29.6 35.5q2.4 2 4.8 0" fill="none" stroke="#b5544a" strokeWidth="1.4" strokeLinecap="round" />
    </g></g>
  </>);
}

export function AvatarDokter({ className = "size-12" }) {
  return svg("Avatar dokter", "0 0 64 64", className, <>
    <circle cx="32" cy="32" r="32" fill="#dff3ea" />
    <clipPath id="clipAvatarDokter"><circle cx="32" cy="32" r="32" /></clipPath>
    <g clipPath="url(#clipAvatarDokter)"><g transform="translate(32 34) scale(1.3) translate(-32 -34)">
    <path d="M12 64c0-14 9-21 20-21s20 7 20 21z" fill="#fff" />
    <path d="M27 43l5 8 5-8z" fill="#4f7df3" />
    <path d="M23 45c-3 6-1 12 4 13M41 45c3 6 1 12-4 13" fill="none" stroke="#5c6b8a" strokeWidth="2" strokeLinecap="round" />
    <circle cx="32" cy="58" r="2.6" fill="#5c6b8a" />
    <circle cx="32" cy="29" r="11" fill={KULIT} />
    <path d="M21 27c0-9 6-13 12-13 7 0 11 5 11 12-5-1-10-4-12-8-3 5-7 8-11 9z" fill="#2f2a33" />
    <path d="M27.5 30q1.6 1.6 3.2 0M33.5 30q1.6 1.6 3.2 0" fill="none" stroke="#2f2a33" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M29.5 34.5q2.5 2 5 0" fill="none" stroke="#b5544a" strokeWidth="1.4" strokeLinecap="round" />
    </g></g>
  </>);
}

export function AvatarRS({ className = "size-12" }) {
  return svg("Ikon rumah sakit", "0 0 64 64", className, <>
    <circle cx="32" cy="32" r="32" fill="#fce4ec" />
    <rect x="16" y="22" width="32" height="28" rx="3" fill="#fff" />
    <rect x="24" y="14" width="16" height="12" rx="2" fill="#fff" />
    <path d="M32 16.5v7M28.5 20h7" stroke="#c2185b" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M21 30h5M21 37h5M38 30h5M38 37h5" stroke="#f48fb1" strokeWidth="3" strokeLinecap="round" />
    <rect x="28" y="38" width="8" height="12" rx="1.5" fill="#c2185b" />
  </>);
}

// Avatar sesuai peran; nakes bergantian bidan/dokter (stabil per id) agar daftar tidak seragam
export function AvatarPeran({ role, id = "", className }) {
  if (role === "ibu_hamil") return <AvatarIbu className={className} />;
  if (role === "rumah_sakit") return <AvatarRS className={className} />;
  const genap = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3 !== 0;
  return genap ? <AvatarBidan className={className} /> : <AvatarDokter className={className} />;
}

/* ---------------- Ikon kartu menu ---------------- */
export function IkonSkrining({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <rect x="13" y="10" width="38" height="46" rx="7" fill="#f48fb1" />
    <rect x="17" y="15" width="30" height="37" rx="4" fill="#fff" />
    <rect x="24" y="7" width="16" height="9" rx="3" fill="#c2185b" />
    <path d="M32 33s-7-4.2-7-9c0-2.6 1.8-4.4 4-4.4 1.4 0 2.4.7 3 1.8.6-1.1 1.6-1.8 3-1.8 2.2 0 4 1.8 4 4.4 0 4.8-7 9-7 9z" fill="#ec407a" />
    <path d="M21 42h7l2-3 3 6 2-3h8" fill="none" stroke="#c2185b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>);
}

export function IkonScanKIA({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <rect x="18" y="14" width="28" height="36" rx="4" fill="#f48fb1" />
    <rect x="18" y="14" width="6" height="36" rx="2" fill="#ec407a" />
    <text x="35" y="37" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="inherit">KIA</text>
    <path d="M8 18v-6a4 4 0 0 1 4-4h6M46 8h6a4 4 0 0 1 4 4v6M56 46v6a4 4 0 0 1-4 4h-6M18 56h-6a4 4 0 0 1-4-4v-6" fill="none" stroke="#4f7df3" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M12 32h40" stroke="#4f7df3" strokeWidth="2.6" strokeLinecap="round" opacity=".8" />
  </>);
}

export function IkonTandaBahaya({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <path d="M28.5 10.5a4 4 0 0 1 7 0l22 39a4 4 0 0 1-3.5 6H10a4 4 0 0 1-3.5-6z" fill="#ef5350" />
    <path d="M29.5 16a3 3 0 0 1 5 0l17 31a2.5 2.5 0 0 1-2.2 3.7H14.7a2.5 2.5 0 0 1-2.2-3.7z" fill="#ffcdd2" opacity=".35" />
    <rect x="29" y="23" width="6" height="16" rx="3" fill="#fff" />
    <circle cx="32" cy="45.5" r="3.4" fill="#fff" />
  </>);
}

export function IkonJadwal({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <rect x="9" y="13" width="46" height="42" rx="8" fill="#fff" stroke="#c9d6fb" strokeWidth="2" />
    <path d="M9 21a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v4H9z" fill="#4f7df3" />
    <rect x="19" y="8" width="5" height="11" rx="2.5" fill="#3554b8" />
    <rect x="40" y="8" width="5" height="11" rx="2.5" fill="#3554b8" />
    <circle cx="20" cy="34" r="3" fill="#c9d6fb" /><circle cx="32" cy="34" r="3" fill="#c9d6fb" /><circle cx="44" cy="34" r="3" fill="#c9d6fb" />
    <circle cx="20" cy="45" r="3" fill="#c9d6fb" />
    <path d="M38 50s-6.5-3.8-6.5-8.3c0-2.3 1.6-4 3.6-4 1.3 0 2.3.7 2.9 1.7.6-1 1.6-1.7 2.9-1.7 2 0 3.6 1.7 3.6 4 0 4.5-6.5 8.3-6.5 8.3z" fill="#ec407a" />
  </>);
}

export function IkonKonsultasi({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <path d="M8 16a8 8 0 0 1 8-8h22a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H22l-9 7v-7.4A8 8 0 0 1 8 28z" fill="#4f7df3" />
    <circle cx="19" cy="22" r="2.4" fill="#fff" /><circle cx="27" cy="22" r="2.4" fill="#fff" /><circle cx="35" cy="22" r="2.4" fill="#fff" />
    <path d="M56 32a8 8 0 0 0-8-8h-2v4a10 10 0 0 1-10 10H24v2a8 8 0 0 0 8 8h12l9 7v-7.4a8 8 0 0 0 3-6.2z" fill="#f48fb1" />
    <path d="M40 46.5s-4.6-2.7-4.6-5.9c0-1.7 1.2-2.9 2.6-2.9.9 0 1.6.5 2 1.2.4-.7 1.1-1.2 2-1.2 1.4 0 2.6 1.2 2.6 2.9 0 3.2-4.6 5.9-4.6 5.9z" fill="#fff" />
  </>);
}

export function IkonEdukasi({ className = "size-12" }) {
  return svg(null, "0 0 64 64", className, <>
    <path d="M32 20c-6-5-15-6-24-4v34c9-2 18-1 24 4z" fill="#f48fb1" />
    <path d="M32 20c6-5 15-6 24-4v34c-9-2-18-1-24 4z" fill="#f8bbd0" />
    <path d="M32 20v34" stroke="#c2185b" strokeWidth="2" />
    <path d="M14 26c4-.6 8-.2 12 1.2M14 33c4-.6 8-.2 12 1.2M38 27.2c4-1.4 8-1.8 12-1.2M38 34.2c4-1.4 8-1.8 12-1.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="47" cy="12" r="7" fill="#ffd54f" />
    <path d="M45 19.5h4M47 4V2M55 12h2M37 12h2M52.6 6.4l1.4-1.4M40 5l1.4 1.4" stroke="#f9a825" strokeWidth="2" strokeLinecap="round" />
  </>);
}

/* ---------------- Status kosong ---------------- */
export function IlustrasiBelumSkrining({ className = "size-14" }) {
  return svg(null, "0 0 64 64", className, <>
    <circle cx="32" cy="32" r="30" fill="#eceaee" />
    <rect x="19" y="14" width="26" height="34" rx="5" fill="#fff" stroke="#b9b2bd" strokeWidth="2" />
    <path d="M25 24h14M25 30h14M25 36h8" stroke="#cfc8d3" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="44" cy="44" r="9" fill="#8d8592" />
    <path d="M41.5 41.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.6M44 48.6v.2" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </>);
}
