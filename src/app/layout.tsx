import type { Metadata } from "next"
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google"
import "./globals.css"
import { Toaster } from "sonner"
import WhatsAppFloat from "@/components/WhatsAppFloat"

import Navbar from "../components/store/Navbar"
import Footer from "@/components/store/Footer"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// Elegant serif for headings — this one change does a lot for "premium perfume brand" feel
const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: {
    default: "AuraFresh | Premium Perfumes in Pakistan",
    template: "%s | AuraFresh",
  },
  description:
    "Discover premium perfumes at AuraFresh. Shop authentic fragrances for men and women in Pakistan. Free delivery on orders over Rs. 5000.",
  keywords: ["perfumes pakistan", "buy perfume online", "oud perfume", "fragrances pakistan"],
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: "https://aurafresh804.com",
    siteName: "AuraFresh",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased`}
      >
        {/* GLOBAL LAYOUT WRAPPER */}
        <div className="flex flex-col min-h-screen">
          <Navbar />

          <main className="flex-1">{children}</main>

          <Footer />
          <WhatsAppFloat />
        </div>

        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}