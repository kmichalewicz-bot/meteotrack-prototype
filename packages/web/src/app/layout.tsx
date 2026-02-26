import type { Metadata } from "next";
import { DM_Serif_Display, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const dmSerif = DM_Serif_Display({ weight: "400", subsets: ["latin-ext"], variable: "--font-display" });
const sourceSans = Source_Sans_3({ subsets: ["latin-ext"], variable: "--font-body" });
const jetbrains = JetBrains_Mono({ subsets: ["latin-ext"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Meteotrack - Inteligentne rolnictwo",
  description: "Platforma do inteligentnego zarzadzania gospodarstwem rolnym",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body className={`${dmSerif.variable} ${sourceSans.variable} ${jetbrains.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
