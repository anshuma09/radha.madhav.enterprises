import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, Newsreader } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { ToastContainer } from "@/components/ui/Toast";
import { SplashScreen } from "@/components/layout/SplashScreen";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
});

export const metadata: Metadata = {
  title: "Radha Madhav Enterprises | Wholesale & Retail Supply Solutions",
  description:
    "Wholesale distribution and retail supply platform by Radha Madhav Enterprises, Vrindavan. Transparent slab shipping, UPI QR checkout, bulk RFQs, and reliable pan-India dispatch.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${newsreader.variable}`}
    >
      <body className="antialiased min-h-screen flex flex-col relative bg-primary text-foreground overflow-x-clip">
        <Providers>
          <SplashScreen />
          <Navbar />
          <main className="flex-1 flex flex-col pt-20">{children}</main>
          <Footer />
          <ToastContainer />
          <WhatsAppButton />
        </Providers>
      </body>
    </html>
  );
}
