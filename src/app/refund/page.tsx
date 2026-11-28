import Link from "next/link";
import { ArrowLeft, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";

export const metadata = {
  title: "रिफंड एवं रद्दीकरण नीति (Refund & Cancellation Policy) - DFI कम्युनिटी स्वयं सहायता समूह",
  description: "DFI कम्युनिटी स्वयं सहायता समूह की आधिकारिक रिफंड, डुप्लीकेट पेमेंट रद्दीकरण एवं फंड सेटलमेंट नीति (Razorpay अनुपालन सहित)",
};

export default function RefundPage() {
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
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-400/30">
            <RefreshCw className="w-4 h-4 text-amber-300" />
            <span>भुगतान रद्दीकरण एवं धनवापसी नीति • Razorpay मानक अनुपालन</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            रिफंड व रद्दीकरण नीति (Refund & Cancellation Policy)
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            अंतिम संशोधन: 28 नवंबर 2026 • DFI कम्युनिटी स्वयं सहायता समूह (DFI Community)
          </p>
        </div>

        {/* Content Body */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          
          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              1. मासिक बचत अंशदान की प्रकृति (Nature of Member Savings Deposits)
            </h2>
            <p>
              DFI कम्युनिटी एक गैर-व्यावसायिक <strong>स्वयं सहायता समूह (Self-Help Mutual Aid Group)</strong> के रूप में कार्य करता है। सदस्यों द्वारा जमा किया गया मासिक अंशदान (₹100) समुदाय के सुरक्षित बचत पूल में संरक्षित रहता है, जिसका उपयोग सदस्यों को आकस्मिक बीमारी या ज़रूरत के समय 1% प्रतिमाह ब्याज पर आपातकालीन सहायता देने के लिए किया जाता है। अतः चालू माह के वैध अंशदान को सामान्य ई-कॉमर्स उत्पाद की भाँति 'तत्काल रिटर्न' नहीं किया जा सकता, अपितु यह सदस्य की कुल संचित बचत के रूप में सुरक्षित रहता है।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              2. दोहरा अथवा अतिरिक्त भुगतान रिफंड (Duplicate / Accidental Excess Payments via Razorpay)
            </h2>
            <p>
              यदि किसी तकनीकी त्रुटि, धीमे इंटरनेट अथवा गेटवे टाइमआउट के कारण किसी सदस्य के बैंक/कार्ड से एक ही माह में दो बार राशि (जैसे ₹103 + ₹103) कट जाती है:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>विकल्प 1 (स्वतः समायोजन):</strong> सदस्य की पूर्व सहमति से अतिरिक्त जमा राशि को अगले महीने के मासिक अंशदान में स्वतः समायोजित कर दिया जाएगा।
              </li>
              <li>
                <strong>विकल्प 2 (सीधा बैंक रिफंड):</strong> यदि सदस्य तत्काल धनवापसी (Refund) चाहता है, तो Razorpay पेमेंट आईडी अथवा UTR नंबर सत्यापित होने के <strong>5 से 7 कार्य दिवसों (Working Days)</strong> के भीतर अतिरिक्त राशि मूल भुगतान स्रोत (जैसे वही बैंक खाता, कार्ड अथवा UPI ID जिससे पेमेंट हुआ था) में स्वतः 100% वापस कर दी जाएगी।
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              3. असफल ट्रांजैक्शन की स्थिति (Failed Transactions Auto-Reversal)
            </h2>
            <p>
              यदि सदस्य के खाते से राशि कट गई हो किंतु नेटवर्क विफलता के कारण पोर्टल पर पावती दर्ज न हुई हो, तो भारतीय रिज़र्व बैंक (RBI) एवं Razorpay के दिशानिर्देशों के अनुसार <strong>3 से 5 कार्य दिवसों</strong> के भीतर संबंधित बैंक द्वारा राशि सदस्य के खाते में स्वतः वापस (Auto-Reversal) कर दी जाती है। यदि 5 दिन बाद भी राशि प्राप्त न हो, तो सदस्य अपनी पेमेंट संदर्भ आईडी के साथ हमारी सहायता टीम से संपर्क कर सकते हैं।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              4. सदस्यता रद्दीकरण एवं कुल संचित बचत वापसी (Membership Cancellation & Exit Settlement)
            </h2>
            <p>
              यदि कोई सदस्य स्वेच्छा से समूह की सदस्यता छोड़ना चाहता है:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>सदस्य को एडमिन अथवा ईमेल (sky140052@gmail.com) पर 30 दिन पूर्व लिखित आवेदन देना होगा।</li>
              <li>सदस्य द्वारा उस समय तक जमा की गई कुल संचित बचत (Total Accumulated Savings) में से यदि कोई सक्रिय लोन अथवा ब्याज बकाया हो तो उसे समायोजित करने के उपरांत, शेष संपूर्ण मूल राशि <strong>7 से 10 कार्य दिवसों</strong> के भीतर सदस्य के पंजीकृत बैंक खाते में हस्तांतरित कर दी जाएगी।</li>
            </ul>
          </section>

          <section className="space-y-2 pt-2 border-t border-slate-100">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              5. रिफंड अथवा सहायता अनुरोध (Refund Helpdesk)
            </h2>
            <p>
              किसी भी प्रकार के रिफंड अथवा ट्रांजैक्शन विवाद हेतु सदस्य अपनी पेमेंट आईडी / UTR और पंजीकृत मोबाइल नंबर के साथ संपर्क कर सकते हैं:
            </p>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-xs font-semibold">
              <p><strong>समर्थन ईमेल:</strong> sky140052@gmail.com</p>
              <p><strong>हेल्पलाइन कॉल व WhatsApp:</strong> +91 7543952488</p>
              <p><strong>पंजीकृत कार्यालय पता:</strong> ग्राम व पोस्ट: दहिला, परजुआर, अरेर, मधुबनी, बिहार - 847229, भारत</p>
              <p className="text-[10px] text-slate-500 pt-1 font-normal">* रिफंड अनुरोधों की समीक्षा 24 घंटे में आरंभ कर दी जाती है।</p>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
}
