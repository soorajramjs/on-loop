import type { Metadata } from "next";
import { Inter, Inter_Tight, Instrument_Serif } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const tight = Inter_Tight({ variable: "--font-tight", subsets: ["latin"], weight: ["600", "700", "800", "900"] });

// absolute links for share previews: set NEXT_PUBLIC_SITE_URL, or Vercel's own production URL is used
const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3270');

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "On Loop · your playlist sign · by Sooraj Ram",
  authors: [{ name: "Sooraj Ram", url: "https://github.com/soorajramjs" }],
  description: "Add the five artists you can't stop playing and get your playlist sign: who you are, your best match, and how compatible you are with friends. By Sooraj Ram.",
};

// Tells search engines who made this and which profiles are the same person.
const MADE_BY = {"@context": "https://schema.org", "@type": "WebApplication", "name": "On Loop", "author": {"@type": "Person", "name": "Sooraj Ram", "url": "https://github.com/soorajramjs", "sameAs": ["https://github.com/soorajramjs", "https://www.linkedin.com/in/sooraj-ram-4a206a162", "https://medium.com/@nytt_liv"]}};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${tight.variable} ${serif.variable}`}>
      <body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(MADE_BY) }} />{children}</body>
    </html>
  );
}
