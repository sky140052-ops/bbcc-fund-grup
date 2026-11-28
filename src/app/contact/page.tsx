import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  ArrowLeft,
  Building2,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";

export const metadata = {
  title: "संपर्क करें (Contact Us) - DFI कम्युनिटी स्वयं सहायता समूह",
  description: "DFI कम्युनिटी स्वयं सहायता समूह आधिकारिक संपर्क विवरण, डाक पता, सहायता ईमेल एवं हेल्पलाइन",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 select-none">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Back Link */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>होमपेज पर वापस जाएं</span>
          </Link>
        </div>

        {/* Header Card */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>आधिकारिक संपर्क एवं सहायता डेस्क • DFI Community Helpdesk</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              संपर्क करें (Contact & Support)
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              DFI कम्युनिटी स्वयं सहायता समूह के पंजीकृत सदस्य सहयोग, मासिक बचत, आपातकालीन लोन पूछताछ अथवा तकनीकी सहायता हेतु नीचे दिए गए आधिकारिक संपर्क माध्यमों का उपयोग कर सकते हैं।
            </p>
          </div>
        </div>

        {/* Primary Contact Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* 1. Official Email Support (Primary) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Mail className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                आधिकारिक ईमेल (Support Email)
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                लिखित सहायता, रसीदें एवं सदस्य पूछताछ
              </p>
            </div>
            <div className="p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-100 text-slate-800 text-xs space-y-1">
              <p className="text-slate-600 font-medium">समर्थन एवं पूछताछ ईमेल:</p>
              <a
                href="mailto:sky140052@gmail.com"
                className="font-mono font-black text-indigo-700 hover:underline text-sm block"
              >
                sky140052@gmail.com
              </a>
              <p className="text-[10px] text-slate-500 pt-1">
                * ईमेल का उत्तर सामान्यतः 24 घंटे के भीतर दे दिया जाता है।
              </p>
            </div>
          </div>

          {/* 2. Customer Service Hours */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                कार्य समय एवं उपलब्धता (Operating Hours)
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                सदस्य सहायता डेस्क समय
              </p>
            </div>
            <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-100 text-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">सोमवार - शनिवार:</span>
                <span className="font-bold text-slate-900">सुबह 10:00 - शाम 06:00 (IST)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">रविवार व अवकाश:</span>
                <span className="font-semibold text-amber-700">केवल आपातकालीन लोन सहायता</span>
              </div>
              <p className="text-[10px] text-slate-500 pt-1">
                * आपातकालीन चिकित्सा लोन हेतु सदस्य किसी भी समय आवेदन कर सकते हैं।
              </p>
            </div>
          </div>

        </div>

        {/* Dedicated Legal & Postal Details Card (Razorpay & Statutory Compliance - Organized in Single Place) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <details className="group" open>
            <summary className="p-5 cursor-pointer bg-slate-50/80 hover:bg-slate-100/80 transition flex items-center justify-between font-bold text-xs text-slate-900">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>🏢 पंजीकृत कार्यालय, विधिक डाक पता एवं हेल्पलाइन विवरण (Legal & Postal Details)</span>
              </div>
              <span className="text-[11px] text-blue-600 font-medium group-open:hidden">विवरण देखें ↓</span>
              <span className="text-[11px] text-slate-400 font-medium hidden group-open:inline">बंद करें ↑</span>
            </summary>
            
            <div className="p-5 border-t border-slate-200/80 space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Postal Address Block */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>पंजीकृत भौतिक डाक पता (Physical Postal Address)</span>
                  </div>
                  <div className="text-slate-700 leading-relaxed text-[11px] pl-5">
                    <p className="font-bold text-slate-900">DFI कम्युनिटी स्वयं सहायता समूह</p>
                    <p>ग्राम व पोस्ट: दहिला (Dahila), परजुआर (Parjuar)</p>
                    <p>थाना: अरेर (Arer), ज़िला: मधुबनी (Madhubani)</p>
                    <p>राज्य: बिहार (Bihar) - पिन कोड: 847229</p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">देश: भारत (India)</p>
                  </div>
                </div>

                {/* Helpline Phone & Grievance */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>हेल्पलाइन फ़ोन एवं संपर्क (Customer Care)</span>
                  </div>
                  <div className="text-slate-700 space-y-1 text-[11px] pl-5">
                    <div>
                      <span className="text-slate-500">हेल्पलाइन फ़ोन: </span>
                      <a href="tel:+917543952488" className="font-mono font-bold text-emerald-700 hover:underline">
                        +91 7543952488
                      </a>
                    </div>
                    <div>
                      <span className="text-slate-500">आधिकारिक ईमेल: </span>
                      <a href="mailto:sky140052@gmail.com" className="font-mono font-bold text-blue-600 hover:underline">
                        sky140052@gmail.com
                      </a>
                    </div>
                    <div className="pt-1 text-[10px] text-slate-500">
                      <span className="font-bold text-slate-700">शिकायत निवारण अधिकारी:</span> मुख्य व्यवस्थापक (Grievance Officer)
                    </div>
                  </div>
                </div>

              </div>

              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200/60 text-[11px] text-blue-900 leading-relaxed">
                <strong>गेटवे एवं कानूनी अनुपालन सूचना:</strong> यह पोर्टल केवल पंजीकृत सदस्यों के निजी म्यूचुअल वेलफेयर एवं स्वयं सहायता हेतु संचालित है। डिजिटल पेमेंट्स भारतीय रिज़र्व बैंक (RBI) द्वारा अधिकृत पेमेंट एग्रीगेटर <strong>Razorpay Software Private Limited</strong> एवं अधिकृत UPI नेटवर्क्स के माध्यम से 256-बिट SSL एन्क्रिप्शन के साथ प्रोसेस किए जाते हैं।
              </div>
            </div>
          </details>
        </div>

        {/* Policy Links Bar for Compliance Reviewers */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide mb-3">
            कानूनी नीतियां एवं दिशा-निर्देश (Legal Compliance Policies)
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/terms"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 font-bold text-slate-700 border border-slate-200 transition"
            >
              नियम व शर्तें (Terms & Conditions)
            </Link>
            <Link
              href="/privacy"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 font-bold text-slate-700 border border-slate-200 transition"
            >
              गोपनीयता नीति (Privacy Policy)
            </Link>
            <Link
              href="/refund"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 font-bold text-slate-700 border border-slate-200 transition"
            >
              रिफंड व रद्दीकरण नीति (Refund Policy)
            </Link>
            <Link
              href="/rules"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 font-bold text-slate-700 border border-slate-200 transition"
            >
              फंड के नियम व दिशानिर्देश (Group Rules)
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
