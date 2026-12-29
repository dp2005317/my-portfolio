import type { Metadata, Viewport } from "next";
import { Instrument_Serif, DM_Sans, Geist_Mono } from "next/font/google";
import { PROJECTS, SITE } from "@/data/portfolio";
import "./globals.css";

const SITE_URL = "https://www.digantapal.me";
const SITE_TITLE = "Diganta Pal — Creative Developer & Designer";
const SITE_DESCRIPTION =
  "Official portfolio of Diganta Pal — creative developer, UI/UX designer, B.E. Information Technology student at UIT Burdwan, and founder of HONEST. Building websites, brands, and AI products from West Bengal, India.";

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
    { media: "(prefers-color-scheme: dark)", color: "#0B0B0D" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | Diganta Pal",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Diganta Pal Portfolio",
  authors: [{ name: "Diganta Pal", url: SITE_URL }],
  creator: "Diganta Pal",
  publisher: "Diganta Pal",
  category: "portfolio",
  keywords: [
    "Diganta Pal",
    "Diganta Pal portfolio",
    "Diganta Pal developer",
    "Diganta Pal designer",
    "Diganta Pal UIT Burdwan",
    "Diganta Pal HONEST",
    "HONEST studio",
    "honestvisions",
    "creative developer India",
    "web developer West Bengal",
    "Next.js developer India",
    "UI/UX designer India",
    "AI products developer",
    "Frontend developer Burdwan",
  ],
  alternates: {
    canonical: `${SITE_URL}/`,
    types: {
      "text/markdown": `${SITE_URL}/llms.txt`,
      "text/plain": `${SITE_URL}/llms-full.txt`,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: "Diganta Pal",
    locale: "en_IN",
    type: "profile",
    firstName: "Diganta",
    lastName: "Pal",
    images: [
      {
        url: `${SITE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "Diganta Pal — Creative Developer & Designer, Founder of HONEST.",
        type: "image/jpeg",
      },
      {
        url: `${SITE_URL}/profile-share.jpg`,
        width: 1200,
        height: 1200,
        alt: "Portrait of Diganta Pal",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description:
      "Official portfolio of Diganta Pal — creative developer, designer, UIT Burdwan IT student, and founder of HONEST.",
    images: [
      {
        url: `${SITE_URL}/og-image.jpg`,
        alt: "Diganta Pal — Creative Developer & Designer, Founder of HONEST.",
      },
    ],
  },
  icons: {
    icon: [
      { url: "/icon.jpg", type: "image/jpeg", sizes: "512x512" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/icon.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE.name,
      alternateName: ["Diganta", "dp2005317"],
      url: `${SITE_URL}/`,
      image: {
        "@type": "ImageObject",
        url: `${SITE_URL}/profile-share.jpg`,
        width: 1200,
        height: 1200,
      },
      jobTitle: SITE.role,
      hasOccupation: {
        "@type": "Occupation",
        name: "Creative Developer & Designer",
        occupationLocation: {
          "@type": "Country",
          name: "India",
        },
        skills: "Next.js, React, TypeScript, Tailwind CSS, Three.js, GSAP, UI/UX Design, Generative AI, Brand Identity",
      },
      description: SITE_DESCRIPTION,
      email: `mailto:${SITE.email}`,
      contactPoint: {
        "@type": "ContactPoint",
        email: SITE.email,
        contactType: "project inquiries",
        areaServed: "Worldwide",
        availableLanguage: ["English", "Hindi", "Bengali", "Punjabi"],
      },
      address: {
        "@type": "PostalAddress",
        addressRegion: "West Bengal",
        addressCountry: "IN",
      },
      alumniOf: [
        {
          "@type": "CollegeOrUniversity",
          name: "University Institute of Technology (UIT), Burdwan University",
        },
        {
          "@type": "EducationalOrganization",
          name: "The Gurukul, Jalandhar",
        },
      ],
      worksFor: {
        "@type": "Organization",
        name: "HONEST.",
        url: "https://honestvisions.app/",
      },
      founder: {
        "@type": "Organization",
        name: "HONEST.",
        url: "https://honestvisions.app/",
      },
      sameAs: [
        ...SITE.socials.map((s) => s.href),
        "https://honestvisions.app/",
      ],
      knowsAbout: [
        "Web Development",
        "UI/UX Design",
        "Creative Development",
        "Next.js",
        "React",
        "TypeScript",
        "Three.js",
        "GSAP",
        "Tailwind CSS",
        "Generative AI",
        "LLM Integration",
        "Brand Identity",
      ],
      knowsLanguage: ["English", "Hindi", "Bengali", "Punjabi"],
      mainEntityOfPage: { "@id": `${SITE_URL}/#profilepage` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE.name,
      alternateName: "Diganta Pal Portfolio",
      description: SITE_DESCRIPTION,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profilepage`,
      url: `${SITE_URL}/`,
      name: SITE_TITLE,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#person` },
      mainEntity: { "@id": `${SITE_URL}/#person` },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
      },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/#projects`,
      name: "Featured Projects by Diganta Pal",
      numberOfItems: PROJECTS.length,
      itemListElement: PROJECTS.map((project, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "CreativeWork",
          name: project.name,
          description: project.summary,
          url: project.url,
          genre: project.primaryCategory,
          keywords: project.stack.join(", "),
          image: `${SITE_URL}${project.desktopImage}`,
          creator: { "@id": `${SITE_URL}/#person` },
        },
      })),
    },
  ],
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
