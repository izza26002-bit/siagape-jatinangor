import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const metadata = { title: "SiagaPE", description: "Deteksi dini dan pemantauan preeklampsia" };
export const viewport = { themeColor: "#c2185b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={nunito.variable}>
      <body className="min-h-dvh bg-[#fdf2f6] font-sans text-[#2d1b26] antialiased">{children}</body>
    </html>
  );
}
