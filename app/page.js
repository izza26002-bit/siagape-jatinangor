import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard"); // middleware: belum login -> /login, sudah login -> dasbor sesuai peran
}
