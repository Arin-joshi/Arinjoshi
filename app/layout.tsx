import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anybody/standard.css";
import "@fontsource-variable/mona-sans/wght.css";
import "./globals.css";
import Loader from "@/components/site/Loader";
import { PageArrival } from "@/components/site/PageLink";

export const metadata: Metadata = {
  metadataBase: new URL("https://arinjoshi.vercel.app"),
  title: "Arin Joshi — Software Engineer",
  description:
    "Software engineer in Ahmedabad with 3+ years in React, TypeScript, Node.js and Laravel. Built Paassly, Laavo and Gyani Astro, and live multiplayer games with 1,000+ players in a room.",
  keywords: [
    "Arin Joshi",
    "Software Development Engineer",
    "Frontend Engineer",
    "Full-Stack Developer",
    "React.js",
    "Next.js",
    "TypeScript",
    "System Design",
    "WebSockets",
    "Ahmedabad",
    "Portfolio"
  ],
  authors: [{ name: "Arin Joshi", url: "https://github.com/Arin-joshi" }],
  creator: "Arin Joshi",
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.ico" }
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Arin Joshi — Software Engineer",
    description: "A portfolio told as one coin flip, slowed down to 100 milliseconds.",
    url: "https://arinjoshi.vercel.app",
    siteName: "Arin Joshi Portfolio",
    images: [
      {
        url: "/work/share.jpg",
        width: 1200,
        height: 630,
        alt: "Arin Joshi in wide lettering behind a gold and silver coin in mid-air",
      },
    ],
    locale: "en_US",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#23050a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  // The same id as on the About page, so search engines see one person and not two.
  "@id": "https://arinjoshi.vercel.app/#person",
  name: "Arin Joshi",
  jobTitle: "Software Development Engineer",
  url: "https://arinjoshi.vercel.app",
  sameAs: [
    "https://github.com/Arin-joshi",
    "https://www.linkedin.com/in/arin-joshi-7a1367200/"
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Ahmedabad",
    addressRegion: "Gujarat",
    addressCountry: "India"
  },
  alumniOf: {
    "@type": "EducationalOrganization",
    name: "Global Institute of Technology, Jaipur"
  },
  knowsAbout: [
    "React.js",
    "Next.js",
    "TypeScript",
    "Node.js",
    "WebSockets",
    "System Design",
    "MySQL",
    "Distributed Systems"
  ]
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Permanently purge any lingering Service Workers or CacheStorage
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(regs) {
                  for (let r of regs) r.unregister();
                });
              }
              if (typeof window !== 'undefined' && 'caches' in window) {
                caches.keys().then(function(names) {
                  for (let n of names) caches.delete(n);
                });
              }
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <Loader />
        <PageArrival />
        {children}
      </body>
    </html>
  );
}
