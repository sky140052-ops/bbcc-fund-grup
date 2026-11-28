"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  User,
  Users,
  CreditCard,
  FileText,
  DollarSign,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  Eye,
  LogOut,
  RefreshCw,
  Phone,
  Building,
  Image as ImageIcon,
  Check,
  ExternalLink,
  Lock,
  QrCode,
  Copy,
  Upload,
  X,
  Mail,
  Share2,
  Sparkles,
  Calendar,
} from "lucide-react";
import { Member, Contribution, Loan, SystemSettings } from "../../lib/types";
import { performLogout } from "../../lib/clientLogout";
import { calculateLoanDetails, generateInstallmentSchedule } from "../../lib/loanCalculations";

function MemberDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Active Tab: "my_fund" | "loan" | "my_profile" | "transparency"
  const [activeTab, setActiveTab] = useState<"my_fund" | "loan" | "my_profile" | "transparency">("my_fund");

  // Sync activeTab with URL search param "?tab=..."
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (
      tabParam === "loan" ||
      tabParam === "my_profile" ||
      tabParam === "transparency" ||
      tabParam === "my_fund"
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [member, setMember] = useState<any>(null);

  // Contributions & Fund
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [myContributions, setMyContributions] = useState<Contribution[]>([]);
  const [communityPoolTotal, setCommunityPoolTotal] = useState(0);
  const [myTotalDeposited, setMyTotalDeposited] = useState(0);
  const [depositMsg, setDepositMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [copiedUpi, setCopiedUpi] = useState(false);

  // Loans
  const [allLoans, setAllLoans] = useState<Loan[]>([]);
  const [myLoans, setMyLoans] = useState<Loan[]>([]);
  const [activeLoan, setActiveLoan] = useState<any>(null);
  const [loanAmountInput, setLoanAmountInput] = useState("");
  const [loanPlanType, setLoanPlanType] = useState<"onetime" | "installment">("installment");
  const [loanInstallmentMonths, setLoanInstallmentMonths] = useState<number>(6);
  const [loanReasonInput, setLoanReasonInput] = useState("");
  const [submittingLoan, setSubmittingLoan] = useState(false);
  const [cancellingLoan, setCancellingLoan] = useState(false);
  const [loanMsg, setLoanMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // All Members Directory
  const [allMembers, setAllMembers] = useState<Member[]>([]);

  // Screenshot viewer modal
  const [previewScreenshot, setPreviewScreenshot] = useState<string | null>(null);

  // System Settings & Date Controls
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [currentDay, setCurrentDay] = useState<number>(new Date().getDate());

  const adminUpi = systemSettings?.admin_upi_id || "sky140052@okaxis";
  const adminName = systemSettings?.admin_upi_name || "DFI इमरजेंसी सेवा";
  const monthlyDepositAmount = systemSettings?.monthly_contribution_amount || 100;
  const platformFee = systemSettings?.platform_fee !== undefined ? systemSettings.platform_fee : 3;
  const totalPayableAmount = monthlyDepositAmount + platformFee;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(adminUpi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Fetch Member Profile & Data
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch current user/member (support persistent localStorage Bearer token)
      const localToken = typeof window !== "undefined" ? localStorage.getItem("dfi_token") : null;
      const headers: Record<string, string> = {};
      if (localToken) headers["Authorization"] = `Bearer ${localToken}`;

      const resMe = await fetch("/api/auth/me", { headers });
      if (resMe.status === 401) {
        router.push("/?open_login=true");
        return;
      }
      const dataMe = await resMe.json();
      if (!dataMe.authenticated) {
        router.push("/?open_login=true");
        return;
      }
      setMember(dataMe.user);

      // 2. Fetch Contributions
      const resContrib = await fetch("/api/contributions");
      if (resContrib.ok) {
        const dataContrib = await resContrib.json();
        setContributions(dataContrib.contributions || []);
        setMyContributions(dataContrib.member_contributions || []);
        setCommunityPoolTotal(dataContrib.total_community_pool || 0);
        setMyTotalDeposited(dataContrib.member_total_deposited || 0);
      }

      // 3. Fetch Loans
      const resLoans = await fetch("/api/loans");
      if (resLoans.ok) {
        const dataLoans = await resLoans.json();
        setAllLoans(dataLoans.loans || []);
        setMyLoans(dataLoans.member_loans || []);
        setActiveLoan(dataLoans.active_loan || null);
      }

      // 4. Fetch All Members for Community Transparency
      const resMembers = await fetch("/api/admin/members");
      if (resMembers.ok) {
        const dataMembers = await resMembers.json();
        setAllMembers(dataMembers.members || []);
      }

      // 5. Fetch System Settings & Current Date Window
      const resSettings = await fetch("/api/admin/settings");
      if (resSettings.ok) {
        const dataSettings = await resSettings.json();
        setSystemSettings(dataSettings.settings || null);
        if (typeof dataSettings.currentDay === "number") {
          setCurrentDay(dataSettings.currentDay);
        }
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Instant Logout
  const handleLogout = async () => {
    await performLogout();
  };

  // Submit Loan Request (Up to Total Community Pool)
  const handleApplyLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingLoan(true);
    setLoanMsg(null);

    const amount = Number(loanAmountInput);
    const maxAllowed = communityPoolTotal;

    if (amount <= 0) {
      setLoanMsg({ type: "error", text: "कृपया मान्य लोन राशि दर्ज करें।" });
      setSubmittingLoan(false);
      return;
    }

    if (amount > maxAllowed) {
      setLoanMsg({
        type: "error",
        text: `आपकी अधिकतम लोन पात्रता ₹${maxAllowed} है (सभी सदस्यों द्वारा कुल जमा कम्युनिटी फंड के बराबर)।`,
      });
      setSubmittingLoan(false);
      return;
    }

    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          reason: loanReasonInput || "आपातकालीन वित्तीय आवश्यकता",
          repayment_plan_type: loanPlanType,
          installment_months: loanPlanType === "installment" ? loanInstallmentMonths : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "लोन आवेदन विफल रहा।");
      }

      setLoanMsg({ type: "success", text: data.message });
      setLoanAmountInput("");
      setLoanReasonInput("");
      fetchDashboardData();
    } catch (err: any) {
      setLoanMsg({ type: "error", text: err.message || "लोन आवेदन में समस्या आई।" });
    } finally {
      setSubmittingLoan(false);
    }
  };

  // Member Cancels Pending Loan Application
  const handleCancelLoanApplication = async (loanId: string) => {
    const confirmed = window.confirm(
      "क्या आप वाकई अपना लोन आवेदन रद्द (Cancel) करना चाहते हैं? रद्द करने के बाद आप तुरंत नया आवेदन कर सकेंगे।"
    );
    if (!confirmed) return;

    setCancellingLoan(true);
    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: loanId,
          action: "member_cancel_loan",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "लोन आवेदन रद्द करने में विफल।");
      }

      alert(data.message || "लोन आवेदन सफलतापूर्वक रद्द कर दिया गया।");
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || "त्रुटि हुई।");
    } finally {
      setCancellingLoan(false);
    }
  };

  // Loan limit up to total community pool
  const maxLoanEligible = communityPoolTotal;

  // Recent disbursements & contributions for Slide 1 Social Proof feed
  const recentFeed = [
    ...allLoans
      .filter((l) => l.status === "disbursed" || l.status === "approved" || l.status === "repaid")
      .map((l) => ({
        id: l._id,
        name: l.member_name || "सदस्य",
        amount: l.requested_amount,
        tag: "लोन वितरण",
        date: l.disbursed_at || l.requested_at,
        photo: (l as any).member_photo,
      })),
    ...contributions
      .filter((c) => c.status === "paid")
      .map((c) => ({
        id: c._id,
        name: c.member_name || "सदस्य",
        amount: c.amount,
        tag: "सुरक्षित बचत",
        date: c.approved_at || c.submitted_at || c.paid_at,
        photo: null,
      })),
  ];

  const displayFeed =
    recentFeed.length > 0
      ? recentFeed.slice(0, 8)
      : [
          { id: "1", name: "मयूर माथुर", amount: 50000, tag: "लोन वितरण", photo: null },
          { id: "2", name: "नयना पाटिल", amount: 80000, tag: "लोन वितरण", photo: null },
          { id: "3", name: "प्रवीण कुमार", amount: 100000, tag: "लोन वितरण", photo: null },
          { id: "4", name: "राहुल शर्मा", amount: 50000, tag: "सुरक्षित बचत", photo: null },
        ];

  return (
    <div className="max-w-md mx-auto px-3.5 py-2.5 space-y-3 pb-24">
      {/* 1. Top Member Greeting Bar (Standard Native App Proportions) */}
      <div className="flex items-center justify-between px-1 py-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {member?.photo ? (
            <img
              src={member.photo}
              alt={member.name}
              className="w-10 h-10 rounded-full object-cover border border-blue-400 shadow-2xs flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-2xs flex-shrink-0">
              {member?.name ? member.name.charAt(0).toUpperCase() : "M"}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-800 truncate">
                नमस्ते, {member?.name?.split(" ")[0] || "सदस्य"} 🙏
              </span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                सक्रिय
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              ID: {member?._id?.slice(-6)} • DFI आपातकालीन सुरक्षा
            </p>
          </div>
        </div>

        <button
          onClick={fetchDashboardData}
          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition active:scale-90 flex items-center gap-1"
          title="रिफ्रेश करें"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="text-[10px] font-semibold hidden sm:inline">रिफ्रेश</span>
        </button>
      </div>

      {/* Navigation Tabs - Mobile Native Segmented Control */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70 w-full">
        <button
          onClick={() => {
            setActiveTab("my_fund");
            router.replace("/dashboard?tab=my_fund", { scroll: false });
          }}
          className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition truncate text-center ${
            activeTab === "my_fund"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          होम
        </button>

        <button
          onClick={() => {
            setActiveTab("loan");
            router.replace("/dashboard?tab=loan", { scroll: false });
          }}
          className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition truncate text-center ${
            activeTab === "loan"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          लोन
        </button>

        <button
          onClick={() => {
            setActiveTab("my_profile");
            router.replace("/dashboard?tab=my_profile", { scroll: false });
          }}
          className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition truncate text-center ${
            activeTab === "my_profile"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          प्रोफाइल
        </button>

        <button
          onClick={() => {
            setActiveTab("transparency");
            router.replace("/dashboard?tab=transparency", { scroll: false });
          }}
          className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition truncate text-center ${
            activeTab === "transparency"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          समुदाय
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: HOME & ACTIVE FUND (Dedicated Screen)             */}
      {/* ======================================================== */}
      {activeTab === "my_fund" && (
        <div className="space-y-3.5 animate-fade-in">
          {/* 1. Hero Curved Banner: "Get money, when you need it" */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-3.5 sm:p-4 shadow-md shadow-blue-500/15">
            {/* Decorative blur circle */}
            <div className="absolute -right-4 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-2.5">
              <div className="space-y-1 max-w-[70%]">
                <span className="inline-block text-[10px] font-bold tracking-wide uppercase text-blue-200">
                  Get money, when you need it
                </span>
                <div className="text-[11px] text-blue-100 font-medium">
                  अधिकतम आपातकालीन लोन पात्रता
                </div>
                <div className="text-2xl font-black tracking-tight text-white my-0.5">
                  ₹ {maxLoanEligible.toLocaleString("en-IN")}
                </div>
                <div className="pt-0.5">
                  <button
                    onClick={() => {
                      setActiveTab("loan");
                      router.replace("/dashboard?tab=loan", { scroll: false });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-blue-700 hover:bg-blue-50 font-bold text-[11px] shadow-xs transition active:scale-95"
                  >
                    <span>तुरंत लोन लें (Get Now)</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Right Gold Money Graphic */}
              <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-white/15 border border-white/20 backdrop-blur-xs flex-shrink-0 text-center">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-900 flex items-center justify-center shadow-xs text-xl font-black">
                  💰
                </div>
                <span className="text-[9px] font-bold text-amber-200 mt-1">DFI सुरक्षा</span>
              </div>
            </div>
          </div>

          {/* 2. 4-Grid Quick Action Tiles */}
          <div className="grid grid-cols-4 gap-2 text-center py-0.5">
            {/* 1. Bank Balance / मासिक बचत */}
            <button
              onClick={() => {
                setActiveTab("my_fund");
                router.replace("/dashboard?tab=my_fund", { scroll: false });
              }}
              className="flex flex-col items-center justify-start group active:scale-95 transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center shadow-2xs transition">
                <Building className="w-5 h-5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-slate-800 mt-1.5 leading-tight">
                मासिक बचत
              </span>
              <span className="text-[9px] font-semibold text-blue-600">
                ₹{monthlyDepositAmount}
              </span>
            </button>

            {/* 2. Health Insurance / आकस्मिक लोन */}
            <button
              onClick={() => {
                setActiveTab("loan");
                router.replace("/dashboard?tab=loan", { scroll: false });
              }}
              className="flex flex-col items-center justify-start group active:scale-95 transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 group-hover:bg-rose-100 text-rose-600 flex items-center justify-center shadow-2xs transition">
                <DollarSign className="w-5 h-5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-slate-800 mt-1.5 leading-tight">
                आकस्मिक लोन
              </span>
              <span className="text-[9px] font-semibold text-rose-600">
                90% तुरंत
              </span>
            </button>

            {/* 3. Refer & Earn / पारदर्शिता डायरेक्टरी */}
            <button
              onClick={() => {
                setActiveTab("transparency");
                router.replace("/dashboard?tab=transparency", { scroll: false });
              }}
              className="flex flex-col items-center justify-start group active:scale-95 transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 group-hover:bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-2xs transition">
                <Users className="w-5 h-5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-slate-800 mt-1.5 leading-tight">
                पारदर्शिता
              </span>
              <span className="text-[9px] font-semibold text-emerald-600">
                कम्युनिटी
              </span>
            </button>

            {/* 4. 24*7 Support / हेल्पलाइन */}
            <a
              href="https://wa.me/919140052000?text=नमस्ते%20DFI%20इमरजेंसी%20हेल्पलाइन"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-start group active:scale-95 transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-50 group-hover:bg-amber-100 text-amber-600 flex items-center justify-center shadow-2xs transition">
                <Phone className="w-5 h-5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-slate-800 mt-1.5 leading-tight">
                24*7 सहायता
              </span>
              <span className="text-[9px] font-semibold text-amber-600">
                हेल्पलाइन
              </span>
            </a>
          </div>

          {/* 3. Social Proof Feed: "Yesterday's loan disbursement" */}
          <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  Yesterday's loan disbursement
                </h2>
                <p className="text-[9px] text-slate-400">
                  100% पारदर्शी एवं सुरक्षित समुदाय फंड
                </p>
              </div>
              <button
                onClick={() => {
                  setActiveTab("transparency");
                  router.replace("/dashboard?tab=transparency", { scroll: false });
                }}
                className="text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
              >
                <span>सभी देखें</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Horizontal Carousel of Activity Cards */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {displayFeed.map((item, idx) => (
                <div
                  key={idx}
                  className="w-28 flex-shrink-0 p-2 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col items-center text-center space-y-1"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-white border border-slate-200 shadow-2xs flex items-center justify-center font-bold text-blue-600 text-xs">
                    {item.photo ? (
                      <img src={item.photo} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      item.name.charAt(0)
                    )}
                  </div>
                  <div className="text-[10px] font-bold text-slate-800 truncate w-full">
                    {item.name}
                  </div>
                  <div className="text-xs font-black text-slate-900">
                    ₹{item.amount.toLocaleString("en-IN")}
                  </div>
                  <span className="text-[8px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {/* Summary Cards (Standard App Size) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Card 1: Monthly Deposit Window */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                  मासिक निर्धारित अंशदान
                </span>
                <span className={`px-2 py-0.2 rounded-full text-[9px] font-bold ${
                  ((currentDay >= 1 && currentDay <= 10) || Boolean(systemSettings?.allow_deposit_after_10th))
                    ? "bg-white/20 text-white"
                    : "bg-rose-500 text-white"
                }`}>
                  {currentDay >= 1 && currentDay <= 10
                    ? "1-10 तारीख (सक्रिय)"
                    : systemSettings?.allow_deposit_after_10th
                    ? "एडमिन अनुमति द्वारा सक्रिय"
                    : "अवधि समाप्त (10 के बाद बंद)"}
                </span>
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-black">₹{monthlyDepositAmount}</h3>
                <p className="text-[10px] text-blue-100 mt-0.5">
                  प्रति माह Direct UPI द्वारा देय{" "}
                  {platformFee > 0
                    ? `(+₹${platformFee} शुल्क = ₹${totalPayableAmount})`
                    : "(शुल्क मुफ़्त - ₹0)"}
                </p>
              </div>

              {((currentDay >= 1 && currentDay <= 10) || Boolean(systemSettings?.allow_deposit_after_10th)) ? (
                <div className="space-y-1">
                  <Link
                    href="/pay?tab=deposit"
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white text-blue-700 font-bold text-xs hover:bg-blue-50 transition shadow-xs active-press"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>₹{totalPayableAmount} जमा करें (ऑनलाइन गेटवे)</span>
                  </Link>
                  {currentDay > 10 && systemSettings?.allow_deposit_after_10th && (
                    <p className="text-[9px] text-emerald-200 font-bold text-center">
                      ★ एडमिन विशेष अनुमति द्वारा 10 के बाद भी सक्रिय
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-2 rounded-xl bg-black/20 border border-white/10 space-y-0.5 text-center">
                  <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-amber-200">
                    <Lock className="w-3 h-3" />
                    <span>जमा अवधि समाप्त (1-10 तारीख)</span>
                  </div>
                  <p className="text-[10px] text-blue-100 leading-snug">
                    आज {currentDay} तारीख है। एडमिन अनुमति पर ही खुलेगा।
                  </p>
                </div>
              )}
            </div>

            {/* Card 2: My Total Deposited */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                मेरी कुल जमा राशि
              </span>
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">₹{myTotalDeposited}</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  कुल सफल अंशदान: {myContributions.length} महीने
                </p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                <span>लोन पात्रता: ₹{maxLoanEligible} (कम्युनिटी फंड तक)</span>
              </div>
            </div>

            {/* Card 3: Community Total Pool */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                ग्रुप कुल जमा फंड (Community Pool)
              </span>
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-emerald-600">₹{communityPoolTotal}</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">सभी सदस्यों द्वारा कुल जमा राशि</p>
              </div>
              <div className="text-[10px] text-slate-500">
                सुरक्षित एवं पारदर्शी बचत • 100% सदस्यों के लिए उपलब्ध
              </div>
            </div>
          </div>

          {depositMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-bold ${
                depositMsg.type === "success"
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border border-rose-200 text-rose-800"
              }`}
            >
              {depositMsg.text}
            </div>
          )}

          {/* Deposit History (Compact App View) */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
              मेरा जमा इतिहास (My Deposit History)
            </h3>
            {myContributions.length === 0 ? (
              <div className="py-5 text-center text-slate-400 text-[11px]">
                आपने अभी तक कोई अंशदान जमा नहीं किया है। ऊपर दिए गए बटन से अपना पहला मासिक अंशदान (₹{totalPayableAmount}) जमा करें।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-bold text-[10px]">
                      <th className="py-2 px-2.5">तारीख</th>
                      <th className="py-2 px-2.5">माह</th>
                      <th className="py-2 px-2.5">जमा राशि</th>
                      <th className="py-2 px-2.5">स्क्रीनशॉट</th>
                      <th className="py-2 px-2.5">स्थिति</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myContributions.map((c) => (
                      <tr key={c._id}>
                        <td className="py-2 px-2.5 font-medium text-slate-700 whitespace-nowrap">
                          {new Date(c.paid_at || c.submitted_at || Date.now()).toLocaleDateString("hi-IN")}
                        </td>
                        <td className="py-2 px-2.5 font-bold text-slate-800">{c.month}</td>
                        <td className="py-2 px-2.5 font-black text-emerald-600">
                          ₹{c.amount}
                        </td>
                        <td className="py-2 px-2.5">
                          {c.payment_screenshot ? (
                            <button
                              onClick={() => setPreviewScreenshot(c.payment_screenshot!)}
                              className="text-[10px] text-blue-600 font-bold hover:underline"
                            >
                              प्रमाण देखें
                            </button>
                          ) : (
                            <span className="text-slate-400 font-mono text-[10px]">—</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5">
                          {c.status === "paid" ? (
                            <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold whitespace-nowrap">
                              सफल {c.auto_approved ? "• 24h" : ""}
                            </span>
                          ) : c.status === "pending" ? (
                            <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold whitespace-nowrap animate-pulse">
                              ⏳ सत्यापनाधीन
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-800 text-[9px] font-bold whitespace-nowrap">
                              अस्वीकृत
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: LOAN APPLICATION & REPAYMENT (Standard App View)   */}
      {/* ======================================================== */}
      {activeTab === "loan" && (
        <div className="space-y-3 animate-fade-in">
          {/* Active Loan Status Card */}
          {activeLoan ? (() => {
            const calc = calculateLoanDetails(activeLoan);
            const dueNow = calc.planType === "installment"
              ? (calc.nextEmiAmount || calc.monthlyEmi || calc.remainingBalance)
              : calc.remainingBalance;

            return (
              <div className="p-3 sm:p-3.5 rounded-2xl bg-white border border-indigo-400 shadow-xs space-y-2.5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.2 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold uppercase tracking-wider">
                        {activeLoan.status === "disbursed" ? "सक्रिय लोन" : "आवेदन लंबित"}
                      </span>
                      <span className="px-2 py-0.2 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                        {calc.planType === "installment"
                          ? `मासिक किश्त (${calc.totalInstallments} माह • 2% p.m.)`
                          : "एकमुश्त (1 माह में 0% ब्याज)"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">ID: {activeLoan._id?.slice(-6)}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 mt-1">
                      ₹{activeLoan.requested_amount} का लोन रिकॉर्ड
                    </h3>
                  </div>

                  {activeLoan.status === "disbursed" && (
                    <div>
                      {activeLoan.repayment_status === "pending_approval" ? (
                        <div className="p-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                          <span>चुकता समीक्षाधीन (24h में स्वतः स्वीकृत)</span>
                        </div>
                      ) : ((currentDay <= 15) || Boolean(systemSettings?.allow_loan_repay_after_15th)) ? (
                        <div className="flex flex-col items-end gap-1">
                          <Link
                            href="/pay?tab=loan_repay"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition active-press"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>लोन चुकता करें (Pay ₹{dueNow})</span>
                          </Link>
                          {currentDay > 15 && systemSettings?.allow_loan_repay_after_15th && (
                            <span className="text-[9px] text-emerald-600 font-bold">
                              ★ एडमिन विशेष अनुमति द्वारा 15 के बाद भी सक्रिय
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] space-y-0.5 max-w-sm">
                          <div className="flex items-center gap-1 font-bold text-amber-800">
                            <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>लोन चुकता तारीख समाप्त (15 तारीख)</span>
                          </div>
                          <p className="text-[10px] text-slate-600 leading-snug">
                            आज {currentDay} तारीख है। एडमिन अनुमति पर ही खुलेगा।
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeLoan.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleCancelLoanApplication(activeLoan._id)}
                      disabled={cancellingLoan}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 shadow-xs"
                      title="लोन आवेदन रद्द करें"
                    >
                      <X className="w-3.5 h-3.5 text-rose-600" />
                      <span>{cancellingLoan ? "रद्द हो रहा है..." : "आवेदन रद्द करें (Cancel)"}</span>
                    </button>
                  )}
                </div>

                {/* Pending Loan Notification Banner for Member */}
                {activeLoan.status === "pending" && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div className="flex items-start sm:items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0 animate-pulse" />
                      <div>
                        <span className="font-bold text-slate-900 block">लोन आवेदन एडमिन समीक्षा के लिए लंबित है</span>
                        <span className="text-[11px] text-slate-600">
                          स्वीकृति के बाद राशि आपके खाते में भेजी जाएगी। यदि राशि या किश्त बदलनी हो, तो आप आवेदन रद्द करके पुनः नया आवेदन कर सकते हैं।
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelLoanApplication(activeLoan._id)}
                      disabled={cancellingLoan}
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition active:scale-95 shadow-xs flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{cancellingLoan ? "रद्द हो रहा है..." : "आवेदन रद्द करें"}</span>
                    </button>
                  </div>
                )}

                {/* Grace Period or Installment Banner */}
                {activeLoan.status === "disbursed" && (
                  calc.planType === "installment" ? (
                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex justify-between items-center">
                      <span className="font-medium text-[11px]">
                        किश्त प्रगति: <b>{calc.installmentsPaid} / {calc.totalInstallments} माह पूर्ण</b> ({calc.installmentsRemaining} किश्त शेष)
                      </span>
                      <span className="font-bold text-blue-700 text-xs">
                        EMI: ₹{calc.monthlyEmi} / माह
                      </span>
                    </div>
                  ) : calc.isGracePeriod ? (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="font-semibold text-[11px]">
                        🎉 <b>0% ब्याज छूट लागू:</b> 1 माह (30 दिन) के भीतर पूरा भुगतान करने पर कोई ब्याज नहीं लगेगा!
                      </span>
                    </div>
                  ) : null
                )}

                {/* Rejection Alert if Admin rejected repayment */}
                {activeLoan.status === "disbursed" && activeLoan.repayment_status === "rejected" && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2 shadow-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">⚠️ पिछला लोन अदायगी स्क्रीनशॉट एडमिन द्वारा अस्वीकृत हुआ था</p>
                      {activeLoan.repayment_note && (
                        <p className="text-[11px] text-rose-700 mt-0.5">
                          <b>कारण:</b> {activeLoan.repayment_note}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Loan Breakdown Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[9px]">आवेदन राशि:</span>
                    <span className="font-black text-slate-800 text-xs">
                      ₹{activeLoan.requested_amount}
                    </span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[9px]">5% शुल्क:</span>
                    <span className="font-bold text-rose-600 text-xs">
                      -₹{activeLoan.processing_fee_amount}
                    </span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[9px]">प्राप्त (95%):</span>
                    <span className="font-black text-emerald-700 text-xs">
                      ₹{activeLoan.disbursed_amount}
                    </span>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-400 block text-[9px]">शेष बकाया:</span>
                    <span className="font-black text-emerald-600 text-xs">
                      ₹{calc.remainingBalance}
                    </span>
                  </div>
                </div>

                {/* Screenshot Proof by Admin */}
                {activeLoan.payment_screenshot && (
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-blue-900 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-blue-600" />
                        <span>एडमिन डिस्बर्सल प्रमाण (UTR: {activeLoan.transaction_utr || "—"})</span>
                      </span>
                      <button
                        onClick={() => setPreviewScreenshot(activeLoan.payment_screenshot)}
                        className="text-[10px] font-bold text-blue-700 hover:underline flex items-center gap-0.5"
                      >
                        <Eye className="w-3 h-3" />
                        <span>बड़ा देखें</span>
                      </button>
                    </div>
                    <img
                      src={activeLoan.payment_screenshot}
                      alt="Payment Proof"
                      className="max-h-40 rounded-lg border border-blue-200 object-contain bg-white cursor-pointer"
                      onClick={() => setPreviewScreenshot(activeLoan.payment_screenshot)}
                    />
                  </div>
                )}

                {/* Official Documents Download Bar */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 flex-wrap">
                  <a
                    href={`/api/loans/document?loan_id=${activeLoan._id}&type=sanction`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 shadow-2xs transition active:scale-95"
                    title="आधिकारिक लोन स्वीकृति एवं अनुबंध पत्र डाउनलोड करें"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>📄 लोन स्वीकृति पत्र (PDF)</span>
                  </a>

                  {activeLoan.status === "repaid" && (
                    <a
                      href={`/api/loans/document?loan_id=${activeLoan._id}&type=noc`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 shadow-2xs transition active:scale-95"
                      title="आधिकारिक लोन चुकता / बेबाकी प्रमाण पत्र (NOC) डाउनलोड करें"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>🏆 लोन बेबाकी प्रमाण पत्र (NOC)</span>
                    </a>
                  )}
                </div>

                {/* Interactive Installment Passbook & Payment Ledger */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>मासिक किश्त पासबुक (EMI Ledger)</span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {calc.planType === "installment" ? `${calc.totalInstallments} माह प्लान` : "एकमुश्त"}
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-50/50">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-500 font-bold text-[10px]">
                          <th className="py-2 px-2.5">किश्त</th>
                          <th className="py-2 px-2.5">देय तिथि</th>
                          <th className="py-2 px-2.5">किश्त राशि</th>
                          <th className="py-2 px-2.5">स्थिति</th>
                          <th className="py-2 px-2.5">जमा विवरण</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/60 bg-white">
                        {generateInstallmentSchedule(activeLoan).map((item) => (
                          <tr key={item.installmentNumber} className={item.status === "due" ? "bg-blue-50/40" : ""}>
                            <td className="py-2 px-2.5 font-bold text-slate-800">
                              #{item.installmentNumber}
                            </td>
                            <td className="py-2 px-2.5 font-medium text-slate-700 whitespace-nowrap">
                              {item.dueDate}
                            </td>
                            <td className="py-2 px-2.5 font-black text-blue-700">
                              ₹{item.amount}
                            </td>
                            <td className="py-2 px-2.5 whitespace-nowrap">
                              {item.status === "paid" ? (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>जमा (Paid)</span>
                                </span>
                              ) : item.status === "due" ? (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold animate-pulse">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  <span>चालू किश्त</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">
                                  <span>आगामी</span>
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 text-[10px] text-slate-500 whitespace-nowrap">
                              {item.status === "paid" ? (
                                <div>
                                  <span className="font-semibold text-emerald-700 block">
                                    {item.paidDate || "सत्यापित"}
                                  </span>
                                  <span className="text-[9px] text-slate-400">
                                    {item.paymentMode === "gateway" ? "ऑनलाइन गेटवे" : item.paymentMode === "cash" ? "नकद प्राप्त" : "डायरेक्ट UPI"}
                                  </span>
                                </div>
                              ) : item.status === "due" ? (
                                <Link
                                  href="/pay?tab=loan_repay"
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-700 transition"
                                >
                                  <span>⚡ पे करें</span>
                                </Link>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })() : (
            /* Loan Application Form */
            <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs space-y-3">
              <div>
                <h3 className="text-xs sm:text-sm font-black text-slate-900">लोन के लिए आवेदन करें</h3>
                <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                  आपकी कुल जमा राशि ₹{myTotalDeposited} है एवं कुल कम्युनिटी फंड ₹{communityPoolTotal} है। आप अधिकतम <b>कम्युनिटी फंड (₹{maxLoanEligible})</b> तक लोन ले सकते हैं।
                </p>
              </div>

              {loanMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-bold ${
                    loanMsg.type === "success"
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border border-rose-200 text-rose-800"
                  }`}
                >
                  {loanMsg.text}
                </div>
              )}

              {/* Terms alert */}
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[10px] space-y-0.5 font-medium">
                <p className="font-bold flex items-center gap-1 text-slate-800">
                  <AlertCircle className="w-3 h-3 text-amber-700 shrink-0" />
                  <span>लोन नियम एवं सुलभ वापसी विकल्प:</span>
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-slate-700 text-[9px]">
                  <li><b>विकल्प 1: मासिक किश्त (EMI):</b> 2 से 6 माह में 2% प्रतिमाह की समान किश्तों में चुकाएं (प्री-क्लोजर पर ब्याज छूट)।</li>
                  <li><b>विकल्प 2: एकमुश्त (One-time):</b> 1 माह (30 दिन) के अंदर पूरा पैसा लौटाने पर <b>0% ब्याज (फ्री)</b>। 1 माह बाद 1% प्रतिमाह।</li>
                  <li>लोन स्वीकृति पर <b>5% संस्था शुल्क</b> कटेगा, और <b>95% राशि</b> सीधे आपके UPI/खाते में भेजी जाएगी।</li>
                </ul>
              </div>

              <form onSubmit={handleApplyLoan} className="space-y-3">
                {/* 1. Loan Amount */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                      आवश्यक लोन राशि (₹) *
                    </label>
                    {maxLoanEligible > 0 && (
                      <button
                        type="button"
                        onClick={() => setLoanAmountInput(String(maxLoanEligible))}
                        className="text-[9px] font-bold text-blue-600 hover:underline"
                      >
                        अधिकतम (₹{maxLoanEligible}) चुनें
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    max={maxLoanEligible}
                    min={10}
                    value={loanAmountInput}
                    onChange={(e) => setLoanAmountInput(e.target.value)}
                    placeholder={`उदा. ${maxLoanEligible > 0 ? maxLoanEligible : 500}`}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-black font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                  />
                </div>

                {/* 2. Repayment Plan Selector: Installment vs One-time */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                    लोन वापसी का प्रकार (Repayment Plan) *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLoanPlanType("installment")}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        loanPlanType === "installment"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs ring-1 ring-emerald-500"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-bold text-xs text-slate-900">1. मासिक किश्त (EMI)</span>
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800">
                          2% प्रति माह
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        2 से 6 माह में आसान किश्तों में चुकाएं। समय पूर्व चुकता करने पर ब्याज छूट।
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setLoanPlanType("onetime")}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        loanPlanType === "onetime"
                          ? "bg-blue-50 border-blue-500 text-blue-950 shadow-xs ring-1 ring-blue-500"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-bold text-xs text-slate-900">2. एकमुश्त वापसी</span>
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-blue-100 text-blue-800">
                          1 माह में 0% ब्याज
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        1 माह (30 दिन) में पूरा पैसा लौटाने पर ₹0 ब्याज। 1 माह बाद 1% p.m.
                      </p>
                    </button>
                  </div>
                </div>

                {/* 3. Installment Months Selector (2, 3, 4, 5, 6 months) */}
                {loanPlanType === "installment" && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-emerald-200 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-700">
                        किश्त अवधि चुनें (Tenure):
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">
                        {loanInstallmentMonths} महीने की किश्त
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[2, 3, 4, 5, 6].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setLoanInstallmentMonths(m)}
                          className={`py-2 px-1 rounded-xl text-xs font-black transition border text-center ${
                            loanInstallmentMonths === m
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {m} माह
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Live Breakdown Preview */}
                {Number(loanAmountInput) > 0 && (() => {
                  const reqNum = Number(loanAmountInput);
                  const processingFee = Math.round(reqNum * 0.05);
                  const netDisbursed = Math.max(0, reqNum - processingFee);
                  const isInstallment = loanPlanType === "installment";
                  const totalInterest = isInstallment ? Math.round(reqNum * 0.02 * loanInstallmentMonths) : 0;
                  const totalPayable = reqNum + totalInterest;
                  const monthlyEmi = isInstallment ? Math.round(totalPayable / loanInstallmentMonths) : totalPayable;

                  return (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-500">कुल आवेदन राशि:</span>
                        <span className="font-bold text-slate-800 font-mono">₹{reqNum}</span>
                      </div>
                      <div className="flex justify-between text-rose-600">
                        <span>5% प्रोसेसिंग शुल्क (कटौती):</span>
                        <span className="font-bold font-mono">-₹{processingFee}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-200 text-emerald-700 font-bold">
                        <span>आपके UPI/खाते में भेजी जाने वाली राशि (95%):</span>
                        <span className="font-black text-sm font-mono">₹{netDisbursed}</span>
                      </div>

                      {isInstallment ? (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1 text-[11px] text-emerald-950">
                          <div className="flex justify-between">
                            <span className="text-slate-600">कुल ब्याज (2% x {loanInstallmentMonths} माह):</span>
                            <span className="font-bold text-amber-700 font-mono">₹{totalInterest}</span>
                          </div>
                          <div className="flex justify-between font-bold">
                            <span className="text-slate-800">कुल देय राशि:</span>
                            <span className="font-mono text-slate-900">₹{totalPayable}</span>
                          </div>
                          <div className="flex justify-between pt-1 border-t border-emerald-200/80 font-black text-xs text-emerald-800">
                            <span>मासिक किश्त (EMI):</span>
                            <span className="font-mono text-sm text-emerald-700">₹{monthlyEmi} / माह ({loanInstallmentMonths} किश्तें)</span>
                          </div>
                          <p className="text-[10px] text-slate-500 pt-0.5">
                            ★ प्री-क्लोज सुविधा: किसी भी माह पूरा बकाया देकर खाता बंद करने पर केवल उसी माह तक का ब्याज लगेगा।
                          </p>
                        </div>
                      ) : (
                        <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 space-y-1 text-[11px] text-blue-950">
                          <div className="flex justify-between font-bold">
                            <span>1 माह (30 दिन) में वापसी राशि:</span>
                            <span className="text-emerald-700 font-mono text-xs">₹{reqNum} (0% ब्याज छूट)</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            * 1 माह पूरा होने के बाद 1% प्रतिमाह ब्याज देय होगा।
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 5. Reason Input */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    लोन का कारण (Reason) *
                  </label>
                  <input
                    type="text"
                    required
                    value={loanReasonInput}
                    onChange={(e) => setLoanReasonInput(e.target.value)}
                    placeholder="उदा. आपातकालीन चिकित्सा, घरेलू आवश्यकता"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingLoan || maxLoanEligible <= 0}
                  className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition disabled:opacity-50"
                >
                  {submittingLoan ? "आवेदन भेजा जा रहा है..." : "लोन आवेदन सबमिट करें (Apply Loan)"}
                </button>
              </form>
            </div>
          )}

          {/* Past Loans History */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-black text-slate-900 text-base">मेरे पूर्व लोन (Past Loans)</h3>
            {myLoans.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                कोई पिछला लोन रिकॉर्ड नहीं है।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-bold text-[11px]">
                      <th className="py-2.5 px-4">आवेदन तारीख</th>
                      <th className="py-2.5 px-4">आवेदन राशि</th>
                      <th className="py-2.5 px-4">प्राप्त राशि (95%)</th>
                      <th className="py-2.5 px-4">स्थिति</th>
                      <th className="py-2.5 px-4">स्क्रीनशॉट प्रूफ</th>
                      <th className="py-2.5 px-4">सर्टिफिकेट (PDF)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myLoans.map((l) => (
                      <tr key={l._id}>
                        <td className="py-2.5 px-4 font-semibold text-slate-700">
                          {new Date(l.requested_at).toLocaleDateString("hi-IN")}
                        </td>
                        <td className="py-2.5 px-4 font-black text-slate-800">
                          ₹{l.requested_amount}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-emerald-600">
                          ₹{l.disbursed_amount}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              l.status === "repaid"
                                ? "bg-emerald-100 text-emerald-800"
                                : l.status === "disbursed"
                                ? "bg-blue-100 text-blue-800"
                                : l.status === "pending"
                                ? "bg-amber-100 text-amber-800"
                                : l.status === "cancelled"
                                ? "bg-slate-100 text-slate-700"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {l.status === "repaid"
                              ? "चुकता (Repaid)"
                              : l.status === "disbursed"
                              ? "चालू (Active)"
                              : l.status === "pending"
                              ? "लंबित (Pending)"
                              : l.status === "cancelled"
                              ? "रद्द (Cancelled)"
                              : "अस्वीकृत (Rejected)"}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          {l.payment_screenshot ? (
                            <button
                              onClick={() => setPreviewScreenshot(l.payment_screenshot!)}
                              className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>देखें</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-1 flex-wrap">
                            {(l.status === "disbursed" || l.status === "repaid") && (
                              <a
                                href={`/api/loans/document?loan_id=${l._id}&type=sanction`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[10px] font-bold"
                                title="लोन स्वीकृति पत्र डाउनलोड करें"
                              >
                                <FileText className="w-3 h-3 text-blue-600" />
                                <span>स्वीकृति</span>
                              </a>
                            )}
                            {l.status === "repaid" && (
                              <a
                                href={`/api/loans/document?loan_id=${l._id}&type=noc`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-bold"
                                title="लोन बेबाकी प्रमाण पत्र (NOC) डाउनलोड करें"
                              >
                                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                <span>NOC</span>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: MY PROFILE & KYC (Dedicated Standalone Screen)     */}
      {/* ======================================================== */}
      {activeTab === "my_profile" && (
        <div className="space-y-3 animate-fade-in">
          {/* Main User Card with Large Circular Photo or Letter Avatar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs text-center space-y-3 relative overflow-hidden">
            {/* Top decorative gradient glow */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 opacity-90" />

            {/* Avatar Circle */}
            <div className="relative pt-6 flex justify-center">
              <div className="relative">
                {member?.photo ? (
                  <img
                    src={member.photo}
                    alt={member.name}
                    className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-3xl flex items-center justify-center border-4 border-white shadow-md">
                    {member?.name ? member.name.charAt(0).toUpperCase() : "M"}
                  </div>
                )}
                <span
                  className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full shadow-xs"
                  title="सक्रिय सदस्य"
                />
              </div>
            </div>

            {/* Name & Credentials */}
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {member?.name || "सदस्य"}
              </h2>
              <p className="text-xs text-slate-500 font-mono font-medium">
                +91 {member?.mobile}
              </p>
              {member?.email && (
                <p className="text-[11px] text-slate-400 font-mono">
                  {member?.email}
                </p>
              )}
            </div>

            {/* DFI Security Badge */}
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>DFI प्रमाणित सदस्य • ID: {member?._id?.slice(-6)}</span>
              </span>
            </div>

            {/* Financial Overview Chips */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block">कुल जमा बचत</span>
                <span className="text-sm font-black text-emerald-600">
                  ₹{myTotalDeposited.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 block">आपातकालीन लोन पात्रता</span>
                <span className="text-sm font-black text-blue-600">
                  ₹{maxLoanEligible.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* KYC Documents Section */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="text-xs font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>सत्यापित पहचान दस्तावेज (KYC Documents)</span>
            </h3>

            {/* Aadhaar Details */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-600 block text-[10px]">
                  आधार कार्ड (Aadhaar Card)
                </span>
                <span className="font-mono font-bold text-slate-900 text-xs">
                  {member?.aadhaar_number ? `XXXX-XXXX-${member.aadhaar_number.slice(-4)}` : "दर्ज नहीं"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                  सत्यापित
                </span>
                {member?.aadhaar_file && (
                  <a
                    href={member.aadhaar_file}
                    download={member.aadhaar_file_name || "Aadhaar.pdf"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>देखें</span>
                  </a>
                )}
              </div>
            </div>

            {/* PAN Details */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-600 block text-[10px]">
                  पैन कार्ड (PAN Card)
                </span>
                <span className="font-mono font-bold text-slate-900 text-xs">
                  {member?.pan_number || "दर्ज नहीं"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                  सत्यापित
                </span>
                {member?.pan_file && (
                  <a
                    href={member.pan_file}
                    download={member.pan_file_name || "PAN.pdf"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>देखें</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Payment & Bank Details */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2">
            <h3 className="text-xs font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-blue-600" />
              <span>पंजीकृत बैंक व डिजिटल भुगतान विवरण</span>
            </h3>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] block">UPI ID</span>
                <span className="font-bold text-slate-800 text-xs truncate block">{member?.upi_id || "—"}</span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] block">PhonePe/GPay</span>
                <span className="font-bold text-slate-800 font-mono text-xs truncate block">
                  {member?.wallet_number || "—"}
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] block">खाता संख्या</span>
                <span className="font-bold text-slate-800 font-mono text-xs truncate block">
                  {member?.account_number || "—"}
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[9px] block">IFSC ({member?.bank_name || "Bank"})</span>
                <span className="font-bold text-slate-800 font-mono uppercase text-xs truncate block">
                  {member?.ifsc || "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Help & Support (Reference Image Slide 3 Style) */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-1">
              Help & Support (सहायता)
            </span>

            <a
              href="https://wa.me/919140052000?text=नमस्ते%20DFI%20हेल्पलाइन%20सहायता"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition active:scale-98 group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-800 block">24*7 हेल्पलाइन व व्हाट्सएप</span>
                  <span className="text-[10px] text-slate-400 block">+91 91400 52000</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </a>

            <a
              href="mailto:help@bbccfund.org"
              className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition active:scale-98 group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-800 block">ईमेल सहायता</span>
                  <span className="text-[10px] text-slate-400 block">help@bbccfund.org</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </a>

            <Link
              href="/rules"
              className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition active:scale-98 group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-800 block">DFI नियम एवं शर्तें</span>
                  <span className="text-[10px] text-slate-400 block">100% सुरक्षित एवं पारदर्शी नियम</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </Link>

            <button
              onClick={() => {
                if (typeof window !== "undefined" && navigator.share) {
                  navigator.share({
                    title: "DFI - Digital Fund India",
                    text: "DFI सुरक्षित समुदाय फंड एवं आकस्मिक लोन ऐप से जुड़ें।",
                    url: window.location.origin,
                  }).catch(() => {});
                } else if (typeof window !== "undefined") {
                  navigator.clipboard.writeText(window.location.origin);
                  alert("ऐप लिंक कॉपी कर लिया गया है!");
                }
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition active:scale-98 group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Share2 className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-800 block">शेयर ऐप (Share App)</span>
                  <span className="text-[10px] text-slate-400 block">दोस्तों व परिवार के साथ साझा करें</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>
          </div>

          {/* Red Logout Button */}
          <div className="pt-1">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs transition active:scale-95 shadow-2xs"
            >
              <LogOut className="w-4 h-4" />
              <span>लॉगआउट करें (Log out)</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: TRANSPARENCY & COMMUNITY (Standard App View)       */}
      {/* ======================================================== */}
      {activeTab === "transparency" && (
        <div className="space-y-3 animate-fade-in">
          {/* Section 1: All Group Members Directory */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                DFI सदस्य डायरेक्टरी ({allMembers.length} सक्रिय सदस्य)
              </h3>
              <p className="text-[10px] text-slate-500">ग्रुप के सभी सक्रिय सदस्यों की सार्वजनिक सूची</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allMembers.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  {m.photo ? (
                    <img
                      src={m.photo}
                      alt={m.name}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {m.name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs truncate">{m.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">📞 {m.mobile}</p>
                    {m.upi_id && (
                      <p className="text-[9px] text-emerald-700 truncate">UPI: {m.upi_id}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: All Contributions Transparency */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                समूह जमा इतिहास (Community Contributions)
              </h3>
              <p className="text-[10px] text-slate-500">
                कुल कम्युनिटी फंड: ₹{communityPoolTotal}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase font-bold text-[10px]">
                    <th className="py-2 px-2.5">सदस्य</th>
                    <th className="py-2 px-2.5">तारीख</th>
                    <th className="py-2 px-2.5">माह</th>
                    <th className="py-2 px-2.5">राशि</th>
                    <th className="py-2 px-2.5">प्रमाण</th>
                    <th className="py-2 px-2.5">स्थिति</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contributions.map((c) => (
                    <tr key={c._id}>
                      <td className="py-2 px-2.5 font-bold text-slate-900 whitespace-nowrap">{c.member_name}</td>
                      <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap">
                        {new Date(c.paid_at || c.submitted_at || Date.now()).toLocaleDateString("hi-IN")}
                      </td>
                      <td className="py-2 px-2.5 font-semibold text-slate-800">{c.month}</td>
                      <td className="py-2 px-2.5 font-black text-emerald-600">₹{c.amount}</td>
                      <td className="py-2 px-2.5">
                        {c.payment_screenshot ? (
                          <button
                            onClick={() => setPreviewScreenshot(c.payment_screenshot!)}
                            className="text-[10px] text-blue-600 font-bold hover:underline"
                          >
                            देखें
                          </button>
                        ) : (
                          <span className="text-slate-400 font-mono text-[10px]">—</span>
                        )}
                      </td>
                      <td className="py-2 px-2.5">
                        {c.status === "paid" ? (
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold whitespace-nowrap">
                            स्वीकृत {c.auto_approved ? "(24h)" : ""}
                          </span>
                        ) : c.status === "pending" ? (
                          <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold whitespace-nowrap animate-pulse">
                            सत्यापनाधीन
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-800 text-[9px] font-bold whitespace-nowrap">
                            अस्वीकृत
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: All Loans Transparency & Screenshots */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs space-y-2.5">
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                समूह लोन इतिहास एवं पेमेंट प्रमाण
              </h3>
              <p className="text-[10px] text-slate-500">
                किस सदस्य ने कितना लोन लिया और एडमिन भुगतान प्रमाण
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase font-bold text-[10px]">
                    <th className="py-2 px-2.5">सदस्य</th>
                    <th className="py-2 px-2.5">लोन राशि</th>
                    <th className="py-2 px-2.5">प्राप्त (90%)</th>
                    <th className="py-2 px-2.5">तारीख</th>
                    <th className="py-2 px-2.5">स्थिति</th>
                    <th className="py-2 px-2.5">प्रमाण</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allLoans.map((l) => (
                    <tr key={l._id}>
                      <td className="py-2 px-2.5 font-bold text-slate-900 whitespace-nowrap">{l.member_name}</td>
                      <td className="py-2 px-2.5 font-bold text-slate-800">₹{l.requested_amount}</td>
                      <td className="py-2 px-2.5 font-black text-emerald-600">₹{l.disbursed_amount}</td>
                      <td className="py-2 px-2.5 text-slate-500 whitespace-nowrap">
                        {l.disbursed_at
                          ? new Date(l.disbursed_at).toLocaleDateString("hi-IN")
                          : "लंबित"}
                      </td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold whitespace-nowrap ${
                            l.status === "repaid"
                              ? "bg-emerald-100 text-emerald-800"
                              : l.status === "disbursed"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {l.status === "repaid"
                            ? "चुकता"
                            : l.status === "disbursed"
                            ? "सक्रिय"
                            : "लंबित"}
                        </span>
                      </td>
                      <td className="py-2 px-2.5">
                        {l.payment_screenshot ? (
                          <button
                            onClick={() => setPreviewScreenshot(l.payment_screenshot!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition text-[10px]"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>देखें</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 font-mono text-[10px]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}



      {/* Screenshot Zoom Modal */}
      {previewScreenshot && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-scale-in glass-panel">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">
                एडमिन द्वारा लोन भुगतान स्क्रीनशॉट प्रमाण
              </h4>
              <button
                onClick={() => setPreviewScreenshot(null)}
                className="text-xs text-slate-500 font-bold hover:underline"
              >
                बंद करें ✕
              </button>
            </div>
            <img
              src={previewScreenshot}
              alt="Payment Screenshot"
              className="max-h-[70vh] w-full object-contain rounded-2xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function MemberDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-600">डैशबोर्ड लोड हो रहा है...</p>
          </div>
        </div>
      }
    >
      <MemberDashboardContent />
    </Suspense>
  );
}
