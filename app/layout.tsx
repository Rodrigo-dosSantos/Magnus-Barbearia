import type { Metadata } from "next";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  weight: ["400", "600", "700"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      "https://magnus-barbearia-rs.vercel.app",
  ),
  title: {
    default: "Magnus Barbearia",
    template: "%s | Magnus Barbearia",
  },
  description:
    "Agende seu horário na Magnus Barbearia, em Caxias do Sul. Corte, barba e planos mensais.",
  icons: {
    icon: [
      { url: "/brand/monogram.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "Magnus",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: "#ae7c3b",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${cinzel.variable} ${inter.variable}`}>
      <body className="bg-ink-950 font-sans text-parchment-100 antialiased">
        {children}
      </body>
    </html>
  );
}
