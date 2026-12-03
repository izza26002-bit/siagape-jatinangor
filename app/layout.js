import "./globals.css";

export const metadata = { title: "SiagaPE", description: "Deteksi dini dan pemantauan preeklampsia" };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#faf6f8] text-[#241b22] antialiased">{children}</body>
    </html>
  );
}
