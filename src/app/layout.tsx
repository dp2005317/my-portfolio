import type { Metadata, Viewport } from "next";
import { Instrument_Serif, DM_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2EFEA" },
    { media: "(prefers-color-scheme: dark)", color: "#080A10" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.digantapal.me"),
  title: "Diganta Pal — Creative Developer & Designer",
  description:
    "Personal portfolio of Diganta Pal, B.E. Information Technology student at UIT Burdwan and founder of HONEST., building web experiences, brands, and AI products.",
  alternates: {
    canonical: "https://www.digantapal.me/",
  },
  openGraph: {
    title: "Diganta Pal — Creative Developer & Designer",
    description:
      "B.E. Information Technology student at UIT Burdwan and founder of HONEST., building websites, brands, and AI products.",
    url: "https://www.digantapal.me/",
    siteName: "Diganta Pal",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Diganta Pal — Creative Developer & Designer",
    description:
      "Web development, UI/UX, branding, and AI products by Diganta Pal.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${dmSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink)] font-sans antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
