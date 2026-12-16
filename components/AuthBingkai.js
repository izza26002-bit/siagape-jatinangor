import { IlustrasiIbuKIA, Logo } from "@/components/ilustrasi";

// Bingkai halaman Masuk/Daftar: responsif 1 kolom di HP, 2 kolom penuh layar di Tablet & Laptop.
export default function AuthBingkai({ judul, sub, children }) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl bg-gradient-to-br from-[#f8bbd0] via-[#fce4ec] to-[#fdf2f6] px-4 py-6 sm:my-6 sm:min-h-[85dvh] sm:rounded-[2.25rem] sm:p-8 lg:p-12 sm:shadow-xl sm:shadow-[#c2185b]/10 flex flex-col justify-center">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center">
        {/* Kolom Kiri: Logo & Ilustrasi Ibu KIA */}
        <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <Logo className="size-10" />
            <span className="text-xl font-extrabold text-[#c2185b]">SiagaPE</span>
          </div>
          <p className="hidden md:block mt-3 text-sm text-[#6c5d69] leading-relaxed">
            Sistem pemantauan kehamilan terpadu dan deteksi dini risiko preeklampsia untuk Ibu Hamil, Bidan, dan Rumah Sakit.
          </p>
          <IlustrasiIbuKIA className="mx-auto md:mx-0 -mb-6 md:mb-0 mt-2 md:mt-6 w-full max-w-[260px] md:max-w-[340px]" />
        </div>

        {/* Kolom Kanan: Kartu Formulir */}
        <section className="md:col-span-7 sp-masuk relative rounded-[1.75rem] bg-white p-5 sm:p-7 lg:p-8 shadow-lg shadow-[#c2185b]/10 w-full overflow-hidden">
          <h1 className="text-2xl font-extrabold text-[#2d1b26]">{judul}</h1>
          {sub && <p className="mt-1 text-sm text-[#7a6573]">{sub}</p>}
          {children}
        </section>
      </div>
    </main>
  );
}

export const field = "block w-full min-w-0 max-w-full appearance-none rounded-2xl border border-[#f3c6d8] bg-[#fffafc] px-4 py-3 text-base outline-none transition focus:border-[#c2185b] focus:ring-4 focus:ring-[#c2185b]/10";
