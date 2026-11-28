"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Calendar,
  CreditCard,
  UserCheck,
  ChevronDown,
} from "lucide-react";

interface PublicMember {
  _id: string;
  name: string;
  mobile: string;
  aadhaar_last4: string;
}

interface LoanForRepay {
  loan_id: string;
  member_id: string;
  member_name: string;
  requested_amount: number;
  disbursed_amount: number;
  interest: number;
  total_payable: number;
  remaining_balance?: number;
  months: number;
  plan_type?: "onetime" | "installment";
  is_grace_period?: boolean;
  monthly_emi?: number;
  installment_months?: number;
  installments_paid?: number;
  installments_remaining?: number;
  next_emi_amount?: number;
  foreclosure_amount?: number;
  foreclosure_interest_saved?: number;
  repayment_status: string;
  repayment_screenshot?: string;
  repayment_note?: string;
}

interface PayPageData {
  current_month: string;
  current_day: number;
  is_deposit_allowed: boolean;
  is_repay_allowed: boolean;
  phonepe_configured?: boolean;
  razorpay_configured?: boolean;
  razorpay_key_id?: string;
  settings: {
    admin_upi_id: string;
    admin_upi_name: string;
    admin_qr_code: string;
    admin_bank_name: string;
    admin_account_number: string;
    admin_ifsc: string;
    allow_deposit_after_10th: boolean;
    allow_loan_repay_after_15th: boolean;
    monthly_contribution_amount?: number;
    platform_fee?: number;
    total_monthly_payable?: number;
  };
  members: PublicMember[];
  loans_for_repay: LoanForRepay[];
  member_deposit_status?: {
    status: "paid" | "pending" | "rejected";
    amount: number;
    month: string;
    submitted_at: string;
    rejection_reason?: string;
    auto_approved?: boolean;
  } | null;
  member_active_loan?: {
    loan_id: string;
    member_id: string;
    requested_amount: number;
    interest: number;
    total_payable: number;
    months: number;
    repayment_status: string;
    repayment_note?: string;
  } | null;
}

export default function PublicPayPage() {
  const [activeTab, setActiveTab] = useState<"deposit" | "loan_repay">("deposit");
  const [loading, setLoading] = useState(true);
  const [pageData, setPageData] = useState<PayPageData | null>(null);

  // Tab 1: Deposit state
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [depositMsg, setDepositMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Tab 2: Loan Repay state
  const [selectedLoanId, setSelectedLoanId] = useState("");
  const [loanRepayMode, setLoanRepayMode] = useState<"emi" | "foreclosure">("emi");
  const [repayMsg, setRepayMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [initiatingPhonePe, setInitiatingPhonePe] = useState(false);
  const [initiatingRazorpay, setInitiatingRazorpay] = useState(false);
  const [urlStatus, setUrlStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "deposit" || tabParam === "loan_repay") {
        setActiveTab(tabParam);
      }

      const status = params.get("status");
      const txn = params.get("txn");
      const member = params.get("member");
      if (status === "success") {
        setUrlStatus({
          type: "success",
          text: `✓ PhonePe भुगतान सफल! (Txn ID: ${txn || ""}) ${member ? member + " जी का " : ""}मासिक अंशदान जमा हो चुका है और रसीद ईमेल कर दी गई है।`,
        });
      } else if (status === "loan_repay_success") {
        setUrlStatus({
          type: "success",
          text: `✓ PhonePe लोन अदायगी सफल! (Txn ID: ${txn || ""}) आपका लोन खाता स्वतः चुकता (Closed) हो गया है।`,
        });
      } else if (status === "failed") {
        setUrlStatus({
          type: "error",
          text: `भुगतान पूरा नहीं हुआ: ${params.get("reason") || "अमान्य"}. कृपया पुनः प्रयास करें।`,
        });
      }
    }
  }, []);

  // Universal PhonePe Payment Trigger
  const handlePhonePePay = async (
    action: "deposit" | "loan_repay" = "deposit",
    targetLoanId?: string,
    targetAmount?: number
  ) => {
    const memberId = action === "deposit" ? selectedMemberId : selectedLoanObj?.member_id;
    if (!memberId) {
      if (action === "deposit") {
        setDepositMsg({ type: "error", text: "कृपया पहले सूची से अपना नाम चुनें।" });
      } else {
        setRepayMsg({ type: "error", text: "कृपया पहले सूची से अपना लोन चुनें।" });
      }
      return;
    }

    setInitiatingPhonePe(true);
    if (action === "deposit") setDepositMsg(null);
    else setRepayMsg(null);

    try {
      const res = await fetch("/api/pay/phonepe/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: memberId,
          action,
          loan_id: targetLoanId || (action === "loan_repay" ? selectedLoanId : undefined),
          amount: targetAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "PhonePe पेमेंट शुरू करने में विफल।");
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch (err: any) {
      if (action === "deposit") {
        setDepositMsg({ type: "error", text: err.message || "PhonePe पेमेंट एरर" });
      } else {
        setRepayMsg({ type: "error", text: err.message || "PhonePe पेमेंट एरर" });
      }
    } finally {
      setInitiatingPhonePe(false);
    }
  };

  // Dynamic Razorpay Script Loader
  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Universal Razorpay Payment Trigger
  const handleRazorpayPay = async (
    paymentType: "deposit" | "loan_repay",
    targetLoanId?: string,
    targetAmount?: number
  ) => {
    const memberId = paymentType === "deposit" ? selectedMemberId : selectedLoanObj?.member_id;
    if (!memberId) {
      if (paymentType === "deposit") {
        setDepositMsg({ type: "error", text: "कृपया पहले सूची से अपना नाम चुनें।" });
      } else {
        setRepayMsg({ type: "error", text: "कृपया पहले सूची से सक्रिय लोन चुनें।" });
      }
      return;
    }

    const payAmount = targetAmount || (paymentType === "deposit" ? totalPayable : (selectedLoanObj?.total_payable || 0));
    if (!payAmount || payAmount <= 0) {
      alert("अमान्य भुगतान राशि।");
      return;
    }

    setInitiatingRazorpay(true);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        throw new Error("Razorpay SDK लोड करने में विफलता। कृपया इंटरनेट चेक करें।");
      }

      // 1. Create Order
      const orderRes = await fetch("/api/pay/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: memberId,
          amount: payAmount,
          payment_type: paymentType,
          loan_id: targetLoanId || (paymentType === "loan_repay" ? selectedLoanId : undefined),
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "ऑर्डर जनरेट नहीं हो सका।");
      }

      // 2. Open Razorpay Modal
      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "DFI कम्युनिटी स्वयं सहायता समूह",
        description: paymentType === "deposit" ? "मासिक बचत अंशदान" : "लोन चुकता अदायगी",
        order_id: orderData.order_id,
        prefill: {
          name: orderData.member_name,
          email: orderData.member_email,
          contact: orderData.member_mobile,
        },
        theme: {
          color: "#2563eb",
        },
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/pay/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                member_id: memberId,
                amount: payAmount,
                payment_type: paymentType,
                loan_id: targetLoanId || (paymentType === "loan_repay" ? selectedLoanId : undefined),
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyData.error || "सत्यापन विफल हुआ।");
            }

            if (paymentType === "deposit") {
              setDepositMsg({
                type: "success",
                text: verifyData.message || "✓ मासिक अंशदान Razorpay द्वारा सफलतापूर्वक जमा हो गया!",
              });
            } else {
              setRepayMsg({
                type: "success",
                text: verifyData.message || "✓ लोन चुकता Razorpay द्वारा सफलतापूर्वक स्वीकृत हो गया!",
              });
            }
            fetchData(memberId);
          } catch (vErr: any) {
            alert(vErr.message || "सत्यापन त्रुटि");
          }
        },
        modal: {
          ondismiss: function () {
            setInitiatingRazorpay(false);
          },
        },
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.open();
    } catch (err: any) {
      alert(err.message || "Razorpay पेमेंट शुरू करने में विफलता।");
    } finally {
      setInitiatingRazorpay(false);
    }
  };

  // Fetch initial data
  const fetchData = async (memberId = "") => {
    try {
      const url = memberId ? `/api/pay?member_id=${encodeURIComponent(memberId)}` : "/api/pay";
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setPageData(data);
      }
    } catch (err) {
      console.error("Failed to load pay data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleMemberSelect = (mId: string) => {
    setSelectedMemberId(mId);
    setDepositMsg(null);
    if (mId) {
      fetchData(mId);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-semibold text-slate-300">भुगतान पोर्टल लोड हो रहा है...</p>
      </div>
    );
  }

  const selectedMemberObj = pageData?.members.find((m) => m._id === selectedMemberId);
  const selectedLoanObj = pageData?.loans_for_repay.find((l) => l.loan_id === selectedLoanId);

  const monthlyAmount = pageData?.settings.monthly_contribution_amount || 100;
  const platformFee = pageData?.settings.platform_fee !== undefined ? pageData.settings.platform_fee : 3;
  const totalPayable = monthlyAmount + platformFee;

  // Gateway Priority Switch:
  // If PhonePe API is configured -> PhonePe is ACTIVE, Razorpay is HIDDEN.
  // If PhonePe API is NOT configured -> Razorpay is ACTIVE, PhonePe is HIDDEN.
  const isPhonePeActive = Boolean(pageData?.phonepe_configured);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-24 sm:pb-8">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-md">
              D
            </div>
            <div>
              <h1 className="font-bold text-sm text-white leading-tight">DFI डिजिटल पेमेंट गेटवे</h1>
              <p className="text-[10px] text-slate-400">100% सुरक्षित • ऑटोमैटिक स्वीकृति</p>
            </div>
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-950/60 border border-emerald-800/80 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>सुरक्षित भुगतान</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl mx-auto w-full px-3 sm:px-4 py-4 sm:py-6 flex-1">
        {/* URL Payment Callback Status Banner */}
        {urlStatus && (
          <div
            className={`p-4 rounded-2xl mb-4 border text-xs sm:text-sm font-bold flex items-center gap-3 animate-scale-in ${
              urlStatus.type === "success"
                ? "bg-emerald-950/80 border-emerald-500 text-emerald-200"
                : "bg-rose-950/80 border-rose-500 text-rose-200"
            }`}
          >
            {urlStatus.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <span>{urlStatus.text}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 p-1 bg-slate-800/80 border border-slate-700/60 rounded-2xl mb-5 shadow-xl">
          <button
            type="button"
            onClick={() => setActiveTab("deposit")}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
              activeTab === "deposit"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>1. मासिक अंशदान (₹{totalPayable})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("loan_repay")}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
              activeTab === "loan_repay"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>2. लोन वापसी / किश्त</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: MONTHLY DEPOSIT (₹100 + fee)                      */}
        {/* ======================================================== */}
        {activeTab === "deposit" && (
          <div className="space-y-6">
            {/* Date Window Banner */}
            <div
              className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-start gap-3 ${
                pageData?.is_deposit_allowed
                  ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
                  : "bg-amber-950/40 border-amber-800/60 text-amber-300"
              }`}
            >
              <Calendar className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  माह: {pageData?.current_month} • अंशदान अवधि: 1 से 10 तारीख
                </p>
                <p className="text-[12px] opacity-90 mt-0.5">
                  {pageData?.is_deposit_allowed
                    ? "अंशदान विंडो खुली है। कृपया अपना नाम चुनकर सीधे गेटवे से पे करें।"
                    : "अंशदान की निर्धारित तिथि (1 से 10 तारीख) समाप्त हो चुकी है। एडमिन द्वारा सक्रिय किए जाने पर ही जमा होगा।"}
                </p>
              </div>
            </div>

            {/* Step 1: Member Selection */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <label className="block text-xs uppercase tracking-wider text-slate-400 font-bold">
                1. सूची से अपना नाम चुनें (कुल {pageData?.members.length || 0} सदस्य) *
              </label>
              <div className="relative">
                <select
                  value={selectedMemberId}
                  onChange={(e) => handleMemberSelect(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white font-semibold appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">-- अपना नाम चुनें --</option>
                  {pageData?.members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} {m.aadhaar_last4 ? `(आधार: ..${m.aadhaar_last4})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-5 h-5 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>

              {selectedMemberObj && (
                <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold">{selectedMemberObj.name}</span>
                  </div>
                  <span className="text-slate-400 font-mono">
                    मोबाइल: {selectedMemberObj.mobile || "—"}
                  </span>
                </div>
              )}
            </div>

            {/* Check Member Status if selected */}
            {selectedMemberId && pageData?.member_deposit_status && (
              <div>
                {pageData.member_deposit_status.status === "paid" && (
                  <div className="bg-emerald-950/60 border border-emerald-700/70 rounded-2xl p-5 text-emerald-200 shadow-xl space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-600/30 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-white">अंशदान पहले से स्वीकृत (Paid)</h3>
                        <p className="text-xs text-emerald-300">
                          माह {pageData.member_deposit_status.month} का ₹{pageData.member_deposit_status.amount} अंशदान स्वीकृत हो चुका है।
                        </p>
                      </div>
                    </div>
                    <div className="p-3 bg-emerald-900/30 rounded-xl text-xs text-emerald-300 border border-emerald-800/40">
                      ✓ आपके खाते में यह राशि संचित है। इस माह के लिए आपका अंशदान पूरा हो चुका है।
                    </div>
                  </div>
                )}

                {pageData.member_deposit_status.status === "pending" && (
                  <div className="bg-amber-950/60 border border-amber-700/70 rounded-2xl p-5 text-amber-200 shadow-xl space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-600/30 flex items-center justify-center text-amber-400">
                        <Clock className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-white">भुगतान समीक्षाधीन है (Pending)</h3>
                        <p className="text-xs text-amber-300">
                          आपका ₹{pageData.member_deposit_status.amount} का भुगतान दर्ज है। 24 घंटे में स्वतः स्वीकृति पूरी हो जाएगी।
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {pageData.member_deposit_status.status === "rejected" && (
                  <div className="bg-rose-950/60 border border-rose-700/70 rounded-2xl p-4 text-rose-200 shadow-xl space-y-2">
                    <div className="flex items-center gap-2 font-bold text-white">
                      <AlertCircle className="w-5 h-5 text-rose-400" />
                      <span>पिछला भुगतान अस्वीकृत हुआ था</span>
                    </div>
                    <p className="text-xs text-rose-300">
                      कारण: {pageData.member_deposit_status.rejection_reason || "अस्पष्ट प्रमाण"}
                    </p>
                    <p className="text-xs text-rose-400 font-semibold">
                      कृपया नीचे दिए गए गेटवे से पुनः सुरक्षित भुगतान करें।
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Gateway Payment Section: Visible only if not paid and not pending */}
            {selectedMemberId &&
              (!pageData?.member_deposit_status ||
                pageData.member_deposit_status.status === "rejected") && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
                  <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-blue-400" />
                        <span>2. ₹{totalPayable} का ऑनलाइन भुगतान करें</span>
                      </h2>
                      <p className="text-[11px] text-slate-400">1-क्लिक ऑटोमैटिक गेटवे (स्क्रीनशॉट की कोई आवश्यकता नहीं)</p>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20 block">
                        ₹{totalPayable}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {platformFee === 0
                          ? `(अंशदान ₹${monthlyAmount} • शुल्क मुफ़्त)`
                          : `(अंशदान ₹${monthlyAmount} + शुल्क ₹${platformFee})`}
                      </span>
                    </div>
                  </div>

                  {/* Fee Breakdown Info Box */}
                  <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800/80 text-xs space-y-1.5">
                    <div className="flex justify-between text-slate-300">
                      <span>मूल मासिक अंशदान (आपके संचित फंड में जमा):</span>
                      <span className="font-bold text-white font-mono">₹{monthlyAmount}</span>
                    </div>
                    <div className="flex justify-between text-amber-400">
                      <span>प्लेटफॉर्म मेंटेनेंस शुल्क:</span>
                      <span className={`font-bold font-mono ${platformFee === 0 ? "text-emerald-400" : ""}`}>
                        {platformFee === 0 ? "₹0 (मुफ़्त / Free)" : `+₹${platformFee}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-400 border-t border-slate-800 pt-1.5 font-bold">
                      <span>कुल देय राशि:</span>
                      <span className="font-mono text-sm">₹{totalPayable}</span>
                    </div>
                  </div>

                  {/* GATEWAY PRIORITY SWITCH:
                      If PhonePe is active -> Render PhonePe 1-Click Pay (Razorpay hidden).
                      If PhonePe is NOT active -> Render Razorpay 1-Click Pay (PhonePe hidden).
                  */}
                  {isPhonePeActive ? (
                    /* PhonePe 1-Click Auto Payment Gateway */
                    <div className="p-5 rounded-2xl bg-gradient-to-b from-purple-950/80 via-slate-900 to-indigo-950/80 border border-purple-500/50 text-center space-y-3 shadow-xl shadow-purple-950/40">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 text-xs font-bold border border-purple-500/30">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>PhonePe 1-क्लिक भुगतान (Zero Screenshot • स्वतः कन्फर्म)</span>
                      </div>
                      <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                        सीधे PhonePe ऐप, UPI या QR द्वारा तुरंत ₹{totalPayable} पे करें। किसी स्क्रीनशॉट की आवश्यकता नहीं है, आपका अंशदान तुरंत संचित फंड में जुड़ जाएगा।
                      </p>
                      <button
                        type="button"
                        onClick={() => handlePhonePePay("deposit")}
                        disabled={initiatingPhonePe || !selectedMemberId}
                        className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm shadow-lg shadow-purple-600/30 transition active:scale-95 flex items-center justify-center gap-2.5 disabled:opacity-50"
                      >
                        {initiatingPhonePe ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>PhonePe पेमेंट विंडो खुल रही है...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-amber-300" />
                            <span>⚡ PhonePe से ₹{totalPayable} पे करें (ऑटो कन्फर्म)</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    /* Razorpay 1-Click Auto Payment Gateway */
                    <div className="p-5 rounded-2xl bg-gradient-to-b from-blue-950/80 via-slate-900 to-indigo-950/80 border border-blue-500/50 text-center space-y-3 shadow-xl shadow-blue-950/40">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-bold border border-blue-500/30">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Razorpay 1-क्लिक भुगतान (Zero Screenshot • स्वतः कन्फर्म)</span>
                      </div>
                      <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                        PhonePe, Google Pay, Paytm, UPI अथवा नेटबैंकिंग से सीधे पे करें। स्क्रीनशॉट की कोई आवश्यकता नहीं, भुगतान स्वतः दर्ज होगा।
                      </p>
                      <button
                        type="button"
                        onClick={() => handleRazorpayPay("deposit")}
                        disabled={initiatingRazorpay || !selectedMemberId}
                        className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-lg shadow-blue-600/30 transition active:scale-95 flex items-center justify-center gap-2.5 disabled:opacity-50"
                      >
                        {initiatingRazorpay ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Razorpay विंडो खुल रही है...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-amber-300" />
                            <span>⚡ Razorpay से ₹{totalPayable} पे करें (ऑटो कन्फर्म)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {depositMsg && (
                    <div
                      className={`p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                        depositMsg.type === "success"
                          ? "bg-emerald-950/80 border border-emerald-800 text-emerald-300"
                          : "bg-rose-950/80 border border-rose-800 text-rose-300"
                      }`}
                    >
                      {depositMsg.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      )}
                      <span>{depositMsg.text}</span>
                    </div>
                  )}
                </div>
              )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: LOAN REPAYMENT (लोन वापसी)                        */}
        {/* ======================================================== */}
        {activeTab === "loan_repay" && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-300 flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">लोन अदायगी पोर्टल (1% मासिक ब्याज • Zero Screenshot)</p>
                <p className="text-[12px] text-slate-400 mt-0.5">
                  यहाँ केवल वही सदस्य प्रदर्शित होंगे जिनका लोन वर्तमान में सक्रिय या चालू (Disbursed) है।
                </p>
              </div>
            </div>

            {/* Loan Selection Dropdown */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <label className="block text-xs uppercase tracking-wider text-slate-400 font-bold">
                1. लोन धारक सदस्य चुनें (कुल {pageData?.loans_for_repay.length || 0} सक्रिय लोन) *
              </label>

              {pageData?.loans_for_repay && pageData.loans_for_repay.length > 0 ? (
                <div className="relative">
                  <select
                    value={selectedLoanId}
                    onChange={(e) => {
                      setSelectedLoanId(e.target.value);
                      setRepayMsg(null);
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white font-semibold appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="">-- सक्रिय लोन सूची में से चुनें --</option>
                    {pageData.loans_for_repay.map((l) => (
                      <option key={l.loan_id} value={l.loan_id}>
                        {l.member_name} — कुल देय: ₹{l.total_payable} (मूलधन ₹{l.requested_amount} + ब्याज ₹{l.interest})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-5 h-5 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center text-xs text-slate-400">
                  वर्तमान में किसी भी सदस्य का लोन बकाया नहीं है।
                </div>
              )}
            </div>

            {/* Selected Loan Details */}
            {selectedLoanObj && (
              <div className="space-y-5">
                {selectedLoanObj.repayment_status === "pending_approval" ? (
                  <div className="bg-amber-950/60 border border-amber-700/70 rounded-2xl p-5 text-amber-200 shadow-xl space-y-3">
                    <div className="flex items-center gap-3">
                      <Clock className="w-6 h-6 text-amber-400 flex-shrink-0" />
                      <div>
                        <h3 className="font-bold text-base text-white">लोन अदायगी समीक्षाधीन है</h3>
                        <p className="text-xs text-amber-300">
                          सदस्य <b>{selectedLoanObj.member_name}</b> का लोन अदायगी भुगतान दर्ज है। 24 घंटे में स्वतः स्वीकृति (Auto-Approved) द्वारा लोन बंद कर दिया जाएगा।
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
                    {/* Loan Breakdown Card */}
                    <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <div>
                          <span className="text-xs font-bold text-slate-300 block">सदस्य का नाम</span>
                          <span className="text-sm font-bold text-white">{selectedLoanObj.member_name}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {selectedLoanObj.plan_type === "installment"
                            ? `मासिक किश्त (${selectedLoanObj.installment_months || 6} माह • 2% p.m.)`
                            : "एकमुश्त वापसी (1 माह में 0% ब्याज)"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 bg-slate-900 rounded-lg">
                          <span className="text-slate-400 block text-[10px]">मूलधन (Principal)</span>
                          <span className="font-bold text-white text-sm">₹{selectedLoanObj.requested_amount}</span>
                        </div>
                        <div className="p-2.5 bg-slate-900 rounded-lg">
                          <span className="text-slate-400 block text-[10px]">ब्याज (Interest)</span>
                          <span className="font-bold text-amber-400 text-sm">₹{selectedLoanObj.interest}</span>
                        </div>
                        <div className="p-2.5 bg-slate-900 rounded-lg col-span-2 sm:col-span-1">
                          <span className="text-slate-400 block text-[10px]">शेष बकाया (Balance)</span>
                          <span className="font-bold text-emerald-400 text-sm">
                            ₹{selectedLoanObj.remaining_balance ?? selectedLoanObj.total_payable}
                          </span>
                        </div>
                      </div>

                      {/* Installment Plan Progress */}
                      {selectedLoanObj.plan_type === "installment" && (
                        <div className="p-3 bg-blue-950/40 border border-blue-800/40 rounded-xl text-xs space-y-1.5">
                          <div className="flex justify-between font-semibold text-slate-300 text-[11px]">
                            <span>किश्त प्रगति: {selectedLoanObj.installments_paid || 0} / {selectedLoanObj.installment_months || 6} माह जमा</span>
                            <span className="text-blue-300">{selectedLoanObj.installments_remaining || 0} किश्त शेष</span>
                          </div>
                          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-blue-500 h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, Math.round(((selectedLoanObj.installments_paid || 0) / (selectedLoanObj.installment_months || 6)) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* One-time Plan Grace Period Notice */}
                      {selectedLoanObj.plan_type !== "installment" && (
                        <div className={`p-3 rounded-xl text-xs font-medium border ${
                          selectedLoanObj.is_grace_period
                            ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-300"
                            : "bg-slate-900 border-slate-800 text-slate-300"
                        }`}>
                          {selectedLoanObj.is_grace_period ? (
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                              <span>🎉 <b>0% ब्याज छूट लागू:</b> 1 माह (30 दिन) के भीतर पूरा भुगतान करने पर ₹0 ब्याज लगेगा!</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-amber-400 flex-shrink-0" />
                              <span>1 माह की अवधि पूर्ण होने पर 1% प्रति माह ब्याज लागू है।</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Repayment Option Selection for Installment Loans */}
                      {selectedLoanObj.plan_type === "installment" && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                          <label className="text-[11px] font-bold text-slate-300 block uppercase tracking-wider">
                            भुगतान का प्रकार चुनें:
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* Option 1: Monthly EMI */}
                            <button
                              type="button"
                              onClick={() => setLoanRepayMode("emi")}
                              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                                loanRepayMode === "emi"
                                  ? "bg-blue-600/20 border-blue-500 text-white shadow-md shadow-blue-500/20"
                                  : "bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">मासिक किश्त (EMI)</span>
                                {loanRepayMode === "emi" && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                              </div>
                              <span className="text-lg font-black text-blue-400 mt-1">
                                ₹{selectedLoanObj.next_emi_amount || selectedLoanObj.monthly_emi || 0}
                              </span>
                              <span className="text-[10px] text-slate-400">नियमित इस महीने की किश्त</span>
                            </button>

                            {/* Option 2: Foreclosure */}
                            <button
                              type="button"
                              onClick={() => setLoanRepayMode("foreclosure")}
                              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                                loanRepayMode === "foreclosure"
                                  ? "bg-emerald-600/20 border-emerald-500 text-white shadow-md shadow-emerald-500/20"
                                  : "bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">पूरा लोन समय से पूर्व बंद (Foreclosure)</span>
                                {loanRepayMode === "foreclosure" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                              </div>
                              <span className="text-lg font-black text-emerald-400 mt-1">
                                ₹{selectedLoanObj.foreclosure_amount || selectedLoanObj.remaining_balance || selectedLoanObj.total_payable}
                              </span>
                              <span className="text-[10px] text-emerald-300 font-semibold">
                                {selectedLoanObj.foreclosure_interest_saved && selectedLoanObj.foreclosure_interest_saved > 0
                                  ? `⚡ ₹${selectedLoanObj.foreclosure_interest_saved} का ब्याज माफ!`
                                  : "केवल अभी तक का ब्याज देय"}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <span className="text-xs font-bold text-slate-300">
                          {selectedLoanObj.plan_type === "installment"
                            ? loanRepayMode === "foreclosure"
                              ? "समय पूर्व क्लोजर राशि"
                              : "वर्तमान देय किश्त राशि"
                            : "कुल देय राशि"}
                        </span>
                        <span className="text-xl font-black text-emerald-400">
                          ₹{
                            selectedLoanObj.plan_type === "installment"
                              ? loanRepayMode === "foreclosure"
                                ? (selectedLoanObj.foreclosure_amount || selectedLoanObj.remaining_balance || selectedLoanObj.total_payable)
                                : (selectedLoanObj.next_emi_amount || selectedLoanObj.monthly_emi || selectedLoanObj.remaining_balance || selectedLoanObj.total_payable)
                              : (selectedLoanObj.remaining_balance || selectedLoanObj.total_payable)
                          }
                        </span>
                      </div>
                    </div>

                    {/* GATEWAY PRIORITY SWITCH:
                        If PhonePe is active -> Render PhonePe 1-Click Pay for loan repayment (Razorpay hidden).
                        If PhonePe is NOT active -> Render Razorpay 1-Click Pay for loan repayment (PhonePe hidden).
                    */}
                    {(() => {
                      const amountToPay = selectedLoanObj.plan_type === "installment"
                        ? (loanRepayMode === "foreclosure"
                            ? (selectedLoanObj.foreclosure_amount || selectedLoanObj.remaining_balance || selectedLoanObj.total_payable)
                            : (selectedLoanObj.next_emi_amount || selectedLoanObj.monthly_emi || selectedLoanObj.remaining_balance || selectedLoanObj.total_payable))
                        : (selectedLoanObj.remaining_balance || selectedLoanObj.total_payable);

                      return isPhonePeActive ? (
                        /* PhonePe 1-Click Loan Repayment */
                        <div className="p-5 rounded-2xl bg-gradient-to-b from-purple-950/80 via-slate-900 to-indigo-950/80 border border-purple-500/50 text-center space-y-3 shadow-xl shadow-purple-950/40">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 text-xs font-bold border border-purple-500/30">
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>PhonePe 1-क्लिक भुगतान (Zero Screenshot • स्वतः कन्फर्म)</span>
                          </div>
                          <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                            सीधे PhonePe से ₹{amountToPay} का भुगतान करें। लोन खाता स्वतः तुरंत अपडेट हो जाएगा।
                          </p>
                          <button
                            type="button"
                            onClick={() => handlePhonePePay("loan_repay", selectedLoanObj.loan_id, amountToPay)}
                            disabled={initiatingPhonePe}
                            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm shadow-lg shadow-purple-600/30 transition active:scale-95 flex items-center justify-center gap-2.5 disabled:opacity-50"
                          >
                            {initiatingPhonePe ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>PhonePe पेमेंट विंडो खुल रही है...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-amber-300" />
                                <span>⚡ PhonePe से ₹{amountToPay} पे करें (ऑटो कन्फर्म)</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        /* Razorpay 1-Click Loan Repayment */
                        <div className="p-5 rounded-2xl bg-gradient-to-b from-blue-950/80 via-slate-900 to-indigo-950/80 border border-blue-500/50 text-center space-y-3 shadow-xl shadow-blue-950/40">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-bold border border-blue-500/30">
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>Razorpay 1-क्लिक भुगतान (Zero Screenshot • स्वतः कन्फर्म)</span>
                          </div>
                          <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                            सीधे Razorpay से ₹{amountToPay} का भुगतान करें। लोन खाता स्वतः तुरंत अपडेट हो जाएगा।
                          </p>
                          <button
                            type="button"
                            onClick={() => handleRazorpayPay("loan_repay", selectedLoanObj.loan_id, amountToPay)}
                            disabled={initiatingRazorpay}
                            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-lg shadow-blue-600/30 transition active:scale-95 flex items-center justify-center gap-2.5 disabled:opacity-50"
                          >
                            {initiatingRazorpay ? (
                              <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Razorpay विंडो खुल रही है...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-amber-300" />
                                <span>⚡ Razorpay से ₹{amountToPay} पे करें (ऑटो कन्फर्म)</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })()}

                    {repayMsg && (
                      <div
                        className={`p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                          repayMsg.type === "success"
                            ? "bg-emerald-950/80 border border-emerald-800 text-emerald-300"
                            : "bg-rose-950/80 border border-rose-800 text-rose-300"
                        }`}
                      >
                        {repayMsg.type === "success" ? (
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        )}
                        <span>{repayMsg.text}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        <p>© 2026 DFI इमरजेंसी सेवा ग्रुप • पारदर्शी बचत एवं वित्तीय सहयोग पोर्टल</p>
      </footer>
    </div>
  );
}
