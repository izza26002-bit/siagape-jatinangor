"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hitungProgresKehamilan } from "@/lib/kehamilan";

export default function WidgetIbu({ profil }) {
  const supabase = createClient();
  const [streak, setStreak] = useState({
    current: profil?.current_streak || 0,
    longest: profil?.longest_streak || 0,
  });

  const progres = hitungProgresKehamilan(profil?.hpht);

  // Jalankan pengecekan Login Streak otomatis saat komponen dibuka
  useEffect(() => {
    if (!profil?.id) return;

    const cekDanUpdateStreak = async () => {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];

      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];

      const lastActive = profil.last_active_date;

      // Jika hari ini sudah tercatat, lewati update
      if (lastActive === todayStr) return;

      let newCurrent = 1;
      if (lastActive === yesterdayStr) {
        newCurrent = (profil.current_streak || 0) + 1;
      }

      const newLongest = Math.max(newCurrent, profil.longest_streak || 0);

      const { error } = await supabase
        .from("profiles")
        .update({
          current_streak: newCurrent,
          longest_streak: newLongest,
          last_active_date: todayStr,
        })
        .eq("id", profil.id);

      if (!error) {
        setStreak({ current: newCurrent, longest: newLongest });
      }
    };

    cekDanUpdateStreak();
  }, [profil, supabase]);

  // Menentukan badge milestone
  const getMilestoneBadge = (hari) => {
    if (hari >= 30) return { label: "Juara Pemantauan 30 Hari", warna: "bg-amber-100 text-amber-800 border-amber-300" };
    if (hari >= 14) return { label: "Ibu Disiplin 14 Hari", warna: "bg-purple-100 text-purple-800 border-purple-300" };
    if (hari >= 7) return { label: "Konsisten 7 Hari", warna: "bg-emerald-100 text-emerald-800 border-emerald-300" };
    return { label: "Mulai Kebiasaan Sehat", warna: "bg-sky-100 text-sky-800 border-sky-300" };
  };

  const badge = getMilestoneBadge(streak.current);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      {/* KARTU 1: LOGIN STREAK */}
      <div className="bg-white rounded-2xl p-5 border border-rose-100 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.warna}`}>
              {badge.label}
            </span>
            <h3 className="text-lg font-bold text-slate-800 mt-2">
              Streak Pemantauan Harian
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Buka aplikasi setiap hari untuk menjaga rekor pemantauan kesehatan Ibu & Janin.
            </p>
          </div>
          <div className="flex flex-col items-center bg-orange-50 border border-orange-200 rounded-2xl px-4 py-2.5 text-center shrink-0">
            <span className="text-2xl">🔥</span>
            <span className="text-xl font-extrabold text-orange-600 leading-tight">
              {streak.current}
            </span>
            <span className="text-[11px] font-medium text-orange-700">Hari</span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span>Rekor Terpanjang: <strong>{streak.longest} Hari</strong></span>
          <div className="flex gap-1.5">
            {[7, 14, 30].map((target) => (
              <span
                key={target}
                className={`px-2 py-0.5 rounded-md font-medium ${
                  streak.current >= target
                    ? "bg-orange-500 text-white"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                {target}h
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* KARTU 2: PROGRES VISUAL KEHAMILAN */}
      <div className="bg-gradient-to-br from-rose-50 via-white to-pink-50 rounded-2xl p-5 border border-rose-200 shadow-sm">
        {progres ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-100 px-2.5 py-0.5 rounded-full">
                  Trimester {progres.trimester}
                </span>
                <h3 className="text-xl font-extrabold text-slate-800 mt-1.5">
                  {progres.minggu} Minggu {progres.hari} Hari
                </h3>
                <p className="text-xs text-slate-500">
                  Perkiraan Lahir (HPL): <strong className="text-slate-700">{progres.hplFormatted}</strong>
                </p>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-white border border-rose-200 shadow-xs flex flex-col items-center justify-center shrink-0">
                <span className="text-3xl">{progres.ikon}</span>
              </div>
            </div>

            {/* Progress Bar 0 - 40 Minggu */}
            <div className="mt-4">
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <span>Progres Kehamilan</span>
                <span>{progres.persen}% ({progres.minggu}/40 mgg)</span>
              </div>
              <div className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full transition-all duration-500"
                  style={{ width: `${progres.persen}%` }}
                />
              </div>
            </div>

            {/* Info Ukuran & Perkembangan Janin */}
            <div className="mt-3.5 bg-white/80 rounded-xl p-3 border border-rose-100">
              <div className="flex items-center justify-between text-xs font-semibold text-rose-700 mb-1">
                <span>Ukuran Janin: Sebesar {progres.ukuran}</span>
                <span>{progres.panjang} • {progres.berat}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {progres.deskripsi}
              </p>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center py-4">
            <span className="text-3xl mb-2">🤰</span>
            <h3 className="text-sm font-bold text-slate-800">Data HPHT Belum Diisi</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Lengkapi tanggal Hari Pertama Haid Terakhir (HPHT) di menu Profil untuk melihat ilustrasi perkembangan janin dan HPL.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
