import type { Metadata, Viewport } from "next";
import { Poppins, Inter, Cormorant_Garamond, Raleway } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import PWAPrompt from "@/components/PWAPrompt";

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  variable: "--font-raleway",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});


export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "Bintarti - Jasa Undangan Digital Pernikahan, Khitan, Ulang Tahun & Aqiqah",
  description: "Buat undangan digital premium dengan desain elegan dan modern. Cocok untuk pernikahan, khitan, ulang tahun, aqiqah, dan acara custom.",
  metadataBase: new URL("https://bintarti.store"),
  manifest: "/manifest.json",
  verification: {
    google: "i4FngW2CjJpS1EWxXRR5gxlQetD3uSJDFnBgIENp5Z0",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  authors: [{ name: "Bintarti Undangan Digital", url: "https://bintarti.store" }],
  creator: "Bintarti Undangan Digital",
  publisher: "Bintarti Undangan Digital",
  category: "Event & Digital Invitation Services",
  openGraph: {
    title: "Bintarti - Jasa Undangan Digital Pernikahan, Khitan, Ulang Tahun & Aqiqah",
    description: "Buat undangan digital premium dengan desain elegan dan modern. Cocok untuk pernikahan, khitan, ulang tahun, aqiqah, dan acara custom.",
    type: "website",
    locale: "id_ID",
    url: "https://bintarti.store",
    siteName: "Bintarti",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "Bintarti Undangan Digital Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bintarti - Jasa Undangan Digital Pernikahan, Khitan, Ulang Tahun & Aqiqah",
    description: "Buat undangan digital premium dengan desain elegan dan modern. Cocok untuk pernikahan, khitan, ulang tahun, aqiqah, dan acara custom.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${poppins.variable} ${inter.variable} ${cormorantGaramond.variable} ${raleway.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-white text-slate-900 overflow-x-clip">
        {children}
        <PWAPrompt />
        {process.env.VERCEL ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}


