import { IlustrasiIbuKIA, Logo } from "@/components/ilustrasi";

// Bingkai halaman Masuk/Daftar: ilustrasi ibu memegang Buku KIA di atas kartu form.
export default function AuthBingkai({ judul, sub, children }) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl bg-gradient-to-b from-[#f8bbd0] via-[#fce4ec] to-[#fdf2f6] px-4 pb-10 pt-6 sm:my-6 sm:min-h-0 sm:rounded-[2rem] sm:shadow-xl sm:shadow-[#c2185b]/10">
      <div className="flex items-center gap-2">
        <Logo className="size-9" />
        <span className="text-lg font-extrabold text-[#c2185b]">SiagaPE</span>
      </div>
      <IlustrasiIbuKIA className="mx-auto -mb-6 mt-1 w-full max-w-[280px]" />
      <section className="sp-masuk relative rounded-[1.75rem] bg-white p-5 shadow-lg shadow-[#c2185b]/10">
        <h1 className="text-2xl font-extrabold">{judul}</h1>
        {sub && <p className="mt-1 text-sm text-[#7a6573]">{sub}</p>}
        {children}
      </section>
    </main>
  );
}

export const field = "w-full rounded-2xl border border-[#f3c6d8] bg-[#fffafc] px-4 py-3 text-base outline-none transition focus:border-[#c2185b] focus:ring-4 focus:ring-[#c2185b]/10";
