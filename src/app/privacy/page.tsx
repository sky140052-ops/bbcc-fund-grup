import Link from "next/link";
import { ArrowLeft, Shield, Lock, CheckCircle2, Building, Mail, Phone, MapPin } from "lucide-react";

export const metadata = {
  title: "गोपनीयता नीति (Privacy Policy) - DFI कम्युनिटी स्वयं सहायता समूह",
  description: "DFI कम्युनिटी स्वयं सहायता समूह की आधिकारिक डेटा सुरक्षा एवं गोपनीयता नीति (Razorpay एवं PCI-DSS अनुपालन सहित)",
};

export default function PrivacyPage() {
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
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>डेटा सुरक्षा एवं उपयोगकर्ता अधिकार • PCI-DSS एवं IT Act 2000 अनुपालन</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            गोपनीयता नीति (Privacy Policy)
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            अंतिम संशोधन: 28 नवंबर 2026 • DFI कम्युनिटी स्वयं सहायता समूह (DFI Community)
          </p>
        </div>

        {/* Content Body */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          
          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              1. परिचय एवं संस्था की प्रकृति (Introduction & Legal Structure)
            </h2>
            <p>
              DFI कम्युनिटी (जिसे यहाँ "समूह", "हम" अथवा "हमारा" कहा गया है) एक गैर-व्यावसायिक, निजी <strong>स्वयं सहायता समूह (Self-Help Group / Mutual Aid Society)</strong> है। यह पोर्टल केवल हमारे पंजीकृत एवं सत्यापित समुदाय के सदस्यों के बीच पारस्परिक बचत (Mutual Community Savings) को बढ़ावा देने तथा आकस्मिक बीमारी या आवश्यकता के समय कम ब्याज (1% प्रतिमाह) पर वित्तीय सहायता उपलब्ध कराने के उद्देश्य से संचालित है।
            </p>
            <p className="text-slate-500 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200">
              <strong>महत्वपूर्ण सूचना:</strong> DFI कम्युनिटी कोई बैंक, गैर-बैंकिंग वित्तीय कंपनी (NBFC), चिट फंड कंपनी, अथवा सट्टेबाजी/लॉटरी योजना नहीं है। हम आम जनता से कोई सार्वजनिक जमा (Public Deposits) स्वीकार नहीं करते हैं और न ही किसी प्रकार के निवेश पर लाभ का वादा करते हैं।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              2. हम कौन सा डेटा एकत्र करते हैं (Information We Collect)
            </h2>
            <p>
              DFI पोर्टल पर केवल अधिकृत सदस्यों के सुरक्षित प्रमाणीकरण एवं वित्तीय पारदर्शिता हेतु निम्नलिखित न्यूनतम डेटा एकत्र किया जाता है:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li><strong>पहचान विवरण:</strong> पूरा नाम एवं Google प्रोफ़ाइल फ़ोटो (Google 1-Tap OAuth 2.0 प्रमाणीकरण द्वारा)।</li>
              <li><strong>सत्यापित ईमेल आईडी:</strong> मासिक अंशदान रसीदें, लोन पावती तथा अलर्ट भेजने हेतु।</li>
              <li><strong>मोबाइल नंबर:</strong> 10-अंकीय मोबाइल नंबर (आपातकालीन संपर्क एवं सूचनाओं हेतु)।</li>
              <li><strong>केवाईसी जानकारी (KYC Details):</strong> आधार कार्ड एवं पैन कार्ड नंबर (केवल समूह के आंतरिक सदस्य पहचान व धोखाधड़ी रोकथाम हेतु)।</li>
              <li><strong>वित्तीय व भुगतान संदर्भ:</strong> सदस्य द्वारा दिया गया UPI आईडी/बैंक खाता नंबर (लोन वितरण हेतु) तथा पेमेंट संदर्भ संख्या / UTR (अंशदान पुष्टि हेतु)।</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              3. Razorpay पेमेंट गेटवे एवं वित्तीय डेटा सुरक्षा (Razorpay Payment Gateway & Security)
            </h2>
            <p>
              हम डिजिटल भुगतानों को 100% सुरक्षित रूप से प्रोसेस करने के लिए भारतीय रिज़र्व बैंक (RBI) द्वारा अधिकृत पेमेंट एग्रीगेटर <strong>Razorpay Software Private Limited (Razorpay)</strong> का उपयोग करते हैं।
            </p>
            <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80 text-blue-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs text-blue-900">
                <Lock className="w-4 h-4 text-blue-600 shrink-0" />
                <span>PCI-DSS Level 1 प्रमाणित एन्क्रिप्शन मानक</span>
              </div>
              <p className="text-xs leading-relaxed">
                <strong>हम अथवा Razorpay किसी भी सदस्य का संवेदनशील कार्ड नंबर, CVV, नेट बैंकिंग पासवर्ड अथवा UPI पिन अपने सर्वर पर कभी भी स्टोर नहीं करते हैं।</strong> 
              </p>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                सभी भुगतान भारतीय भुगतान कार्ड उद्योग डेटा सुरक्षा मानक (PCI-DSS) के तहत 256-बिट SSL एन्क्रिप्शन के साथ सीधे Razorpay के सुरक्षित बैंक सर्वर द्वारा प्रोसेस होते हैं। आपके भुगतान विवरण का उपयोग केवल उस विशिष्ट लेनदेन को सफलतापूर्वक पूरा करने हेतु ही किया जाता है।
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              4. डेटा का उपयोग एवं उद्देश्य (How We Use Your Data)
            </h2>
            <p>
              एकत्रित की गई जानकारी का उपयोग केवल निम्नलिखित वैधानिक व आंतरिक उद्देश्यों के लिए किया जाता है:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>सदस्य की पहचान और प्रामाणिकता सत्यापित करने हेतु।</li>
              <li>मासिक बचत जमा और आकस्मिक लोन की स्थिति को पारदर्शी रूप से दर्ज करने हेतु।</li>
              <li>Razorpay अथवा अधिकृत UPI गेटवे के माध्यम से सुरक्षित भुगतान प्रोसेस करने हेतु।</li>
              <li>ईमेल पर मासिक रसीदें, लोन स्वीकृति तथा पेमेंट अलर्ट भेजने हेतु।</li>
            </ul>
            <p className="font-semibold text-slate-800 pt-1">
              <strong>शून्य साझाकरण (Zero Third-Party Selling):</strong> हम किसी भी तीसरे पक्ष, मार्केटिंग कंपनी या विज्ञापनदाता को आपका व्यक्तिगत डेटा कभी भी नहीं बेचते, किराए पर नहीं देते और न ही विपणन उद्देश्यों के लिए साझा करते हैं।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              5. कुकीज़ एवं स्थानीय संग्रहण (Cookies Policy)
            </h2>
            <p>
              पोर्टल केवल सुरक्षित सत्र (Session) बनाए रखने के लिए आवश्यक HTTP कुकीज़ (जैसे <code>bbcc_session</code>) और स्थानीय संग्रहण (Local Storage) का उपयोग करता है ताकि सदस्य को बार-बार लॉगिन न करना पड़े। हम किसी भी तृतीय-पक्ष विज्ञापन ट्रैकिंग कुकीज़ का उपयोग नहीं करते हैं।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              6. डेटा सुरक्षा एवं संग्रहण (Data Retention & Protection)
            </h2>
            <p>
              हमारे सभी डेटाबेस (Astra DB / Serverless Cloud) उद्योग-मानक एन्क्रिप्शन, फ़ायरवॉल और सुरक्षित टोकन (JWT) प्रमाणीकरण द्वारा सुरक्षित हैं। सदस्य जब तक समूह का हिस्सा रहता है, उसका खाता रिकॉर्ड सुरक्षित रखा जाता है। सदस्यता समाप्त होने पर कानूनी व लेखा मानकों के अनुरूप रिकॉर्ड सुरक्षित रूप से संग्रहित या विलोपित किया जाता है।
            </p>
          </section>

          <section className="space-y-3 pt-3 border-t border-slate-100">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              7. शिकायत निवारण अधिकारी (Grievance Redressal Officer - IT Act 2000 Compliance)
            </h2>
            <p>
              सूचना प्रौद्योगिकी अधिनियम, 2000 तथा इसके अधीन बने नियमों के अनुसार, गोपनीयता नीति अथवा डेटा सुरक्षा के संबंध में किसी भी शिकायत हेतु नामित अधिकारी से संपर्क करें:
            </p>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="font-bold text-slate-900">संस्था:</span>
                <span className="text-slate-700">DFI कम्युनिटी स्वयं सहायता समूह</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="font-bold text-slate-900">नामित अधिकारी:</span>
                <span className="text-slate-700">शिकायत निवारण अधिकारी (Grievance Officer)</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="font-bold text-slate-900">पंजीकृत डाक पता:</span>
                <span className="text-slate-700">ग्राम व पोस्ट: दहिला, परजुआर, अरेर, मधुबनी, बिहार - 847229, भारत</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="font-bold text-slate-900">ईमेल:</span>
                <a href="mailto:sky140052@gmail.com" className="text-blue-600 font-mono font-bold hover:underline">
                  sky140052@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="font-bold text-slate-900">हेल्पलाइन फ़ोन:</span>
                <a href="tel:+917543952488" className="text-emerald-700 font-mono font-bold hover:underline">
                  +91 7543952488
                </a>
              </div>
              <p className="text-[10px] text-slate-500 pt-1">
                * सभी वैध शिकायतों की पावती 48 घंटे के भीतर दी जाएगी तथा 30 कार्य दिवसों के भीतर निवारण किया जाएगा।
              </p>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
}
