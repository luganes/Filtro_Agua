import type { Metadata, Viewport } from "next";
import { Caveat, Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Filtro de Emergencia · Grupo 4",
  description: "La casita con el filtro de agua de lluvia funcionando, en 3D.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${caveat.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
