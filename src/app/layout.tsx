import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bucket Storage — Cloud Computing UAS",
  description:
    "Aplikasi simulasi Bucket Storage berbasis cloud untuk pengelolaan dokumen akademik (data mahasiswa, dosen, materi, administrasi, dan arsip).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
