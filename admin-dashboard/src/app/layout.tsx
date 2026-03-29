import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WC26 Admin Dashboard",
  description: "Panel de administración de datos del Mundial 2026",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
