import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import Navbar from "../components/Navbar";
import MobileBottomNav from "../components/MobileBottomNav";
import ServiceWorkerRegistration from "../components/ServiceWorkerRegistration";
import { ShieldCheck, MapPin, Phone, Mail, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "DFI - इमरजेंसी सेवा ग्रुप (Digital Financial Infrastructure)",
  description: "DFI सुरक्षित सदस्य बचत, आकस्मिक लोन, आधार व पैन सत्यापन एवं पारदर्शी वित्तीय पोर्टल",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DFI ऐप",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi" className="scroll-smooth">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="application-name" content="DFI ऐप" />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-blue-500 selection:text-white">
        <ServiceWorkerRegistration />
        <Navbar />

        <main className="flex-1 pb-24 sm:pb-0">{children}</main>

        {/* ========================================================
            COMPREHENSIVE COMPLIANT FOOTER (PHONEPE & RBI COMPLIANT)
            ======================================================== */}
        <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 pt-8 pb-20 sm:pb-8 text-xs select-none">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            
            {/* Top Row: Business Identity & Trust Badges */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div className="space-y-1.5 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-2 text-white font-black text-sm">
                  <ShieldCheck className="w-5 h-5 text-blue-400" />
                  <span>DFI कम्युनिटी स्वयं सहायता समूह (DFI Community)</span>
                </div>
                <p className="text-[11px] text-slate-400 max-w-xl leading-relaxed">
                  पंजीकृत सदस्यों का पारस्परिक बचत एवं आपातकालीन सहायता समूह। 100% पारदर्शी बहीखाता एवं सदस्य कल्याण सेवा।
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-emerald-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>256-Bit SSL सुरक्षित गेटवे • Razorpay व अधिकृत UPI</span>
                </div>
                <Link
                  href="/contact"
                  className="px-3.5 py-1.5 rounded-full bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-bold transition"
                >
                  कार्यालय एवं संपर्क विवरण →
                </Link>
              </div>
            </div>

            {/* Bottom Row: Mandatory Policy Links & Copyright */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              
              {/* Policy Links */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 text-[11px] font-semibold text-slate-400">
                <Link href="/contact" className="hover:text-white transition">
                  संपर्क करें (Contact Us)
                </Link>
                <span>•</span>
                <Link href="/terms" className="hover:text-white transition">
                  नियम व शर्तें (Terms & Conditions)
                </Link>
                <span>•</span>
                <Link href="/privacy" className="hover:text-white transition">
                  गोपनीयता नीति (Privacy Policy)
                </Link>
                <span>•</span>
                <Link href="/refund" className="hover:text-white transition">
                  रिफंड नीति (Refund Policy)
                </Link>
                <span>•</span>
                <Link href="/rules" className="hover:text-white transition">
                  फंड नियम (Rules)
                </Link>
              </div>

              {/* Copyright */}
              <p className="text-[11px] text-slate-400 shrink-0">
                © 2026 DFI इमरजेंसी सेवा ग्रुप. सर्वाधिकार सुरक्षित।
              </p>
            </div>

          </div>
        </footer>

        {/* Native Mobile App Bottom Navigation Bar */}
        <MobileBottomNav />
      </body>
    </html>
  );
}
