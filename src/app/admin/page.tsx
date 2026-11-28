"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  UserPlus,
  Search,
  Camera,
  Upload,
  FileText,
  CreditCard,
  Building,
  Phone,
  Eye,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  LogOut,
  Mail,
  Copy,
  Download,
  DollarSign,
  Send,
  Sliders,
  Check,
  HelpCircle,
  X,
  FileCheck,
  Image as ImageIcon,
  Lock,
  Unlock,
  Calendar,
  ToggleLeft,
  ToggleRight,
  QrCode,
  Clock,
  ExternalLink,
  Share2,
  Sparkles,
} from "lucide-react";
import { Member, Contribution, Loan, SystemSettings } from "../../lib/types";
import { compressImage } from "../../lib/compress";
import { performLogout } from "../../lib/clientLogout";
import { calculateLoanDetails, generateInstallmentSchedule } from "../../lib/loanCalculations";

function AdminPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Active Tab: "status" | "members" | "add_member" | "transactions" | "loans"
  const [activeTab, setActiveTab] = useState<
    "status" | "members" | "add_member" | "transactions" | "loans"
  >("status");

  // Sync activeTab with URL param ?tab=...
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (
      tabParam === "status" ||
      tabParam === "members" ||
      tabParam === "add_member" ||
      tabParam === "transactions" ||
      tabParam === "loans"
    ) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  // Admin Profile & Integrations Status
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [adminData, setAdminData] = useState<any>(null);
  const [razorpayData, setRazorpayData] = useState<any>(null);
  const [emailData, setEmailData] = useState<any>(null);
  const [databaseData, setDatabaseData] = useState<any>(null);

  // Diagnostic Test states
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailTestResult, setEmailTestResult] = useState<string | null>(null);
  const [testingRazorpay, setTestingRazorpay] = useState(false);
  const [razorpayTestResult, setRazorpayTestResult] = useState<string | null>(null);

  // Members List states
  const [members, setMembers] = useState<Member[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  // Modals
  const [viewMember, setViewMember] = useState<Member | null>(null);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Add Member Form States
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formPhoto, setFormPhoto] = useState<string>("");
  const [formAadhaarNumber, setFormAadhaarNumber] = useState("");
  const [formAadhaarFile, setFormAadhaarFile] = useState<string>("");
  const [formAadhaarFileType, setFormAadhaarFileType] = useState<"pdf" | "image">("image");
  const [formAadhaarFileName, setFormAadhaarFileName] = useState("");
  const [formPanNumber, setFormPanNumber] = useState("");
  const [formPanFile, setFormPanFile] = useState<string>("");
  const [formPanFileType, setFormPanFileType] = useState<"pdf" | "image">("image");
  const [formPanFileName, setFormPanFileName] = useState("");
  const [formUpiId, setFormUpiId] = useState("");
  const [formAccountNumber, setFormAccountNumber] = useState("");
  const [formIfsc, setFormIfsc] = useState("");
  const [formBankName, setFormBankName] = useState("");
  const [formWalletNumber, setFormWalletNumber] = useState("");
  const [submittingMember, setSubmittingMember] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Camera WebCam States
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Edit Form States
  const [editForm, setEditForm] = useState<Partial<Member>>({});
  const [updatingMember, setUpdatingMember] = useState(false);
  const [editMsg, setEditMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Transactions / Contributions States
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [totalPool, setTotalPool] = useState(0);

  // Loans States
  const [loans, setLoans] = useState<Loan[]>([]);
  const [disburseModalLoan, setDisburseModalLoan] = useState<Loan | null>(null);
  const [disburseUtr, setDisburseUtr] = useState("");
  const [disburseScreenshot, setDisburseScreenshot] = useState("");
  const [disburseNotes, setDisburseNotes] = useState("");
  const [disbursing, setDisbursing] = useState(false);
  const [disburseMsg, setDisburseMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Manual Loan Repayment Modal State
  const [manualRepayLoan, setManualRepayLoan] = useState<Loan | null>(null);
  const [manualRepayAmount, setManualRepayAmount] = useState("");
  const [manualRepayType, setManualRepayType] = useState<"installment" | "full" | "foreclosure" | "partial">("installment");
  const [manualRepayMode, setManualRepayMode] = useState<"direct_upi" | "cash" | "gateway">("direct_upi");
  const [manualRepayNote, setManualRepayNote] = useState("");
  const [submittingManualRepay, setSubmittingManualRepay] = useState(false);
  const [manualRepayMsg, setManualRepayMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Screenshot viewer modal
  const [previewScreenshot, setPreviewScreenshot] = useState<string | null>(null);

  // Invite Link & Keep-Alive URL
  const [inviteLink, setInviteLink] = useState("");
  const [keepAliveUrl, setKeepAliveUrl] = useState("");

  // System Settings & Date Controls States
  const [settings, setSettings] = useState<SystemSettings>({
    _id: "dfi_system_settings",
    registration_link_active: true,
    allow_deposit_after_10th: false,
    allow_loan_repay_after_15th: false,
    updated_at: "",
  });
  const [currentDay, setCurrentDay] = useState<number>(new Date().getDate());
  const [updatingSettingKey, setUpdatingSettingKey] = useState<string | null>(null);
  const [settingUpdateMsg, setSettingUpdateMsg] = useState<string | null>(null);

  // Direct UPI & QR Code Settings State
  const [adminUpiInput, setAdminUpiInput] = useState("sky140052@okaxis");
  const [adminUpiNameInput, setAdminUpiNameInput] = useState("DFI इमरजेंसी सेवा");
  const [adminQrCodeInput, setAdminQrCodeInput] = useState("");
  const [savingUpiSettings, setSavingUpiSettings] = useState(false);
  const [upiSettingsMsg, setUpiSettingsMsg] = useState<string | null>(null);

  // Dynamic UPI WhatsApp QR Sharing State
  const [waShareMemberId, setWaShareMemberId] = useState<string>("");
  const [waShareAmount, setWaShareAmount] = useState<number>(103);
  const [waShareNote, setWaShareNote] = useState<string>("मासिक अंशदान बचत");
  const [copiedQrLink, setCopiedQrLink] = useState(false);

  // Monthly Contribution Customization State
  const [monthlyAmountInput, setMonthlyAmountInput] = useState<number>(100);
  const [platformFeeInput, setPlatformFeeInput] = useState<number>(3);
  const [savingMonthlyAmount, setSavingMonthlyAmount] = useState<boolean>(false);
  const [monthlyAmountMsg, setMonthlyAmountMsg] = useState<string | null>(null);

  // Google 1-Tap Client ID Settings State
  const [googleClientIdInput, setGoogleClientIdInput] = useState("");
  const [savingGoogleSettings, setSavingGoogleSettings] = useState(false);
  const [googleSettingsMsg, setGoogleSettingsMsg] = useState<string | null>(null);

  // Firebase Mobile OTP Settings State
  const [firebaseApiKeyInput, setFirebaseApiKeyInput] = useState("");
  const [firebaseAuthDomainInput, setFirebaseAuthDomainInput] = useState("");
  const [firebaseProjectIdInput, setFirebaseProjectIdInput] = useState("");
  const [firebaseAppIdInput, setFirebaseAppIdInput] = useState("");
  const [savingFirebaseSettings, setSavingFirebaseSettings] = useState(false);
  const [firebaseSettingsMsg, setFirebaseSettingsMsg] = useState<string | null>(null);

  // Fresh Public Launch & Database Reset States
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [resetStep, setResetStep] = useState<"initial" | "otp_sent" | "success">("initial");
  const [resetOtpInput, setResetOtpInput] = useState<string>("");
  const [requestingResetOtp, setRequestingResetOtp] = useState<boolean>(false);
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);
  const [resetErrorMsg, setResetErrorMsg] = useState<string | null>(null);
  const [resetSuccessData, setResetSuccessData] = useState<any>(null);
  const [maskedAdminEmail, setMaskedAdminEmail] = useState<string>("");

  const [payLink, setPayLink] = useState("");
  const [loanApplyLink, setLoanApplyLink] = useState("");

  // Direct Mark Payment State (Admin can directly record payment for any member)
  const [markPaymentMember, setMarkPaymentMember] = useState<Member | null>(null);
  const [markPaymentMonth, setMarkPaymentMonth] = useState<string>("");
  const [markPaymentAmount, setMarkPaymentAmount] = useState<number>(100);
  const [markPaymentDate, setMarkPaymentDate] = useState<string>("");
  const [markPaymentMode, setMarkPaymentMode] = useState<string>("नकद (Cash)");
  const [markPaymentNote, setMarkPaymentNote] = useState<string>("");
  const [submittingMarkPayment, setSubmittingMarkPayment] = useState<boolean>(false);
  const [markPaymentMsg, setMarkPaymentMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const openMarkPaymentModal = (m?: Member) => {
    setMarkPaymentMember(m || (members.length > 0 ? members[0] : null));
    setMarkPaymentMonth(new Date().toISOString().slice(0, 7));
    setMarkPaymentAmount(settings?.monthly_contribution_amount || 100);
    setMarkPaymentDate(new Date().toISOString().slice(0, 10));
    setMarkPaymentMode("नकद (Cash)");
    setMarkPaymentNote("");
    setMarkPaymentMsg(null);
  };

  const handleDirectMarkPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markPaymentMember) return;
    setSubmittingMarkPayment(true);
    setMarkPaymentMsg(null);
    try {
      const res = await fetch("/api/admin/mark-payment", {
        method: "POST",
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({
          member_id: markPaymentMember._id,
          month: markPaymentMonth,
          amount: markPaymentAmount,
          payment_date: markPaymentDate,
          payment_mode: markPaymentMode,
          note: markPaymentNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "भुगतान मार्क करने में विफल।");
      setMarkPaymentMsg({ type: "success", text: data.message });
      fetchTransactions();
      fetchMembers();
      setTimeout(() => {
        setMarkPaymentMember(null);
      }, 1500);
    } catch (err: any) {
      setMarkPaymentMsg({ type: "error", text: err.message || "त्रुटि हुई।" });
    } finally {
      setSubmittingMarkPayment(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setInviteLink(`${window.location.origin}/join`);
      setPayLink(`${window.location.origin}/pay`);
      setLoanApplyLink(`${window.location.origin}/loan-apply`);
      setKeepAliveUrl(`${window.location.origin}/api/keep-alive`);
    }
  }, []);

  // Fetch Settings
  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
          if (data.settings.admin_upi_id) setAdminUpiInput(data.settings.admin_upi_id);
          if (data.settings.admin_upi_name) setAdminUpiNameInput(data.settings.admin_upi_name);
          if (data.settings.admin_qr_code) setAdminQrCodeInput(data.settings.admin_qr_code);
          if (typeof data.settings.monthly_contribution_amount === "number") {
            setMonthlyAmountInput(data.settings.monthly_contribution_amount);
          }
          if (typeof data.settings.platform_fee === "number") {
            setPlatformFeeInput(data.settings.platform_fee);
          }
          if (data.settings.google_client_id) {
            setGoogleClientIdInput(data.settings.google_client_id);
          }
          if (data.settings.firebase_api_key) {
            setFirebaseApiKeyInput(data.settings.firebase_api_key);
          }
          if (data.settings.firebase_auth_domain) {
            setFirebaseAuthDomainInput(data.settings.firebase_auth_domain);
          }
          if (data.settings.firebase_project_id) {
            setFirebaseProjectIdInput(data.settings.firebase_project_id);
          }
          if (data.settings.firebase_app_id) {
            setFirebaseAppIdInput(data.settings.firebase_app_id);
          }
        }
        if (typeof data.currentDay === "number") {
          setCurrentDay(data.currentDay);
        }
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    }
  };

  // Save Monthly Contribution Amount & Maintenance Fee (Lock & Save)
  const handleSaveMonthlyAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthlyAmountInput || monthlyAmountInput <= 0) {
      alert("कृपया मान्य अंशदान राशि दर्ज करें (कम से कम ₹1)।");
      return;
    }
    const fee = Number(platformFeeInput) >= 0 ? Number(platformFeeInput) : 0;
    setSavingMonthlyAmount(true);
    setMonthlyAmountMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthly_contribution_amount: Number(monthlyAmountInput),
          platform_fee: fee,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "मासिक अंशदान व शुल्क लॉक करने में विफल।");
      setSettings(data.settings);
      const feeText = fee === 0 ? "शुल्क मुफ़्त (₹0)" : `+₹${fee} शुल्क`;
      setMonthlyAmountMsg(`✓ मासिक अंशदान ₹${monthlyAmountInput} (${feeText} = कुल देय ₹${Number(monthlyAmountInput) + fee}) सफलतापूर्वक लॉक व सेव कर दिया गया!`);
      setTimeout(() => setMonthlyAmountMsg(null), 4500);
    } catch (err: any) {
      alert(err.message || "त्रुटि हुई।");
    } finally {
      setSavingMonthlyAmount(false);
    }
  };

  // Toggle Setting
  const handleToggleSetting = async (key: keyof SystemSettings, currentVal: boolean) => {
    setUpdatingSettingKey(key);
    setSettingUpdateMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: !currentVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "सेटिंग्स अपडेट करने में विफल।");
      }
      setSettings(data.settings);
      setSettingUpdateMsg("सेटिंग सफलतापूर्वक अपडेट हो गई!");
      setTimeout(() => setSettingUpdateMsg(null), 3500);
    } catch (err: any) {
      alert(err.message || "त्रुटि हुई।");
    } finally {
      setUpdatingSettingKey(null);
    }
  };

  // Save Direct UPI and QR Code Settings
  const handleSaveUpiSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUpiSettings(true);
    setUpiSettingsMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_upi_id: adminUpiInput.trim(),
          admin_upi_name: adminUpiNameInput.trim(),
          admin_qr_code: adminQrCodeInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "UPI सेटिंग्स सेव करने में विफल।");
      setSettings(data.settings);
      setUpiSettingsMsg("✓ UPI एवं QR कोड सेटिंग्स सफलतापूर्वक सुरक्षित हो गईं!");
      setTimeout(() => setUpiSettingsMsg(null), 3500);
    } catch (err: any) {
      alert(err.message || "त्रुटि हुई।");
    } finally {
      setSavingUpiSettings(false);
    }
  };

  // Upload Admin QR Code Photo (Auto-compressed)
  const handleAdminQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, { maxWidth: 600, maxHeight: 600, quality: 0.8 });
      setAdminQrCodeInput(compressed);
    } catch {
      alert("QR कोड लोड करने में विफल।");
    }
  };

  // WhatsApp QR Share for specific member
  const sendMemberWhatsAppQr = (m: Member, customAmount?: number, customNote?: string) => {
    const monthlyBase = settings.monthly_contribution_amount || 100;
    const fee = settings.platform_fee !== undefined ? settings.platform_fee : 3;
    const amount = customAmount !== undefined ? customAmount : (monthlyBase + fee);
    const note = customNote || `DFI अंशदान - ${m.name}`;
    const upiId = adminUpiInput || "sky140052@okaxis";
    const upiName = adminUpiNameInput || "DFI इमरजेंसी सेवा";

    const upiIntent = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiIntent)}`;

    const msg = `नमस्ते ${m.name} जी!\nDFI इमरजेंसी सेवा ग्रुप - आपका ₹${amount} का मासिक बचत अंशदान जमा करने हेतु कृपया नीचे दिए गए लिंक या QR कोड से भुगतान करें:\n\n📱 1-क्लिक UPI लिंक (PhonePe / GPay / Paytm):\n${upiIntent}\n\n🖼️ सीधे स्कैन करने हेतु QR कोड लिंक:\n${qrUrl}\n\n🌐 अथवा आधिकारिक पोर्टल से पे करें:\n${payLink || "https://bbcc-grup.onrender.com/pay"}\n\n(गेटवे द्वारा स्वतः तुरंत रसीद व रिकॉर्ड अपडेट हो जाएगा)`;

    let waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    if (m.mobile) {
      const cleanMobile = m.mobile.replace(/\D/g, "");
      if (cleanMobile.length === 10) {
        waUrl = `https://api.whatsapp.com/send?phone=91${cleanMobile}&text=${encodeURIComponent(msg)}`;
      }
    }
    window.open(waUrl, "_blank");
  };

  // WhatsApp QR Share for custom input
  const handleShareCustomWhatsAppQr = () => {
    const selectedMember = members.find((m) => m._id === waShareMemberId);
    const memberName = selectedMember ? selectedMember.name : "सम्मानित सदस्य";
    const amount = Number(waShareAmount) || 103;
    const note = waShareNote.trim() || "DFI अंशदान";
    const upiId = adminUpiInput || "sky140052@okaxis";
    const upiName = adminUpiNameInput || "DFI इमरजेंसी सेवा";

    const upiIntent = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    const dynamicQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiIntent)}`;

    const msg = `नमस्ते ${memberName} जी!\nDFI इमरजेंसी सेवा ग्रुप की ओर से भुगतान अनुरोध:\n\n💰 देय राशि: ₹${amount}\n📝 विवरण: ${note}\n\n📱 1-क्लिक UPI लिंक (PhonePe / GPay / Paytm):\n${upiIntent}\n\n🖼️ सीधे स्कैन करने हेतु QR कोड लिंक:\n${dynamicQrUrl}\n\n🌐 अथवा ऑनलाइन पोर्टल से पे करें:\n${payLink || "https://bbcc-grup.onrender.com/pay"}\n\n(भुगतान के बाद गेटवे स्वतः रसीद जनरेट कर देगा)`;

    let waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    if (selectedMember && selectedMember.mobile) {
      const cleanMobile = selectedMember.mobile.replace(/\D/g, "");
      if (cleanMobile.length === 10) {
        waUrl = `https://api.whatsapp.com/send?phone=91${cleanMobile}&text=${encodeURIComponent(msg)}`;
      }
    }
    window.open(waUrl, "_blank");
  };

  // Save Google 1-Tap OAuth Client ID
  const handleSaveGoogleSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoogleSettings(true);
    setGoogleSettingsMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          google_client_id: googleClientIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Google सेटिंग्स सेव करने में विफल।");
      setSettings(data.settings);
      setGoogleSettingsMsg("✓ Google Client ID सफलतापूर्वक सुरक्षित हो गई!");
      setTimeout(() => setGoogleSettingsMsg(null), 3500);
    } catch (err: any) {
      setGoogleSettingsMsg("त्रुटि: " + (err.message || "सेव विफल"));
    } finally {
      setSavingGoogleSettings(false);
    }
  };

  // Save Firebase Phone Auth Settings
  const handleSaveFirebaseSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFirebaseSettings(true);
    setFirebaseSettingsMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firebase_api_key: firebaseApiKeyInput.trim(),
          firebase_auth_domain: firebaseAuthDomainInput.trim(),
          firebase_project_id: firebaseProjectIdInput.trim(),
          firebase_app_id: firebaseAppIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Firebase सेटिंग्स सेव करने में विफल।");
      setSettings(data.settings);
      setFirebaseSettingsMsg("✓ Firebase Mobile OTP सेटिंग्स सफलतापूर्वक सुरक्षित कर दी गईं!");
      setTimeout(() => setFirebaseSettingsMsg(null), 3500);
    } catch (err: any) {
      setFirebaseSettingsMsg("त्रुटि: " + (err.message || "सेव विफल"));
    } finally {
      setSavingFirebaseSettings(false);
    }
  };

  // Helper for admin authorization headers
  const getAdminAuthHeaders = (): Record<string, string> => {
    const localToken = typeof window !== "undefined" ? localStorage.getItem("dfi_token") : null;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (localToken) headers["Authorization"] = `Bearer ${localToken}`;
    return headers;
  };

  // 1. Request Reset Confirmation OTP
  const handleRequestResetOtp = async () => {
    setRequestingResetOtp(true);
    setResetErrorMsg(null);
    setResetOtpInput("");
    try {
      const res = await fetch("/api/admin/reset/send-otp", {
        method: "POST",
        headers: getAdminAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "OTP भेजने में विफलता आई।");
      }
      setMaskedAdminEmail(data.email || "एडमिन ईमेल");
      setResetStep("otp_sent");
      setShowResetModal(true);
    } catch (err: any) {
      alert(err.message || "त्रुटि हुई।");
    } finally {
      setRequestingResetOtp(false);
    }
  };

  // 2. Download Database Backup as JSON file at any time
  const handleDownloadBackupDirectly = async () => {
    try {
      const localToken = typeof window !== "undefined" ? localStorage.getItem("dfi_token") : null;
      const headers: Record<string, string> = {};
      if (localToken) headers["Authorization"] = `Bearer ${localToken}`;

      const res = await fetch("/api/admin/reset/export", { headers });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "डेटा बैकअप लोड करने में त्रुटि।");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dfi_database_backup_${new Date().toISOString().slice(0, 10)}_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || "बैकअप डाउनलोड करने में त्रुटि आई।");
    }
  };

  // 3. Confirm Reset with OTP and format database
  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOtpInput || resetOtpInput.trim().length !== 6) {
      setResetErrorMsg("कृपया 6-अंकीय सत्यापन कोड दर्ज करें।");
      return;
    }

    setConfirmingReset(true);
    setResetErrorMsg(null);
    try {
      const res = await fetch("/api/admin/reset/confirm", {
        method: "POST",
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({ otp: resetOtpInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "डेटाबेस फ़ॉर्मेट करने में विफलता आई।");
      }

      // Automatically trigger client download of backup archive as .json file
      if (data.backup) {
        const jsonStr = JSON.stringify(data.backup, null, 2);
        const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `dfi_backup_archive_fresh_launch_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }

      setResetSuccessData(data);
      setResetStep("success");

      // Instantly refresh dashboard lists and counters (now clean 0)
      fetchMembers();
      fetchTransactions();
      fetchLoans();
      fetchSettings();
    } catch (err: any) {
      setResetErrorMsg(err.message || "डेटाबेस फ़ॉर्मेट करने में विफलता आई।");
    } finally {
      setConfirmingReset(false);
    }
  };

  // Approve Member Contribution (or Re-approve if rejected)
  const handleApproveContribution = async (id: string) => {
    if (!confirm("क्या आप इस अंशदान को स्वीकार करना चाहते हैं?")) return;
    try {
      const res = await fetch("/api/contributions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contribution_id: id, action: "approve" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "स्वीकार करने में त्रुटि।");
      alert(data.message || "अंशदान स्वीकृत!");
      fetchTransactions();
      fetchAdminStatus();
    } catch (err: any) {
      alert(err.message || "त्रुटि आई।");
    }
  };

  // Reject Member Contribution (Allowed even after 24 hrs or already paid)
  const handleRejectContribution = async (id: string, wasApproved: boolean = false) => {
    const confirmMsg = wasApproved
      ? "⚠️ चेतावनी: यह अंशदान पहले से स्वीकृत है। क्या आप वाकई इसे अस्वीकार (Reject) करना चाहते हैं?\n\nअस्वीकार करने पर यह सदस्य के कुल जमा और कम्युनिटी फंड में से कट जाएगा।"
      : "क्या आप इस अंशदान को अस्वीकार करना चाहते हैं?";
    if (!confirm(confirmMsg)) return;

    const reason = prompt(
      "अस्वीकार करने का कारण दर्ज करें (यह सदस्य को भेजा जाएगा):",
      "अमान्य अथवा फ़र्ज़ी भुगतान स्क्रीनशॉट"
    );
    if (reason === null) return;

    try {
      const res = await fetch("/api/contributions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contribution_id: id, action: "reject", reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "अस्वीकार करने में त्रुटि।");
      alert(data.message || "अंशदान अस्वीकृत कर दिया गया है!");
      fetchTransactions();
      fetchAdminStatus();
    } catch (err: any) {
      alert(err.message || "त्रुटि आई।");
    }
  };

  // Approve Loan Repayment (Manual confirmation)
  const handleApproveLoanRepay = async (loanId: string) => {
    if (!confirm("क्या आप इस सदस्य का लोन चुकता प्रमाण स्वीकार करना चाहते हैं? लोन खाता पूर्ण रूप से बंद (Repaid) हो जाएगा।")) return;
    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loan_id: loanId, action: "admin_approve_repayment" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "स्वीकार करने में विफल।");
      alert(data.message || "लोन चुकता स्वीकृत!");
      fetchLoans();
      fetchAdminStatus();
    } catch (err: any) {
      alert(err.message || "त्रुटि आई।");
    }
  };

  // Reject Member Loan Repayment (Allowed even after 24 hrs or auto-approval or wrong screenshot)
  const handleRejectLoanRepay = async (loanId: string, wasApproved: boolean = false) => {
    const confirmMsg = wasApproved
      ? "⚠️ चेतावनी: यह लोन पहले से स्वीकृत/चुकता (Repaid) है। क्या आप वाकई इसकी अदायगी को अस्वीकार (Reject) करना चाहते हैं?\n\nइससे यह लोन पुनः चालू (Disbursed) हो जाएगा और सदस्य को सही स्क्रीनशॉट भेजना होगा।"
      : "क्या आप इस सदस्य की लोन अदायगी को अस्वीकार करना चाहते हैं?";
    if (!confirm(confirmMsg)) return;

    const reason = prompt(
      "अस्वीकार करने का कारण दर्ज करें (यह सदस्य को ईमेल द्वारा भेजा जाएगा):",
      "अमान्य अथवा फ़र्ज़ी भुगतान स्क्रीनशॉट"
    );
    if (reason === null) return;

    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: loanId,
          action: "admin_reject_repayment",
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "लोन अदायगी अस्वीकार करने में त्रुटि।");
      alert(data.message || "लोन अदायगी स्क्रीनशॉट अस्वीकृत! लोन पुनः सक्रिय (चालू) कर दिया गया है।");
      fetchLoans();
      fetchAdminStatus();
    } catch (err: any) {
      alert(err.message || "त्रुटि आई।");
    }
  };

  // Reject / Cancel Pending Loan Application (by Admin)
  const handleRejectLoanApplication = async (loanId: string) => {
    const reason = prompt(
      "लोन आवेदन अस्वीकार / रद्द करने का कारण दर्ज करें (यह सदस्य को दिखेगा):",
      "कम्युनिटी फंड में पर्याप्त राशि उपलब्ध नहीं है अथवा जानकारी अधूरी है"
    );
    if (reason === null) return;

    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: loanId,
          action: "admin_reject_loan",
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "लोन आवेदन अस्वीकार करने में त्रुटि।");
      alert(data.message || "लोन आवेदन सफलतापूर्वक अस्वीकृत (Reject) कर दिया गया!");
      fetchLoans();
      fetchAdminStatus();
    } catch (err: any) {
      alert(err.message || "त्रुटि आई।");
    }
  };

  // Calculate Remaining Hours until 24h Auto-Approval
  const calcHoursRemaining = (submittedAt?: string) => {
    if (!submittedAt) return "24 घंटे";
    const diffMs = 24 * 60 * 60 * 1000 - (Date.now() - new Date(submittedAt).getTime());
    if (diffMs <= 0) return "0 घंटे (स्वतः स्वीकृत)";
    const hours = Math.ceil(diffMs / (60 * 60 * 1000));
    return `${hours} घंटे शेष`;
  };

  // Initial Fetch
  useEffect(() => {
    fetchAdminStatus();
    fetchMembers();
    fetchTransactions();
    fetchLoans();
    fetchSettings();
  }, []);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(label);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const fetchAdminStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/admin/status");
      if (res.status === 401) {
        router.push("/");
        return;
      }
      const data = await res.json();
      if (data.success) {
        setAdminData(data.admin);
        setRazorpayData(data.razorpay);
        setEmailData(data.email);
        setDatabaseData(data.database);
      }
    } catch (err) {
      console.error("Status fetch error:", err);
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchMembers = async (q: string = "") => {
    setLoadingMembers(true);
    try {
      const url = q ? `/api/admin/members?q=${encodeURIComponent(q)}` : "/api/admin/members";
      const res = await fetch(url);
      if (res.status === 401) {
        router.push("/");
        return;
      }
      const data = await res.json();
      if (data.success) {
        setMembers(data.members || []);
      }
    } catch (err) {
      console.error("Members fetch error:", err);
    } finally {
      setLoadingMembers(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch("/api/contributions");
      if (res.ok) {
        const data = await res.json();
        setContributions(data.contributions || []);
        setTotalPool(data.total_community_pool || 0);
      }
    } catch (err) {
      console.error("Transactions fetch error:", err);
    }
  };

  const fetchLoans = async () => {
    try {
      const res = await fetch("/api/loans");
      if (res.ok) {
        const data = await res.json();
        setLoans(data.loans || []);
      }
    } catch (err) {
      console.error("Loans fetch error:", err);
    }
  };

  // Test Razorpay Connection
  const handleTestRazorpay = async () => {
    setTestingRazorpay(true);
    setRazorpayTestResult(null);
    try {
      const res = await fetch("/api/admin/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_razorpay" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRazorpayTestResult(data.message || "Razorpay API सफलता से कनेक्ट हो गई!");
      } else {
        setRazorpayTestResult(data.error || "Razorpay टेस्ट विफल रहा।");
      }
    } catch {
      setRazorpayTestResult("सर्वर से संपर्क नहीं हो सका।");
    } finally {
      setTestingRazorpay(false);
    }
  };

  // Test Email Service OTP (from .env.local)
  const handleTestEmail = async () => {
    setTestingEmail(true);
    setEmailTestResult(null);
    try {
      const res = await fetch("/api/admin/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_email" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEmailTestResult(`🟢 ${data.message} (Test OTP: ${data.test_otp})`);
      } else {
        setEmailTestResult(`🔴 ${data.error || "ईमेल भेजने में विफल।"}`);
      }
    } catch {
      setEmailTestResult("🔴 सर्वर से संपर्क नहीं हो सका।");
    } finally {
      setTestingEmail(false);
    }
  };

  // Camera Management
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      setCameraStream(stream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      alert("कैमरा चालू करने की अनुमति नहीं मिली।");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        // Auto-compress selfie/photo to max 360x360 at 0.70 quality (~8-12KB)
        const compressed = await compressImage(dataUrl, { maxWidth: 360, maxHeight: 360, quality: 0.7 });
        setFormPhoto(compressed);
        stopCamera();
      }
    }
  };

  const handleFileUpload = async (
    file: File,
    setFile: (base64: string) => void,
    setType: (t: "pdf" | "image") => void,
    setName: (n: string) => void
  ) => {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    setType(isPdf ? "pdf" : "image");
    setName(file.name);

    if (isPdf) {
      const reader = new FileReader();
      reader.onload = (e) => setFile(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      // Auto-compress document scan/photo to max 1200x1200px at 0.75 quality (~40-60KB)
      const compressed = await compressImage(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.75 });
      setFile(compressed);
    }
  };

  // Add Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);

    if (!formName.trim()) {
      setFormMsg({ type: "error", text: "कृपया सदस्य का नाम दर्ज करें।" });
      return;
    }
    if (!formEmail.trim() || !formEmail.includes("@")) {
      setFormMsg({ type: "error", text: "कृपया सदस्य का वैध ईमेल (Gmail) आईडी दर्ज करें।" });
      return;
    }
    if (formMobile.replace(/\D/g, "").length < 10) {
      setFormMsg({ type: "error", text: "कृपया 10-अंकीय मोबाइल नंबर दर्ज करें।" });
      return;
    }
    const cleanAadhaar = formAadhaarNumber.replace(/\D/g, "");
    if (cleanAadhaar.length !== 12) {
      setFormMsg({ type: "error", text: "कृपया 12-अंकों का आधार कार्ड नंबर दर्ज करें।" });
      return;
    }
    const cleanPan = formPanNumber.trim().toUpperCase();
    if (cleanPan && cleanPan.length < 10) {
      setFormMsg({ type: "error", text: "कृपया 10-अंकों का वैध पैन कार्ड नंबर दर्ज करें अथवा इसे खाली छोड़ें।" });
      return;
    }
    if (!formUpiId.trim() && (!formAccountNumber.trim() || !formIfsc.trim()) && !formWalletNumber.trim()) {
      setFormMsg({ type: "error", text: "कृपया बैंक खाता/IFSC, UPI आईडी या फोनपे/जीपे वॉलेट नंबर दर्ज करें।" });
      return;
    }

    setSubmittingMember(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName,
          email: formEmail,
          mobile: formMobile,
          photo: formPhoto,
          aadhaar_number: formAadhaarNumber,
          aadhaar_file: formAadhaarFile,
          aadhaar_file_type: formAadhaarFileType,
          aadhaar_file_name: formAadhaarFileName,
          pan_number: formPanNumber,
          pan_file: formPanFile,
          pan_file_type: formPanFileType,
          pan_file_name: formPanFileName,
          upi_id: formUpiId,
          account_number: formAccountNumber,
          ifsc: formIfsc,
          bank_name: formBankName,
          wallet_number: formWalletNumber,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "सदस्य जोड़ने में त्रुटि।");
      }

      setFormMsg({ type: "success", text: `सदस्य ${formName} सफलतापूर्वक जुड़ गए हैं!` });

      // Reset
      setFormName("");
      setFormEmail("");
      setFormMobile("");
      setFormPhoto("");
      setFormAadhaarNumber("");
      setFormAadhaarFile("");
      setFormPanNumber("");
      setFormPanFile("");
      setFormUpiId("");
      setFormAccountNumber("");
      setFormIfsc("");
      setFormBankName("");
      setFormWalletNumber("");

      fetchMembers();
      setTimeout(() => {
        setActiveTab("members");
        setFormMsg(null);
      }, 1500);
    } catch (err: any) {
      setFormMsg({ type: "error", text: err.message || "त्रुटि हुई।" });
    } finally {
      setSubmittingMember(false);
    }
  };

  // Open Edit
  const openEditModal = (member: Member) => {
    setEditMember(member);
    setEditForm({ ...member });
    setEditMsg(null);
  };

  // Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMember) return;
    setUpdatingMember(true);
    setEditMsg(null);

    try {
      const res = await fetch("/api/admin/members", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "अपडेट विफल रहा।");
      }

      setEditMsg({ type: "success", text: "सदस्य विवरण अपडेट हो गया!" });
      fetchMembers(searchQuery);
      setTimeout(() => {
        setEditMember(null);
      }, 1000);
    } catch (err: any) {
      setEditMsg({ type: "error", text: err.message || "समस्या आई।" });
    } finally {
      setUpdatingMember(false);
    }
  };

  // Delete Member
  const handleDeleteMember = async () => {
    if (!deleteMemberId) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/members?id=${deleteMemberId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMembers((prev) => prev.filter((m) => m._id !== deleteMemberId));
        setDeleteMemberId(null);
      } else {
        alert(data.error || "सदस्य हटाने में त्रुटि।");
      }
    } catch {
      alert("सर्वर त्रुटि।");
    } finally {
      setDeleting(false);
    }
  };

  // Open Disbursal Modal for Loan
  const openDisburseModal = (loan: Loan) => {
    setDisburseModalLoan(loan);
    setDisburseUtr("");
    setDisburseScreenshot("");
    setDisburseNotes("");
    setDisburseMsg(null);
  };

  // Confirm Disbursal with Screenshot
  const handleConfirmDisbursal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseModalLoan) return;

    if (!disburseScreenshot) {
      setDisburseMsg({ type: "error", text: "कृपया सदस्य को भेजे गए पैसे का स्क्रीनशॉट प्रमाण संलग्न करें।" });
      return;
    }

    setDisbursing(true);
    setDisburseMsg(null);

    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: disburseModalLoan._id,
          action: "admin_disburse",
          transaction_utr: disburseUtr,
          payment_screenshot: disburseScreenshot,
          admin_notes: disburseNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "लोन डिस्बर्सल विफल रहा।");
      }

      setDisburseMsg({ type: "success", text: data.message });
      fetchLoans();
      setTimeout(() => {
        setDisburseModalLoan(null);
      }, 1200);
    } catch (err: any) {
      setDisburseMsg({ type: "error", text: err.message || "त्रुटि हुई।" });
    } finally {
      setDisbursing(false);
    }
  };

  // Open Manual Loan Repayment Modal
  const openManualRepayModal = (l: Loan) => {
    const calc = calculateLoanDetails(l);
    setManualRepayLoan(l);
    setManualRepayMsg(null);
    setManualRepayNote("");
    setManualRepayMode("direct_upi");
    if (calc.planType === "installment") {
      setManualRepayType("installment");
      setManualRepayAmount(String(calc.nextEmiAmount || calc.monthlyEmi || calc.remainingBalance));
    } else {
      setManualRepayType("full");
      setManualRepayAmount(String(calc.remainingBalance || l.total_payable || l.requested_amount));
    }
  };

  // Submit Manual Loan Repayment
  const handleManualLoanRepaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualRepayLoan) return;
    const amountNum = Math.round(Number(manualRepayAmount));
    if (!amountNum || amountNum <= 0) {
      setManualRepayMsg({ type: "error", text: "कृपया वैध राशि दर्ज करें।" });
      return;
    }

    setSubmittingManualRepay(true);
    setManualRepayMsg(null);
    try {
      const res = await fetch("/api/loans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: manualRepayLoan._id,
          action: "admin_record_manual_payment",
          amount: amountNum,
          payment_type: manualRepayType,
          payment_mode: manualRepayMode,
          note: manualRepayNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "भुगतान दर्ज करने में विफलता।");
      }
      setManualRepayMsg({ type: "success", text: data.message || "भुगतान सफलतापूर्वक दर्ज हुआ!" });
      fetchLoans();
      setTimeout(() => {
        setManualRepayLoan(null);
      }, 1200);
    } catch (err: any) {
      setManualRepayMsg({ type: "error", text: err.message || "त्रुटि हुई।" });
    } finally {
      setSubmittingManualRepay(false);
    }
  };

  // Dynamic WhatsApp QR & UPI link share for Loan Repayment
  const sendLoanWhatsAppQr = (l: Loan) => {
    const calc = calculateLoanDetails(l);
    const amount = calc.planType === "installment"
      ? (calc.nextEmiAmount || calc.remainingBalance || l.total_payable || l.requested_amount)
      : (calc.remainingBalance || l.total_payable || l.requested_amount);
    
    const upiId = adminUpiInput || settings.admin_upi_id || "sky140052@okaxis";
    const upiName = adminUpiNameInput || settings.admin_upi_name || "DFI इमरजेंसी सेवा";
    const note = `DFI लोन अदायगी - ${l.member_name}`;

    const upiIntent = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiIntent)}`;

    let planInfo = "";
    if (calc.planType === "installment") {
      planInfo = `📋 प्लान: मासिक किश्त (${calc.totalInstallments} माह)\n🔢 किश्त: ${calc.installmentsPaid} पूर्ण, ${calc.installmentsRemaining} शेष\n💰 इस माह की देय किश्त: ₹${amount}\n⚖️ कुल शेष बकाया: ₹${calc.remainingBalance}`;
    } else {
      planInfo = calc.isGracePeriod
        ? `🎉 1 माह में वापसी पर 0% ब्याज छूट लागू!\n💰 कुल देय मूलधन: ₹${amount} (ब्याज ₹0)`
        : `💰 कुल देय: ₹${amount} (मूलधन ₹${l.requested_amount} + ब्याज ₹${calc.totalInterest})`;
    }

    const msg = `नमस्ते ${l.member_name} जी!\nDFI इमरजेंसी सेवा ग्रुप - आपका सक्रिय लोन अदायगी विवरण:\n\n${planInfo}\n\n📱 1-क्लिक UPI भुगतान लिंक:\n${upiIntent}\n\n🖼️ सीधे स्कैन करने हेतु QR कोड:\n${qrUrl}\n\n🌐 ऑनलाइन पोर्टल से 1-क्लिक भुगतान:\n${payLink || "https://bbcc-grup.onrender.com/pay"}?tab=loan_repay\n\n(भुगतान के बाद खाता तुरंत स्वतः अपडेट हो जाएगा)`;

    let waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    if (l.member_mobile) {
      const cleanMobile = l.member_mobile.replace(/\D/g, "");
      if (cleanMobile.length === 10) {
        waUrl = `https://api.whatsapp.com/send?phone=91${cleanMobile}&text=${encodeURIComponent(msg)}`;
      }
    }
    window.open(waUrl, "_blank");
  };

  // Instant Logout
  const handleLogout = async () => {
    await performLogout();
  };

  return (
    <div className="max-w-5xl mx-auto px-2.5 sm:px-5 lg:px-6 py-3 sm:py-6 space-y-4 sm:space-y-6 pb-24 sm:pb-12">
      {/* Top Admin Command Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] sm:text-[11px] font-black tracking-wider flex items-center gap-1 border border-amber-300">
              <span>👑 DFI मास्टर एडमिन कंट्रोल</span>
            </span>
            <span className="text-[11px] text-slate-500 font-semibold">• आपातकालीन सेवा</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            DFI प्रशासनिक नियंत्रण केंद्र (Admin Console)
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            सदस्य KYC सत्यापन, डायरेक्ट UPI जमा रसीद स्वीकृतियां, लोन डिस्बर्सल व सिस्टम सेटिंग्स
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <a
            href="/api/admin/export?type=all"
            download
            className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm active:scale-95"
            title="सदस्य, जमा लेन-देन और लोन का पूरा डेटा एक्सेल फाइल में डाउनलोड करें"
          >
            <Download className="w-3.5 h-3.5" />
            <span>एक्सेल बैकअप (.xlsx)</span>
          </a>

          <button
            onClick={() => {
              fetchAdminStatus();
              fetchMembers(searchQuery);
              fetchTransactions();
              fetchLoans();
              fetchSettings();
            }}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm hover-lift active-press"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">डेटा रिफ्रेश</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 transition shadow-sm hover-lift active-press"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>लॉगआउट</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs - Native Android Segmented Bar */}
      <div className="flex gap-1.5 p-1.5 rounded-2xl bg-slate-200/80 w-full overflow-x-auto no-scrollbar shadow-inner border border-slate-300/50 select-none">
        <button
          onClick={() => {
            setActiveTab("status");
            router.replace("/admin?tab=status", { scroll: false });
          }}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-shrink-0 active-press ${
            activeTab === "status"
              ? "bg-white text-slate-900 shadow-md shadow-slate-300/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Sliders className="w-4 h-4 flex-shrink-0" />
          <span>सिस्टम व सेटिंग्स</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("members");
            router.replace("/admin?tab=members", { scroll: false });
          }}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-shrink-0 active-press ${
            activeTab === "members"
              ? "bg-white text-slate-900 shadow-md shadow-slate-300/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Users className="w-4 h-4 flex-shrink-0" />
          <span>सदस्य सूची ({members.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("transactions");
            router.replace("/admin?tab=transactions", { scroll: false });
          }}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-shrink-0 active-press ${
            activeTab === "transactions"
              ? "bg-white text-slate-900 shadow-md shadow-slate-300/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <CreditCard className="w-4 h-4 flex-shrink-0" />
          <span>जमा स्वीकृतियां</span>
          {contributions.filter((c) => c.status === "pending").length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black animate-pulse">
              {contributions.filter((c) => c.status === "pending").length}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setActiveTab("loans");
            router.replace("/admin?tab=loans", { scroll: false });
          }}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-shrink-0 active-press ${
            activeTab === "loans"
              ? "bg-white text-slate-900 shadow-md shadow-slate-300/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <DollarSign className="w-4 h-4 flex-shrink-0" />
          <span>लोन अप्रूवल ({loans.filter((l) => l.status === "pending").length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("add_member");
            router.replace("/admin?tab=add_member", { scroll: false });
          }}
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-shrink-0 active-press ${
            activeTab === "add_member"
              ? "bg-white text-slate-900 shadow-md shadow-slate-300/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserPlus className="w-4 h-4 flex-shrink-0" />
          <span>+ नया सदस्य</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: SYSTEM INTEGRATIONS (BREVO & RAZORPAY)             */}
      {/* ======================================================== */}
      {activeTab === "status" && (
        <div className="space-y-6 animate-fade-in">
          {/* Top 4-KPI Metric Cards Grid (Mobile First Native Android Look) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Metric 1: Members */}
            <div
              onClick={() => {
                setActiveTab("members");
                router.replace("/admin?tab=members", { scroll: false });
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-blue-400 cursor-pointer transition active:scale-95 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">कुल सदस्य</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{members.length}</div>
              <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">● पंजीकृत सदस्य</div>
            </div>

            {/* Metric 2: Total Pool */}
            <div
              onClick={() => {
                setActiveTab("transactions");
                router.replace("/admin?tab=transactions", { scroll: false });
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-emerald-400 cursor-pointer transition active:scale-95 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">कुल संचित फंड</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-emerald-600">₹{totalPool}</div>
              <div className="text-[11px] text-slate-400 font-semibold mt-0.5">स्वीकृत बचत राशि</div>
            </div>

            {/* Metric 3: Pending Deposit Approvals */}
            <div
              onClick={() => {
                setActiveTab("transactions");
                router.replace("/admin?tab=transactions", { scroll: false });
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-amber-400 cursor-pointer transition active:scale-95 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">लंबित जमा रसीदें</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-amber-600">
                {contributions.filter((c) => c.status === "pending").length}
              </div>
              <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
                {contributions.filter((c) => c.status === "pending").length > 0
                  ? "⚡ समीक्षाधीन स्क्रीनशॉट"
                  : "✓ कोई लंबित नहीं"}
              </div>
            </div>

            {/* Metric 4: Pending Loans */}
            <div
              onClick={() => {
                setActiveTab("loans");
                router.replace("/admin?tab=loans", { scroll: false });
              }}
              className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-indigo-400 cursor-pointer transition active:scale-95 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">लोन आवेदन</span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-indigo-600">
                {loans.filter((l) => l.status === "pending").length}
              </div>
              <div className="text-[11px] text-indigo-600 font-semibold mt-0.5">
                {loans.filter((l) => l.status === "pending").length > 0
                  ? "⚡ डिस्बर्सल हेतु लंबित"
                  : "✓ सामान्य"}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Admin Profile */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                मास्टर एडमिन प्रोफाइल
              </span>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-lg flex items-center justify-center">
                  SA
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">{adminData?.name || "DFI एडमिन"}</h3>
                  <p className="text-xs text-slate-500 font-mono">{adminData?.email}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                डेटाबेस: <span className="font-bold text-emerald-600">Astra DB Serverless</span>
              </div>
            </div>

            {/* Email OTP Service Status - 100% Automatic from .env.local */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  ईमेल OTP सेवा API
                </span>
                <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${emailData?.connected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{emailData?.connected ? "सक्रिय (Active)" : "असक्रिय"}</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{emailData?.details}</p>
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <button
                  onClick={handleTestEmail}
                  disabled={testingEmail}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition disabled:opacity-50"
                >
                  {testingEmail ? "OTP भेजा जा रहा है..." : "ईमेल कनेक्शन टेस्ट करें"}
                </button>
                {emailTestResult && (
                  <div className="p-2 rounded-lg bg-blue-50 text-[11px] font-semibold text-blue-900 break-words">
                    {emailTestResult}
                  </div>
                )}
              </div>
            </div>

            {/* Direct UPI & QR Code Settings Form (Replaces Razorpay Gateway) */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Direct UPI व QR कोड सेटिंग्स
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  0% कमीशन • सीधा बैंक
                </span>
              </div>

              <form onSubmit={handleSaveUpiSettings} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    आपका UPI ID (PhonePe/GPay)
                  </label>
                  <input
                    type="text"
                    required
                    value={adminUpiInput}
                    onChange={(e) => setAdminUpiInput(e.target.value)}
                    placeholder="sky140052@okaxis"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    खाताधारक / ग्रुप नाम
                  </label>
                  <input
                    type="text"
                    value={adminUpiNameInput}
                    onChange={(e) => setAdminUpiNameInput(e.target.value)}
                    placeholder="DFI इमरजेंसी सेवा"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    QR कोड फ़ोटो अपलोड करें (वैकल्पिक)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAdminQrUpload}
                    className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {adminQrCodeInput && (
                    <div className="mt-2 flex items-center gap-2">
                      <img src={adminQrCodeInput} alt="QR Preview" className="w-12 h-12 object-contain rounded-lg border border-slate-200" />
                      <span className="text-[10px] text-emerald-600 font-bold">✓ QR कोड लगा हुआ है</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingUpiSettings}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {savingUpiSettings ? "सेव हो रहा है..." : "UPI सेटिंग्स सेव करें"}
                </button>

                {upiSettingsMsg && (
                  <p className="text-[11px] text-emerald-700 font-bold text-center">
                    {upiSettingsMsg}
                  </p>
                )}
              </form>
            </div>

            {/* WhatsApp Dynamic Amount QR Code Generator & Share */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 border-2 border-emerald-300 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-900 block">
                      WhatsApp डायनामिक QR व पेमेंट लिंक शेयर
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold">
                      सदस्य का नाम व रकम डालकर तुरंत WhatsApp पर QR कोड भेजें
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                  Dynamic UPI QR
                </span>
              </div>

              {/* Form Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    सदस्य चुनें (वैकल्पिक)
                  </label>
                  <select
                    value={waShareMemberId}
                    onChange={(e) => {
                      const mid = e.target.value;
                      setWaShareMemberId(mid);
                      const m = members.find((x) => x._id === mid);
                      if (m) {
                        setWaShareNote(`DFI अंशदान - ${m.name}`);
                      } else {
                        setWaShareNote("मासिक अंशदान बचत");
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="">-- सभी सदस्य / सामान्य --</option>
                    {members.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} {m.mobile ? `(${m.mobile})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    राशि (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={waShareAmount}
                    onChange={(e) => setWaShareAmount(Number(e.target.value))}
                    placeholder="103"
                    className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    उद्देश्य / नोट
                  </label>
                  <input
                    type="text"
                    value={waShareNote}
                    onChange={(e) => setWaShareNote(e.target.value)}
                    placeholder="मासिक अंशदान बचत"
                    className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Dynamic QR Live Preview & Action Buttons */}
              <div className="p-4 rounded-2xl bg-white border border-emerald-200 flex flex-col sm:flex-row items-center gap-4">
                <div className="p-2 bg-slate-50 rounded-xl border border-emerald-100 text-center shrink-0">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                      `upi://pay?pa=${adminUpiInput || "sky140052@okaxis"}&pn=${encodeURIComponent(
                        adminUpiNameInput || "DFI"
                      )}&am=${waShareAmount}&cu=INR&tn=${encodeURIComponent(waShareNote || "DFI")}`
                    )}`}
                    alt="WhatsApp Dynamic QR"
                    className="w-28 h-28 object-contain mx-auto rounded-lg"
                  />
                  <span className="text-[10px] font-black text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full mt-1.5 inline-block">
                    ₹{waShareAmount} फिक्स QR
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 text-center sm:text-left w-full">
                  <div>
                    <h5 className="text-xs font-black text-slate-900">
                      {members.find((m) => m._id === waShareMemberId)?.name
                        ? `${members.find((m) => m._id === waShareMemberId)?.name} जी हेतु ₹${waShareAmount} का QR तैयार है`
                        : `₹${waShareAmount} का डायनामिक QR कोड तैयार है`}
                    </h5>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      WhatsApp पर भेजने पर सदस्य को 1-क्लिक UPI लिंक एवं QR कोड लिंक दोनों प्राप्त होंगे। सदस्य बिना कोई UTR डाले सीधे पे कर सकेंगे।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShareCustomWhatsAppQr}
                      className="flex-1 min-w-[170px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                      <span>WhatsApp पर ₹{waShareAmount} का QR भेजें</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const upiIntent = `upi://pay?pa=${encodeURIComponent(
                          adminUpiInput || "sky140052@okaxis"
                        )}&pn=${encodeURIComponent(
                          adminUpiNameInput || "DFI"
                        )}&am=${waShareAmount}&cu=INR&tn=${encodeURIComponent(waShareNote || "DFI")}`;
                        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiIntent)}`;
                        navigator.clipboard.writeText(qrUrl);
                        setCopiedQrLink(true);
                        setTimeout(() => setCopiedQrLink(false), 2000);
                      }}
                      className="py-2.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
                      title="QR कोड इमेज का लिंक कॉपी करें"
                    >
                      {copiedQrLink ? "✓ कॉपी हो गया" : "QR लिंक कॉपी"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Google 1-Tap & Google Sign-In Settings */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Google 1-Tap ऑटो लॉगिन
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  settings.google_client_id ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}>
                  {settings.google_client_id ? "सक्रिय (Active)" : "असक्रिय"}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-snug">
                उपयोगकर्ता बिना OTP के सीधे 1-टच में अपने Google/Gmail अकाउंट से लॉगिन व रजिस्टर कर सकेंगे।
              </p>

              <form onSubmit={handleSaveGoogleSettings} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Google OAuth Client ID
                  </label>
                  <input
                    type="text"
                    value={googleClientIdInput}
                    onChange={(e) => setGoogleClientIdInput(e.target.value)}
                    placeholder="उदा. 123456789-abc.apps.googleusercontent.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Google Cloud Console से OAuth 2.0 Web Client ID यहाँ पेस्ट करें।
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingGoogleSettings}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {savingGoogleSettings ? "सेव हो रहा है..." : "Google सेटिंग्स सेव करें"}
                </button>

                {googleSettingsMsg && (
                  <p className={`text-[11px] font-bold text-center ${
                    googleSettingsMsg.startsWith("त्रुटि") ? "text-rose-600" : "text-emerald-700"
                  }`}>
                    {googleSettingsMsg}
                  </p>
                )}
              </form>
            </div>

            {/* Render Environment Configuration Status Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Render Environment सुरक्षित प्रबंधन
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  सक्रिय (Render ENV)
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-snug">
                सभी महत्वपूर्ण सेटिंग्स (एडमिन मोबाइल नंबर और Firebase SMS OTP Keys) सीधे Render.com के Environment Variables द्वारा सुरक्षित हैं।
              </p>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-mono space-y-1">
                <div>• <span className="font-bold text-slate-900">ADMIN_MOBILE:</span> Render ENV द्वारा सुरक्षित</div>
                <div>• <span className="font-bold text-slate-900">Firebase Phone Auth:</span> 10,000 SMS OTP/माह मुफ़्त</div>
              </div>
            </div>
          </div>

          {/* Row: System Date & Access Control Center */}
          <div className="p-6 rounded-3xl bg-white border-2 border-slate-300 shadow-md space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black uppercase tracking-wider">
                    मास्टर टाइमिंग व एक्सेस कंट्रोल
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    • आज: <b className="text-slate-900">{currentDay} तारीख</b>
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  सिस्टम कंट्रोल व तारीख सेटिंग्स (Date & Access Controls)
                </h3>
                <p className="text-xs text-slate-500">
                  सदस्य आमंत्रण लिंक, 10 तारीख के बाद जमा अनुमति, व 15 तारीख के बाद लोन चुकता अनुमति को यहाँ से नियंत्रित करें
                </p>
              </div>

              {settingUpdateMsg && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-1.5 animate-pulse">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{settingUpdateMsg}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Control 1: Registration Link */}
              <div className={`p-5 rounded-2xl border transition-all ${
                settings.registration_link_active
                  ? "bg-emerald-50/60 border-emerald-300 shadow-sm"
                  : "bg-slate-50 border-slate-200"
              } space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                    कंट्रोल 1
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    settings.registration_link_active
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}>
                    {settings.registration_link_active ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>पंजीकरण चालू</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 text-rose-600" />
                        <span>पंजीकरण बंद</span>
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-sm">सदस्य पंजीकरण लिंक (/join)</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    जब आप इसे <b>सक्रिय (Active)</b> रखेंगे तभी कोई नया सदस्य लिंक से खुद रजिस्टर हो सकेगा। बंद करने पर लिंक लॉक हो जाता है।
                  </p>
                </div>

                <button
                  onClick={() => handleToggleSetting("registration_link_active", settings.registration_link_active)}
                  disabled={updatingSettingKey === "registration_link_active"}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm ${
                    settings.registration_link_active
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  } disabled:opacity-50`}
                >
                  {updatingSettingKey === "registration_link_active" ? (
                    "बदलाव हो रहा है..."
                  ) : settings.registration_link_active ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>लिंक बंद करें (Deactivate)</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>लिंक चालू करें (Activate)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Control 2: Monthly Deposit After 10th */}
              <div className={`p-5 rounded-2xl border transition-all ${
                settings.allow_deposit_after_10th
                  ? "bg-blue-50/60 border-blue-300 shadow-sm"
                  : "bg-slate-50 border-slate-200"
              } space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                    कंट्रोल 2
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    settings.allow_deposit_after_10th
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-200 text-slate-700"
                  }`}>
                    {settings.allow_deposit_after_10th ? "विशेष अनुमति चालू" : "1-10 केवल (डिफ़ॉल्ट)"}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-sm">10 तारीख के बाद जमा अनुमति</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    सामान्यतः जमा बटन केवल <b>1 से 10 तारीख</b> तक दिखता है। 10 तारीख के बाद यदि किसी सदस्य से जमा लेना हो, तो इसे <b>चालू</b> करें।
                  </p>
                </div>

                <button
                  onClick={() => handleToggleSetting("allow_deposit_after_10th", settings.allow_deposit_after_10th)}
                  disabled={updatingSettingKey === "allow_deposit_after_10th"}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm ${
                    settings.allow_deposit_after_10th
                      ? "bg-slate-800 hover:bg-slate-900 text-white"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  } disabled:opacity-50`}
                >
                  {updatingSettingKey === "allow_deposit_after_10th" ? (
                    "बदलाव हो रहा है..."
                  ) : settings.allow_deposit_after_10th ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>10 के बाद जमा बंद करें (डिफ़ॉल्ट नियम)</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>10 के बाद भी जमा अनुमति दें (Enable)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Control 3: Loan Repayment After 15th */}
              <div className={`p-5 rounded-2xl border transition-all ${
                settings.allow_loan_repay_after_15th
                  ? "bg-indigo-50/60 border-indigo-300 shadow-sm"
                  : "bg-slate-50 border-slate-200"
              } space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                    कंट्रोल 3
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                    settings.allow_loan_repay_after_15th
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-slate-200 text-slate-700"
                  }`}>
                    {settings.allow_loan_repay_after_15th ? "विशेष अनुमति चालू" : "15 तक केवल (डिफ़ॉल्ट)"}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-sm">15 तारीख के बाद लोन चुकता अनुमति</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    लोन चुकता बटन केवल <b>15 तारीख तक</b> दिखता है। 15 तारीख के बाद किसी सदस्य का लोन क्लियर कराने के लिए इसे <b>चालू</b> करें।
                  </p>
                </div>

                <button
                  onClick={() => handleToggleSetting("allow_loan_repay_after_15th", settings.allow_loan_repay_after_15th)}
                  disabled={updatingSettingKey === "allow_loan_repay_after_15th"}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm ${
                    settings.allow_loan_repay_after_15th
                      ? "bg-slate-800 hover:bg-slate-900 text-white"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                  } disabled:opacity-50`}
                >
                  {updatingSettingKey === "allow_loan_repay_after_15th" ? (
                    "बदलाव हो रहा है..."
                  ) : settings.allow_loan_repay_after_15th ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>15 के बाद लोन चुकता बंद करें (डिफ़ॉल्ट)</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>15 के बाद भी लोन चुकता अनुमति दें (Enable)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Control 4: Monthly Deposit Customization & Manual Platform Fee */}
              <div className="p-5 rounded-2xl border bg-amber-50/70 border-amber-300 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                    कंट्रोल 4
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-700" />
                    <span>अंशदान व शुल्क लॉक</span>
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-sm">मासिक अंशदान एवं मेंटेनेंस शुल्क</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    हर महीने सदस्य कितना अंशदान जमा करेंगे और मेंटेनेंस शुल्क (₹0 मुफ़्त, ₹3, ₹5 या कोई भी) कितना रहेगा यहाँ से सेट करें।
                  </p>
                </div>

                <form onSubmit={handleSaveMonthlyAmount} className="space-y-3 pt-1">
                  {/* Field 1: Monthly Deposit Base */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      मूल मासिक बचत अंशदान (₹):
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-sm font-bold text-slate-500">₹</span>
                      <input
                        type="number"
                        min="1"
                        required
                        value={monthlyAmountInput}
                        onChange={(e) => setMonthlyAmountInput(Number(e.target.value))}
                        placeholder="100"
                        className="w-full pl-7 pr-3 py-1.5 bg-white border border-amber-300 rounded-xl text-sm font-black font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  {/* Field 2: Platform / Maintenance Fee (Manual input + Free preset) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-700">
                        मेंटेनेंस / प्लेटफ़ॉर्म शुल्क (₹):
                      </label>
                      <span className="text-[10px] font-bold text-slate-500">
                        {Number(platformFeeInput) === 0 ? "🎉 मुफ़्त (Free)" : `+₹${platformFeeInput}`}
                      </span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-sm font-bold text-slate-500">₹</span>
                      <input
                        type="number"
                        min="0"
                        required
                        value={platformFeeInput}
                        onChange={(e) => setPlatformFeeInput(Math.max(0, Number(e.target.value)))}
                        placeholder="0"
                        className="w-full pl-7 pr-3 py-1.5 bg-white border border-amber-300 rounded-xl text-sm font-black font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => setPlatformFeeInput(0)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                          Number(platformFeeInput) === 0
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50"
                        }`}
                      >
                        ₹0 (मुफ़्त)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformFeeInput(3)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                          Number(platformFeeInput) === 3
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-white text-blue-800 border-blue-300 hover:bg-blue-50"
                        }`}
                      >
                        ₹3 (डिफ़ॉल्ट)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformFeeInput(5)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                          Number(platformFeeInput) === 5
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                            : "bg-white text-indigo-800 border-indigo-300 hover:bg-indigo-50"
                        }`}
                      >
                        ₹5
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformFeeInput(10)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                          Number(platformFeeInput) === 10
                            ? "bg-slate-800 text-white border-slate-800 shadow-sm"
                            : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        ₹10
                      </button>
                    </div>
                  </div>

                  {/* Calculation Preview Box */}
                  <div className="p-2.5 bg-white/95 rounded-xl border border-amber-200 text-[11px] space-y-1.5 font-medium text-slate-700 shadow-sm">
                    <div className="flex justify-between">
                      <span>मूल बचत अंशदान (जमा):</span>
                      <span className="font-bold text-emerald-700">₹{monthlyAmountInput || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>प्लेटफ़ॉर्म मेंटेनेंस शुल्क:</span>
                      <span className={`font-bold ${Number(platformFeeInput) === 0 ? "text-emerald-600" : "text-blue-700"}`}>
                        {Number(platformFeeInput) === 0 ? "₹0 (मुफ़्त - कोई शुल्क नहीं)" : `+₹${platformFeeInput || 0}`}
                      </span>
                    </div>
                    <div className="border-t border-amber-200 pt-1 flex justify-between font-black text-slate-900">
                      <span>सदस्यों को कुल देय:</span>
                      <span className="text-amber-700 text-sm">
                        ₹{(Number(monthlyAmountInput) || 0) + (Number(platformFeeInput) || 0)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic pt-0.5 leading-snug">
                      * सदस्य फंड खाते में केवल मूल राशि (₹{monthlyAmountInput || 0}) क्रेडिट होगी। {Number(platformFeeInput) > 0 ? `₹${platformFeeInput} मेंटेनेंस शुल्क फंड में नहीं जुड़ेगा।` : "मेंटेनेंस शुल्क मुफ़्त है।"}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={savingMonthlyAmount}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-amber-600 hover:bg-amber-700 text-white transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 active-press"
                  >
                    {savingMonthlyAmount ? (
                      "सेव व लॉक हो रहा है..."
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>राशि व शुल्क लॉक व सेव करें (Lock & Save)</span>
                      </>
                    )}
                  </button>

                  {monthlyAmountMsg && (
                    <p className="text-[11px] text-emerald-700 font-bold text-center animate-pulse pt-1">
                      {monthlyAmountMsg}
                    </p>
                  )}
                </form>
              </div>
            </div>
          </div>

          {/* Row 2: Shareable Links Hub (Payment /pay, Loan Apply /loan-apply, Join /join, Anti-Sleep) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Card A: Shareable Payment Link (/pay) */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>सदस्य भुगतान लिंक (Shareable Payment Link - /pay)</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                  24h Auto-Approve
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                यह लिंक WhatsApp पर सदस्यों को भेजें। सदस्य इस लिंक को खोलकर अपना नाम चुनेंगे, और सीधे 1-क्लिक ऑटोमैटिक गेटवे द्वारा <b>₹{(settings.monthly_contribution_amount || 100) + (settings.platform_fee !== undefined ? settings.platform_fee : 3)} (मूल अंशदान ₹{settings.monthly_contribution_amount || 100} {(settings.platform_fee !== undefined ? settings.platform_fee : 3) > 0 ? `+ ₹${settings.platform_fee !== undefined ? settings.platform_fee : 3} मेंटेनेंस शुल्क` : "• शुल्क मुफ़्त"})</b> या <b>लोन किश्त</b> का भुगतान करेंगे (Zero Screenshot • 100% सुरक्षित):
              </p>
              <div className="p-3 bg-white border border-emerald-200 rounded-xl text-xs font-mono font-bold text-slate-800 break-all select-all">
                {payLink || "https://your-site/pay"}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => handleCopy(payLink, "भुगतान लिंक")}
                  className="flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Copy className="w-4 h-4" />
                  <span>लिंक कॉपी करें</span>
                </button>
                <button
                  onClick={() => {
                    const monthlyBase = settings.monthly_contribution_amount || 100;
                    const fee = settings.platform_fee !== undefined ? settings.platform_fee : 3;
                    const totalPay = monthlyBase + fee;
                    const feeLabel = fee === 0 ? "शुल्क मुफ़्त" : `+₹${fee} मेंटेनेंस शुल्क`;
                    const msg = `नमस्ते! DFI इमरजेंसी सेवा ग्रुप - मासिक अंशदान ₹${totalPay} (मूल बचत ₹${monthlyBase} • ${feeLabel}) अथवा लोन किश्त जमा करने हेतु कृपया नीचे दिए गए लिंक पर क्लिक करें और सीधे 1-क्लिक में ऑनलाइन पे करें:\n${payLink}`;
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank");
                  }}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Send className="w-4 h-4" />
                  <span>WhatsApp शेयर</span>
                </button>
                <button
                  onClick={() => window.open(payLink, "_blank")}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-sm transition"
                  title="पेज खोलें"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Card B: Shareable Loan Apply Link (/loan-apply) */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-300 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-purple-600" />
                  <span>लोन आवेदन लिंक (Shareable Loan Apply Link - /loan-apply)</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold">
                  1% मासिक ब्याज
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                यह लिंक सदस्यों को भेजें। सदस्य अपना <b>12-अंकीय आधार नंबर</b> दर्ज करके अपनी कुल संचित बचत, 90% लोन पात्रता देख सकेंगे और 1% ब्याज दर पर तुरंत लोन आवेदन कर सकेंगे:
              </p>
              <div className="p-3 bg-white border border-purple-200 rounded-xl text-xs font-mono font-bold text-slate-800 break-all select-all">
                {loanApplyLink || "https://your-site/loan-apply"}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => handleCopy(loanApplyLink, "लोन आवेदन लिंक")}
                  className="flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-purple-300 hover:bg-purple-50 text-purple-800 font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Copy className="w-4 h-4" />
                  <span>लिंक कॉपी करें</span>
                </button>
                <button
                  onClick={() => {
                    const msg = `नमस्ते! DFI इमरजेंसी सेवा ग्रुप - 1% ब्याज पर लोन प्राप्त करने हेतु कृपया इस लिंक पर क्लिक कर अपना आधार नंबर दर्ज करें और आवेदन करें:\n${loanApplyLink}`;
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank");
                  }}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Send className="w-4 h-4" />
                  <span>WhatsApp शेयर</span>
                </button>
                <button
                  onClick={() => window.open(loanApplyLink, "_blank")}
                  className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-sm transition"
                  title="पेज खोलें"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Invite Member Link Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-blue-700">
                  सदस्य आमंत्रण लिंक (Shareable Self-Add Link)
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  settings.registration_link_active ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                }`}>
                  {settings.registration_link_active ? "सक्रिय (Active)" : "निष्क्रिय (Disabled)"}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                यह लिंक किसी को भी WhatsApp या SMS पर भेजें। सदस्य इस लिंक को खोलकर अपना नाम,
                आधार व बैंक विवरण भरकर <b>स्वयं ग्रुप से जुड़ सकते हैं</b>:
              </p>
              <div className="p-3 bg-white border border-blue-200 rounded-xl text-xs font-mono font-bold text-slate-800 break-all select-all">
                {inviteLink || "https://your-site/join"}
              </div>

              {/* Status & Quick Toggle */}
              <div className="p-3 bg-white/70 border border-blue-100 rounded-xl flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600">
                  वर्तमान स्थिति: <b className={settings.registration_link_active ? "text-emerald-700" : "text-rose-700"}>
                    {settings.registration_link_active ? "पंजीकरण चालू है" : "पंजीकरण बंद है"}
                  </b>
                </span>
                <button
                  onClick={() => handleToggleSetting("registration_link_active", settings.registration_link_active)}
                  disabled={updatingSettingKey === "registration_link_active"}
                  className={`text-[11px] font-bold px-3 py-1 rounded-lg transition ${
                    settings.registration_link_active
                      ? "bg-rose-100 text-rose-800 hover:bg-rose-200"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {settings.registration_link_active ? "लिंक बंद करें" : "लिंक चालू करें"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => handleCopy(inviteLink, "आमंत्रण लिंक")}
                  className="flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-blue-300 hover:bg-blue-50 text-blue-700 font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Copy className="w-4 h-4" />
                  <span>लिंक कॉपी करें</span>
                </button>
                <button
                  onClick={() => {
                    const msg = `नमस्ते! DFI इमरजेंसी सेवा ग्रुप में जुड़ने के लिए कृपया इस लिंक पर क्लिक करके अपना विवरण भरें:\n${inviteLink}`;
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank");
                  }}
                  className="flex-1 min-w-[150px] flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm transition"
                >
                  <Send className="w-4 h-4" />
                  <span>WhatsApp पर भेजें</span>
                </button>
              </div>
            </div>

            {/* Anti-Sleep Keep-Alive Card */}
            <div className="p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  वेबसाइट स्लीप मोड प्रिवेंशन (Anti-Sleep Mode)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>24/7 सक्रिय</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Render का फ्री सर्वर 15 मिनट बाद स्लीप हो जाता है। वेबसाइट को <b>24 घंटे लगातार बिना सोए चालू रखने</b> के लिए
                नीचे दिया गया URL फ्री टूल (<a href="https://cron-job.org" target="_blank" className="text-blue-600 underline font-bold">cron-job.org</a> या <a href="https://uptimerobot.com" target="_blank" className="text-blue-600 underline font-bold">UptimeRobot</a>) में डालकर हर 5 या 10 मिनट का पिंग सेट करें:
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 break-all select-all">
                {keepAliveUrl || "https://your-site/api/keep-alive"}
              </div>
              <button
                onClick={() => handleCopy(keepAliveUrl, "Keep-Alive URL")}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-sm transition"
              >
                <Copy className="w-4 h-4" />
                <span>Keep-Alive URL कॉपी करें</span>
              </button>
            </div>
          </div>

          {/* Row 3: Excel Data Export Center */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-50 border-2 border-emerald-300 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wider">
                    डेटा बैकअप व एक्सेल रिपोर्ट
                  </span>
                  <span className="text-xs font-bold text-emerald-800">
                    • Microsoft Excel (.xlsx) कम्पेटिबल
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  DFI डेटा एक्सेल फाइल डाउनलोड केंद्र (Excel Export Center)
                </h3>
                <p className="text-xs text-slate-600">
                  सभी सदस्यों के विवरण, मासिक जमा लेन-देन, तथा लोन इतिहास को एक्सेल स्प्रेडशीट में सुरक्षित डाउनलोड करें
                </p>
              </div>

              <a
                href="/api/admin/export?type=all"
                download
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md transition hover-lift active-press"
              >
                <Download className="w-4 h-4" />
                <span>मास्टर एक्सेल फाइल (सभी 3 शीट्स एक साथ)</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              {/* Export Option 1: Members */}
              <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm space-y-2 hover-lift transition-all">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  शीट 1: सदस्य डायरेक्टरी
                </span>
                <h4 className="font-bold text-slate-900 text-sm">सभी सदस्य विवरण</h4>
                <p className="text-[11px] text-slate-500 leading-snug">
                  नाम, मोबाइल, ईमेल, आधार, पैन, बैंक खाता संख्या, IFSC, UPI व पंजीकरण तारीख
                </p>
                <a
                  href="/api/admin/export?type=members"
                  download
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>सदस्य एक्सेल डाउनलोड (.xlsx)</span>
                </a>
              </div>

              {/* Export Option 2: Transactions */}
              <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm space-y-2 hover-lift transition-all">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  शीट 2: जमा लेन-देन
                </span>
                <h4 className="font-bold text-slate-900 text-sm">मासिक जमा रिकॉर्ड्स</h4>
                <p className="text-[11px] text-slate-500 leading-snug">
                  सदस्य नाम, जमा तारीख, माह, ₹100 राशि, रेजरपे रेफरेंस ID व पेमेंट स्टेटस
                </p>
                <a
                  href="/api/admin/export?type=contributions"
                  download
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>लेन-देन एक्सेल डाउनलोड (.xlsx)</span>
                </a>
              </div>

              {/* Export Option 3: Loans */}
              <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm space-y-2 hover-lift transition-all">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  शीट 3: लोन व डिस्बर्सल
                </span>
                <h4 className="font-bold text-slate-900 text-sm">लोन एवं रिपेमेंट इतिहास</h4>
                <p className="text-[11px] text-slate-500 leading-snug">
                  आवेदन राशि, 10% कटौती, 1% p.m. ब्याज, बैंक UTR, स्टेटस व चुकता विवरण
                </p>
                <a
                  href="/api/admin/export?type=loans"
                  download
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>लोन इतिहास एक्सेल डाउनलोड (.xlsx)</span>
                </a>
              </div>
            </div>
          </div>

          {/* Row 4: Private Settings - Fresh Public Launch & Database Reset */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-rose-50 via-amber-50/50 to-slate-50 border-2 border-rose-300 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>प्राइवेट सेटिंग्स • डेंजर ज़ोन</span>
                  </span>
                  <span className="text-xs font-bold text-rose-800">
                    • सुरक्षित 100% फ्रेश पब्लिक लॉन्च
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-1 flex items-center gap-2">
                  <span>डेटाबेस रीसेट एवं फ्रेश पब्लिक लॉन्च (Fresh Public Launch & Database Reset)</span>
                </h3>
                <p className="text-xs text-slate-600 max-w-2xl mt-0.5 leading-relaxed">
                  सभी टेस्ट सदस्य, संचित जमा लेन-देन, तथा लोन रिकॉर्ड्स को फ़ॉर्मेट करके पोर्टल को नए सिरे से पब्लिक लॉन्च के लिए सक्रिय करें।
                  फ़ॉर्मेट से ठीक पहले वर्तमान डेटाबेस का <b>संपूर्ण .JSON / JS बैकअप</b> आपके कंप्यूटर पर स्वतः डाउनलोड होगा और एडमिन के ईमेल पर <b>6-अंकीय सत्यापन OTP</b> भेजा जाएगा।
                </p>
              </div>
            </div>

            {/* Preserved Configurations Highlight Box */}
            <div className="p-3.5 rounded-2xl bg-white border border-emerald-300/80 shadow-xs space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>100% सुरक्षित रहेंगी आपकी मुख्य सेटिंग्स (UPI व बैंकिंग नहीं हटेगी):</span>
              </div>
              <p className="text-[11px] text-slate-600 pl-6 leading-relaxed">
                आपकी <b>Admin UPI ID ({settings.admin_upi_id})</b>, <b>QR कोड</b>, <b>बैंक खाता विवरण</b>, <b>मासिक अंशदान (₹{settings.monthly_contribution_amount || 100})</b>, <b>प्लेटफ़ॉर्म मेंटेनेंस शुल्क ({settings.platform_fee === 0 ? "मुफ़्त - ₹0" : `₹${settings.platform_fee}`})</b>, <b>Brevo ईमेल API</b>, तथा <b>मुख्य एडमिन खाता</b> पूरी तरह सुरक्षित और चालू रहेंगे। केवल टेस्ट सदस्य एवं टेस्ट लेन-देन ही साफ़ होंगे।
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadBackupDirectly}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 shadow-sm transition active-press"
              >
                <Download className="w-4 h-4 text-blue-600" />
                <span>1. संपूर्ण डेटाबेस JS / JSON बैकअप डाउनलोड करें</span>
              </button>

              <button
                type="button"
                onClick={handleRequestResetOtp}
                disabled={requestingResetOtp}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white font-black text-xs sm:text-sm shadow-md shadow-rose-600/30 transition hover-lift active-press disabled:opacity-50"
              >
                {requestingResetOtp ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>OTP भेजा जा रहा है...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>2. फ्रेश लॉन्च हेतु OTP भेजें व फ़ॉर्मेट करें</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: MEMBER LIST & SEARCH                              */}
      {/* ======================================================== */}
      {activeTab === "members" && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  fetchMembers(e.target.value);
                }}
                placeholder="नाम, ईमेल, मोबाइल या आधार से खोजें..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  const msg = `नमस्ते! DFI इमरजेंसी सेवा ग्रुप में जुड़ने के लिए कृपया इस लिंक पर क्लिक करके अपना फॉर्म भरें:\n${inviteLink}`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank");
                }}
                className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>WhatsApp पर लिंक भेजें</span>
              </button>

              <button
                onClick={() => handleCopy(inviteLink, "आमंत्रण लिंक")}
                className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>लिंक कॉपी</span>
              </button>

              <a
                href="/api/admin/export?type=members"
                download
                className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 font-bold text-xs transition hover-lift active-press"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>सदस्य एक्सेल डाउनलोड (.xlsx)</span>
              </a>

              <button
                onClick={() => setActiveTab("add_member")}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>नया सदस्य जोड़ें</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Desktop Table View */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-bold text-[11px]">
                    <th className="py-3 px-4">सदस्य</th>
                    <th className="py-3 px-4">ईमेल व मोबाइल</th>
                    <th className="py-3 px-4">आधार व पैन</th>
                    <th className="py-3 px-4">UPI / खाता</th>
                    <th className="py-3 px-4 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {m.photo ? (
                            <img
                              src={m.photo}
                              alt={m.name}
                              className="w-10 h-10 rounded-xl object-cover border"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 font-bold flex items-center justify-center">
                              {m.name.charAt(0)}
                            </div>
                          )}
                          <span className="font-bold text-slate-900">{m.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-slate-800">{m.mobile}</p>
                        <p className="text-[11px] text-slate-400">{m.email}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        <p>Aadhaar: {m.aadhaar_number ? `..${m.aadhaar_number.slice(-4)}` : "—"}</p>
                        <p>PAN: {m.pan_number || "—"}</p>
                      </td>
                      <td className="py-3 px-4 text-[11px]">
                        <p className="text-emerald-700 font-semibold">{m.upi_id || "—"}</p>
                        <p className="text-slate-500">{m.wallet_number || m.account_number || "—"}</p>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openMarkPaymentModal(m)}
                            title="डायरेक्ट जमा मार्क करें"
                            className="p-1.5 px-2 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 flex items-center gap-1 font-bold text-xs border border-emerald-200 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>जमा मार्क</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => sendMemberWhatsAppQr(m)}
                            title="WhatsApp पर ₹103 का QR व पेमेंट लिंक भेजें"
                            className="p-1.5 px-2 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center gap-1 font-bold text-xs border border-teal-200 transition"
                          >
                            <Send className="w-3.5 h-3.5 text-teal-600" />
                            <span>QR भेजें</span>
                          </button>
                          <button
                            onClick={() => setViewMember(m)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(m)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteMemberId(m._id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (Android Native Contacts Feel) */}
            <div className="md:hidden divide-y divide-slate-100 p-2 space-y-3">
              {members.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                  कोई सदस्य नहीं मिला
                </div>
              ) : (
                members.map((m) => (
                  <div
                    key={m._id}
                    className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {m.photo ? (
                          <img
                            src={m.photo}
                            alt={m.name}
                            className="w-11 h-11 rounded-2xl object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-black text-sm flex items-center justify-center">
                            {m.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-black text-slate-900 text-sm">{m.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">{m.mobile}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openMarkPaymentModal(m)}
                          className="py-1 px-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 active:scale-95 flex items-center gap-1 font-bold text-[10px]"
                          title="डायरेक्ट जमा मार्क करें"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>जमा मार्क</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => sendMemberWhatsAppQr(m)}
                          className="py-1 px-2 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 active:scale-95 flex items-center gap-1 font-bold text-[10px]"
                          title="WhatsApp पर QR कोड भेजें"
                        >
                          <Send className="w-3 h-3 text-teal-600" />
                          <span>QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMember(m)}
                          className="p-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 active:scale-95"
                          title="विवरण देखें"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="p-2 rounded-xl bg-slate-200/70 text-slate-700 hover:bg-slate-300 active:scale-95"
                          title="संपादित करें"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteMemberId(m._id)}
                          className="p-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 active:scale-95"
                          title="हटाएं"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Aadhaar:</span>
                        <span className="font-mono font-bold text-slate-700">
                          {m.aadhaar_number ? `••••${m.aadhaar_number.slice(-4)}` : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">UPI ID:</span>
                        <span className="font-mono font-bold text-emerald-700 truncate block">
                          {m.upi_id || m.wallet_number || "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: ADD NEW MEMBER                                     */}
      {/* ======================================================== */}
      {activeTab === "add_member" && (
        <div className="max-w-4xl mx-auto animate-fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 hover-lift transition-all">
            <h2 className="text-xl font-black text-slate-900">नया सदस्य पंजीकृत करें</h2>
            {formMsg && (
              <div
                className={`p-4 rounded-xl text-xs font-bold ${
                  formMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-rose-50 text-rose-800"
                }`}
              >
                {formMsg.text}
              </div>
            )}
            <form onSubmit={handleAddMember} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">नाम *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="राहुल शर्मा"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ईमेल (लॉगिन हेतु) *</label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="member@gmail.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value.replace(/\D/g, ""))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold font-mono"
                  />
                </div>
              </div>

              {/* Photo */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block font-bold text-slate-800">
                  सदस्य फोटो (Live Camera या File Upload) <span className="text-slate-400 font-normal text-xs">(वैकल्पिक / Optional)</span>
                </label>
                {cameraActive ? (
                  <div className="space-y-2">
                    <video ref={videoRef} className="w-64 aspect-video rounded-xl object-cover bg-black" autoPlay playsInline />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="flex gap-2">
                      <button type="button" onClick={capturePhoto} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold">
                        फोटो लें (Auto-Compressed)
                      </button>
                      <button type="button" onClick={stopCamera} className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg font-bold">
                        रद्द करें
                      </button>
                    </div>
                  </div>
                ) : formPhoto ? (
                  <div className="flex items-center gap-3">
                    <img src={formPhoto} alt="Captured" className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-sm" />
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> फोटो सफलतापूर्वक जोड़ी गई
                      </span>
                      <button type="button" onClick={() => setFormPhoto("")} className="text-rose-600 font-bold block hover:underline">हटाएं</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={startCamera} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold">
                      📸 कैमरा चालू करें
                    </button>
                    <label className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold cursor-pointer hover:bg-slate-50">
                      गैलरी से चुनें
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const compressed = await compressImage(f, { maxWidth: 360, maxHeight: 360, quality: 0.7 });
                            setFormPhoto(compressed);
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Aadhaar & PAN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block font-bold text-slate-800">आधार संख्या (12 अंक) *</label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={formAadhaarNumber}
                    onChange={(e) => setFormAadhaarNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456789012"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <label className="block text-slate-600 cursor-pointer text-[11px] font-semibold hover:text-blue-600">
                    आधार फाइल (PDF/JPG) <span className="text-slate-400 font-normal">(वैकल्पिक)</span>: <span className="text-blue-700 font-bold">{formAadhaarFileName || "फाइल चुनें"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, setFormAadhaarFile, setFormAadhaarFileType, setFormAadhaarFileName);
                      }}
                    />
                  </label>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block font-bold text-slate-800">पैन संख्या (10 अंक) <span className="text-slate-400 font-normal text-xs">(वैकल्पिक / Optional)</span></label>
                  <input
                    type="text"
                    maxLength={10}
                    value={formPanNumber}
                    onChange={(e) => setFormPanNumber(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono uppercase focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <label className="block text-slate-600 cursor-pointer text-[11px] font-semibold hover:text-blue-600">
                    पैन फाइल (PDF/JPG) <span className="text-slate-400 font-normal">(वैकल्पिक)</span>: <span className="text-blue-700 font-bold">{formPanFileName || "फाइल चुनें"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, setFormPanFile, setFormPanFileType, setFormPanFileName);
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">UPI ID</label>
                  <input
                    type="text"
                    value={formUpiId}
                    onChange={(e) => setFormUpiId(e.target.value)}
                    placeholder="name@upi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">PhonePe/GPay नंबर</label>
                  <input
                    type="tel"
                    value={formWalletNumber}
                    onChange={(e) => setFormWalletNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">बैंक खाता संख्या</label>
                  <input
                    type="text"
                    value={formAccountNumber}
                    onChange={(e) => setFormAccountNumber(e.target.value)}
                    placeholder="A/C Number"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingMember}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
              >
                {submittingMember ? "सेव हो रहा है..." : "सदस्य सुरक्षित जोड़ें"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: TRANSACTIONS / CONTRIBUTIONS                      */}
      {/* ======================================================== */}
      {activeTab === "transactions" && (
        <div className="space-y-6 animate-fade-in">
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-900">कुल जमा फंड</h3>
              <p className="text-xs text-slate-500">सभी सदस्यों द्वारा जमा कुल राशि</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-3xl font-black text-emerald-600 mr-2">₹{totalPool}</span>
              <button
                type="button"
                onClick={() => openMarkPaymentModal()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition hover-lift active-press"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>+ डायरेक्ट पेमेंट मार्क करें</span>
              </button>
              <a
                href="/api/admin/export?type=contributions"
                download
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition hover-lift active-press"
              >
                <Download className="w-3.5 h-3.5" />
                <span>लेन-देन एक्सेल डाउनलोड (.xlsx)</span>
              </a>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Desktop Table View */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-bold text-[11px]">
                    <th className="py-3 px-4">सदस्य</th>
                    <th className="py-3 px-4">तारीख</th>
                    <th className="py-3 px-4">माह</th>
                    <th className="py-3 px-4">राशि</th>
                    <th className="py-3 px-4">स्क्रीनशॉट प्रमाण</th>
                    <th className="py-3 px-4">स्थिति / 24h ऑटो-अप्रूवल</th>
                    <th className="py-3 px-4 text-right">एडमिन एक्शन</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contributions.map((c) => (
                    <tr key={c._id}>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{c.member_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{c.member_mobile}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {new Date(c.paid_at || c.submitted_at || Date.now()).toLocaleString("hi-IN")}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{c.month}</td>
                      <td className="py-3 px-4 font-black text-emerald-600">₹{c.amount}</td>
                      <td className="py-3 px-4">
                        {c.payment_screenshot ? (
                          <button
                            onClick={() => setPreviewScreenshot(c.payment_screenshot!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition text-xs"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>प्रमाण देखें</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {c.status === "paid" ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            स्वीकृत {c.auto_approved ? "(24h स्वतः)" : "(एडमिन द्वारा)"}
                          </span>
                        ) : c.status === "pending" ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold animate-pulse">
                            ⏳ लंबित ({calcHoursRemaining(c.submitted_at)})
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                            अस्वीकृत
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.status === "pending" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveContribution(c._id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
                            >
                              स्वीकारें
                            </button>
                            <button
                              onClick={() => handleRejectContribution(c._id, false)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition"
                            >
                              अस्वीकारें
                            </button>
                          </div>
                        ) : c.status === "paid" ? (
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-emerald-700 font-bold text-xs">पूर्ण</span>
                            <button
                              onClick={() => handleRejectContribution(c._id, true)}
                              title="फ़र्ज़ी या गलत स्क्रीनशॉट होने पर 24 घंटे बाद भी अस्वीकृत (Reject) करें"
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition active:scale-95 flex items-center gap-1 shadow-xs"
                            >
                              <X className="w-3 h-3 text-rose-600" />
                              <span>अस्वीकारें (Reject)</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-rose-600 font-bold text-xs">अस्वीकृत</span>
                            <button
                              onClick={() => handleApproveContribution(c._id)}
                              title="गलती से अस्वीकृत हुआ हो तो पुनः स्वीकारें"
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition active:scale-95"
                            >
                              पुनः स्वीकारें
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (Android Native Approvals Feel) */}
            <div className="md:hidden divide-y divide-slate-100 p-2 space-y-3">
              {contributions.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                  कोई जमा रसीद नहीं मिली
                </div>
              ) : (
                contributions.map((c) => (
                  <div
                    key={c._id}
                    className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900 text-sm">{c.member_name}</div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{c.member_mobile}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-700">{c.month}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-base font-black text-emerald-600 block">₹{c.amount}</span>
                        <span className="text-[9px] text-slate-400">
                          {new Date(c.paid_at || c.submitted_at || Date.now()).toLocaleDateString("hi-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 text-xs">
                      {/* Screenshot Thumbnail / Proof */}
                      <div>
                        {c.payment_screenshot ? (
                          <button
                            type="button"
                            onClick={() => setPreviewScreenshot(c.payment_screenshot!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 text-blue-700 font-bold border border-blue-200 text-xs active:scale-95"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>स्क्रीनशॉट देखें</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">कोई प्रमाण नहीं</span>
                        )}
                      </div>

                      {/* Status Badge */}
                      <div>
                        {c.status === "paid" ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            स्वीकृत {c.auto_approved ? "(24h स्वतः)" : "(एडमिन)"}
                          </span>
                        ) : c.status === "pending" ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold animate-pulse">
                            ⏳ लंबित ({calcHoursRemaining(c.submitted_at)})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                            अस्वीकृत
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons for Admin on Mobile */}
                    {c.status === "pending" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleApproveContribution(c._id)}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition active:scale-95 flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>स्वीकार करें</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectContribution(c._id, false)}
                          className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>अस्वीकारें</span>
                        </button>
                      </div>
                    ) : c.status === "paid" ? (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span className="text-[11px] text-slate-500">24 घंटे बाद भी निरस्त करें:</span>
                        <button
                          type="button"
                          onClick={() => handleRejectContribution(c._id, true)}
                          className="py-1.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 flex items-center gap-1 shadow-xs"
                        >
                          <X className="w-3.5 h-3.5 text-rose-600" />
                          <span>अस्वीकारें (Reject)</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span className="text-[11px] text-rose-600 truncate max-w-[180px]">
                          कारण: {c.rejection_reason || "अमान्य प्रमाण"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleApproveContribution(c._id)}
                          className="py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 transition active:scale-95"
                        >
                          पुनः स्वीकारें
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: LOANS APPROVAL & DISBURSAL                        */}
      {/* ======================================================== */}
      {activeTab === "loans" && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900">
                  लोन आवेदन एवं डिस्बर्सल प्रबंधन
                </h3>
                <p className="text-xs text-slate-500">
                  सदस्यों के 90% लोन आवेदन, 10% प्रोसेसिंग फीस कटौती, पैसा भेजने के बाद स्क्रीनशॉट प्रूफ संलग्न करें।
                </p>
              </div>
              <a
                href="/api/admin/export?type=loans"
                download
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition hover-lift active-press shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>लोन इतिहास एक्सेल डाउनलोड (.xlsx)</span>
              </a>
            </div>

            {/* Desktop Table View */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-bold text-[11px]">
                    <th className="py-3 px-3">सदस्य</th>
                    <th className="py-3 px-3">आवेदन राशि</th>
                    <th className="py-3 px-3">5% फीस</th>
                    <th className="py-3 px-3">भेजने योग्य (95%)</th>
                    <th className="py-3 px-3">वापसी प्लान व किश्त</th>
                    <th className="py-3 px-3">UPI / भुगतान नंबर</th>
                    <th className="py-3 px-3">स्थिति</th>
                    <th className="py-3 px-3">प्रमाण व PDF</th>
                    <th className="py-3 px-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loans.map((l) => (
                    <tr key={l._id}>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">{l.member_name}</p>
                        <p className="text-[10px] text-slate-400">{l.member_mobile}</p>
                      </td>
                      <td className="py-3 px-3 font-black text-slate-900">₹{l.requested_amount}</td>
                      <td className="py-3 px-3 font-bold text-rose-600">-₹{l.processing_fee_amount}</td>
                      <td className="py-3 px-3 font-black text-emerald-600 text-sm">₹{l.disbursed_amount}</td>
                      <td className="py-3 px-3">
                        {l.repayment_plan_type === "installment" ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-blue-700 block text-xs">
                              {l.installment_months || 6} माह किश्त
                            </span>
                            <span className="text-[10px] text-slate-600 block">
                              ₹{l.monthly_installment_amount || Math.round((l.total_payable || l.requested_amount) / (l.installment_months || 6))}/माह (2% p.m.)
                            </span>
                            {l.status === "disbursed" && (
                              <span className="text-[9px] font-bold text-emerald-600 block">
                                {l.installments_paid_count || 0}/{l.installment_months || 6} किश्त जमा
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 block text-xs">एकमुश्त वापसी</span>
                            <span className="text-[10px] text-emerald-600 block">1 माह में 0% ब्याज छूट</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] font-mono">
                        {l.member_upi || l.member_wallet || "—"}
                      </td>
                      <td className="py-3 px-3">
                        {l.status === "repaid" ? (
                          <div className="space-y-0.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              चुकता (Repaid)
                            </span>
                            {l.repayment_auto_approved && (
                              <span className="block text-[9px] text-slate-400 font-medium">24h स्वतः स्वीकृत</span>
                            )}
                          </div>
                        ) : l.status === "disbursed" ? (
                          l.repayment_status === "pending_approval" ? (
                            <div className="space-y-0.5">
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold animate-pulse">
                                ⏳ चुकता समीक्षाधीन
                              </span>
                              <span className="block text-[9px] text-amber-700">
                                {calcHoursRemaining(l.repayment_submitted_at)}
                              </span>
                            </div>
                          ) : l.repayment_status === "rejected" ? (
                            <div className="space-y-0.5">
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                                अदायगी अस्वीकृत
                              </span>
                              {l.repayment_note && (
                                <span className="block text-[9px] text-rose-600 truncate max-w-[130px]" title={l.repayment_note}>
                                  {l.repayment_note}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                              चालू (Disbursed)
                            </span>
                          )
                        ) : l.status === "pending" ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold animate-pulse">
                            लंबित आवेदन
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                            अस्वीकृत
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          {l.repayment_screenshot ? (
                            <button
                              type="button"
                              onClick={() => setPreviewScreenshot(l.repayment_screenshot!)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 text-[11px] transition shadow-2xs"
                            >
                              <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                              <span>📸 चुकता प्रमाण (सदस्य)</span>
                            </button>
                          ) : null}
                          {l.payment_screenshot ? (
                            <button
                              type="button"
                              onClick={() => setPreviewScreenshot(l.payment_screenshot!)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] transition"
                            >
                              <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                              <span>डिस्बर्सल प्रमाण</span>
                            </button>
                          ) : null}
                          {!l.repayment_screenshot && !l.payment_screenshot && (
                            <span className="text-slate-400 text-xs">—</span>
                          )}

                          {/* PDF Document Buttons */}
                          {(l.status === "disbursed" || l.status === "repaid") && (
                            <div className="flex items-center gap-1 pt-1">
                              <a
                                href={`/api/loans/document?loan_id=${l._id}&type=sanction`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 text-[10px] transition"
                                title="लोन स्वीकृति एवं अनुबंध पत्र (PDF)"
                              >
                                <FileText className="w-3 h-3 text-blue-600" />
                                <span>स्वीकृति (PDF)</span>
                              </a>
                              {l.status === "repaid" && (
                                <a
                                  href={`/api/loans/document?loan_id=${l._id}&type=noc`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 text-[10px] transition"
                                  title="लोन बेबाकी प्रमाण पत्र - NOC (PDF)"
                                >
                                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                  <span>NOC (PDF)</span>
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {l.status === "pending" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openDisburseModal(l)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition shadow-xs"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>स्वीकारें व भेजें</span>
                            </button>
                            <button
                              onClick={() => handleRejectLoanApplication(l._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 shadow-xs"
                              title="लोन आवेदन अस्वीकार (Reject) करें"
                            >
                              <X className="w-3.5 h-3.5 text-rose-600" />
                              <span>अस्वीकारें</span>
                            </button>
                          </div>
                        ) : l.repayment_status === "pending_approval" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveLoanRepay(l._id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
                            >
                              स्वीकारें
                            </button>
                            <button
                              onClick={() => handleRejectLoanRepay(l._id, false)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition"
                            >
                              अस्वीकारें
                            </button>
                          </div>
                        ) : l.status === "repaid" || l.repayment_status === "approved" ? (
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-emerald-700 font-bold text-xs">पूर्ण चुकता</span>
                            <button
                              onClick={() => handleRejectLoanRepay(l._id, true)}
                              title="फ़र्ज़ी या गलत स्क्रीनशॉट होने पर 24 घंटे बाद भी अदायगी निरस्त (Reject) करें"
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition active:scale-95 flex items-center gap-1 shadow-xs"
                            >
                              <X className="w-3 h-3 text-rose-600" />
                              <span>अस्वीकारें (Reject)</span>
                            </button>
                          </div>
                        ) : l.repayment_status === "rejected" ? (
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-rose-600 font-bold text-xs">अस्वीकृत</span>
                            <button
                              onClick={() => handleApproveLoanRepay(l._id)}
                              title="गलती से अस्वीकृत हुआ हो तो पुनः स्वीकारें"
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition active:scale-95"
                            >
                              पुनः स्वीकारें
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openManualRepayModal(l)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs active:scale-95"
                              title="मैन्युअल लोन अदायगी (किश्त / पूरा / नकद) दर्ज करें"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>जमा दर्ज</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => sendLoanWhatsAppQr(l)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 text-xs font-bold transition active:scale-95"
                              title="WhatsApp पर लोन अदायगी QR कोड भेजें"
                            >
                              <Send className="w-3 h-3 text-teal-600" />
                              <span>QR भेजें</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (Android Native Loan Manager) */}
            <div className="md:hidden divide-y divide-slate-100 p-2 space-y-3">
              {loans.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                  कोई लोन आवेदन नहीं मिला
                </div>
              ) : (
                loans.map((l) => (
                  <div
                    key={l._id}
                    className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900 text-sm">{l.member_name}</div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">{l.member_mobile}</div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === "repaid"
                            ? "bg-emerald-100 text-emerald-800"
                            : l.status === "disbursed"
                            ? l.repayment_status === "pending_approval"
                              ? "bg-amber-100 text-amber-800 animate-pulse"
                              : l.repayment_status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-blue-100 text-blue-800"
                            : "bg-amber-100 text-amber-800 animate-pulse"
                        }`}
                      >
                        {l.status === "repaid"
                          ? "चुकता (Repaid)"
                          : l.status === "disbursed"
                          ? l.repayment_status === "pending_approval"
                            ? "चुकता समीक्षाधीन"
                            : l.repayment_status === "rejected"
                            ? "अदायगी अस्वीकृत"
                            : "चालू लोन"
                          : "लंबित आवेदन"}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 bg-white p-2.5 rounded-xl border border-slate-200/60 text-center">
                      <div>
                        <span className="text-[10px] text-slate-400 block">आवेदन</span>
                        <span className="font-bold text-slate-900 text-xs">₹{l.requested_amount}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">5% फीस</span>
                        <span className="font-bold text-rose-600 text-xs">-₹{l.processing_fee_amount}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">भेजने योग्य</span>
                        <span className="font-black text-emerald-600 text-xs">₹{l.disbursed_amount}</span>
                      </div>
                    </div>

                    {/* Repayment Plan Info on Mobile */}
                    <div className="p-2 bg-blue-50/70 rounded-xl border border-blue-200/60 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 font-medium">वापसी प्लान:</span>
                      <span className="font-bold text-blue-800">
                        {l.repayment_plan_type === "installment"
                          ? `${l.installment_months || 6} माह किश्त (₹${l.monthly_installment_amount || 0}/माह)`
                          : "एकमुश्त (1 माह 0% ब्याज)"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>UPI / खाता:</span>
                      <span className="font-mono font-bold text-slate-800">{l.member_upi || l.member_wallet || "—"}</span>
                    </div>

                    {/* Screenshots Section on Mobile */}
                    <div className="space-y-1.5 pt-1">
                      {l.repayment_screenshot && (
                        <button
                          type="button"
                          onClick={() => setPreviewScreenshot(l.repayment_screenshot!)}
                          className="w-full py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 flex items-center justify-center gap-1.5 active:scale-95 transition"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                          <span>📸 सदस्य का चुकता स्क्रीनशॉट देखें</span>
                        </button>
                      )}
                      {l.payment_screenshot && (
                        <button
                          type="button"
                          onClick={() => setPreviewScreenshot(l.payment_screenshot!)}
                          className="w-full py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs flex items-center justify-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
                          <span>📄 एडमिन का डिस्बर्सल स्क्रीनशॉट</span>
                        </button>
                      )}
                    </div>

                    {/* Official Document Buttons on Mobile */}
                    {(l.status === "disbursed" || l.status === "repaid") && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <a
                          href={`/api/loans/document?loan_id=${l._id}&type=sanction`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1.5 px-2 rounded-xl bg-blue-50 text-blue-700 font-bold text-[11px] border border-blue-200 flex items-center justify-center gap-1 active:scale-95 transition"
                        >
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          <span>स्वीकृति (PDF)</span>
                        </a>
                        {l.status === "repaid" ? (
                          <a
                            href={`/api/loans/document?loan_id=${l._id}&type=noc`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1.5 px-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200 flex items-center justify-center gap-1 active:scale-95 transition"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>NOC (PDF)</span>
                          </a>
                        ) : (
                          <div className="py-1.5 px-2 rounded-xl bg-slate-50 text-slate-400 font-medium text-[10px] border border-slate-200 text-center">
                            NOC चुकता पर
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action on Mobile */}
                    {l.status === "pending" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openDisburseModal(l)}
                          className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition active:scale-95 flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>स्वीकारें व भेजें</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectLoanApplication(l._id)}
                          className="w-full py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5 text-rose-600" />
                          <span>अस्वीकारें (Reject)</span>
                        </button>
                      </div>
                    ) : l.repayment_status === "pending_approval" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                        <button
                          type="button"
                          onClick={() => handleApproveLoanRepay(l._id)}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1 active:scale-95"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>चुकता स्वीकारें</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectLoanRepay(l._id, false)}
                          className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 flex items-center justify-center gap-1 active:scale-95"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>अस्वीकारें</span>
                        </button>
                      </div>
                    ) : l.status === "repaid" || l.repayment_status === "approved" ? (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span className="text-[11px] text-slate-500">24 घंटे बाद भी निरस्त करें:</span>
                        <button
                          type="button"
                          onClick={() => handleRejectLoanRepay(l._id, true)}
                          className="py-1.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 flex items-center gap-1 shadow-xs"
                        >
                          <X className="w-3.5 h-3.5 text-rose-600" />
                          <span>अदायगी अस्वीकारें (Reject)</span>
                        </button>
                      </div>
                    ) : l.repayment_status === "rejected" ? (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span className="text-[11px] text-rose-600 truncate max-w-[180px]">
                          कारण: {l.repayment_note || "अमान्य प्रमाण"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleApproveLoanRepay(l._id)}
                          className="py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 transition active:scale-95"
                        >
                          पुनः स्वीकारें
                        </button>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] text-slate-500 font-semibold">सक्रिय लोन बकाया</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openManualRepayModal(l)}
                            className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 active:scale-95 shadow-xs"
                            title="मैन्युअल लोन अदायगी दर्ज करें"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>जमा दर्ज</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => sendLoanWhatsAppQr(l)}
                            className="py-1.5 px-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                            title="WhatsApp पर लोन अदायगी QR कोड भेजें"
                          >
                            <Send className="w-3 h-3 text-teal-600" />
                            <span>QR भेजें</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: DISBURSE LOAN WITH SCREENSHOT PROOF               */}
      {/* ======================================================== */}
      {disburseModalLoan && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200 animate-scale-in glass-panel">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">
                लोन डिस्बर्सल एवं पेमेंट स्क्रीनशॉट अपलोड
              </h3>
              <button onClick={() => setDisburseModalLoan(null)} className="text-xs text-slate-400 hover:text-slate-600">
                ✕ बंद करें
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <p><b>सदस्य:</b> {disburseModalLoan.member_name} ({disburseModalLoan.member_mobile})</p>
              <p><b>UPI / PhonePe:</b> {disburseModalLoan.member_upi || disburseModalLoan.member_wallet || "—"}</p>
              <p><b>कुल आवेदन:</b> ₹{disburseModalLoan.requested_amount}</p>
              <p className="text-rose-600"><b>5% प्रोसेसिंग फीस:</b> -₹{disburseModalLoan.processing_fee_amount}</p>
              <p className="text-emerald-700 font-bold text-sm">
                <b>सदस्य को भेजने योग्य शुद्ध राशि:</b> ₹{disburseModalLoan.disbursed_amount}
              </p>

              {/* Repayment Plan Info */}
              <div className="pt-2 border-t border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">चयनित वापसी प्लान:</span>
                  <span className="font-bold text-blue-700">
                    {disburseModalLoan.repayment_plan_type === "installment"
                      ? `मासिक किश्त (${disburseModalLoan.installment_months || 6} माह • 2% p.m.)`
                      : "एकमुश्त (1 माह 0% ब्याज)"}
                  </span>
                </div>
                {disburseModalLoan.repayment_plan_type === "installment" && (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">मासिक किश्त (EMI):</span>
                    <span className="font-black text-slate-800">
                      ₹{disburseModalLoan.monthly_installment_amount || Math.round((disburseModalLoan.total_payable || disburseModalLoan.requested_amount) / (disburseModalLoan.installment_months || 6))} / माह
                    </span>
                  </div>
                )}
              </div>
            </div>

            {disburseMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-bold ${
                  disburseMsg.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
                }`}
              >
                {disburseMsg.text}
              </div>
            )}

            <form onSubmit={handleConfirmDisbursal} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ट्रांजेक्शन UTR / रेफरेंस नंबर
                </label>
                <input
                  type="text"
                  required
                  value={disburseUtr}
                  onChange={(e) => setDisburseUtr(e.target.value)}
                  placeholder="उदा. UTR123456789"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  पेमेंट स्क्रीनशॉट प्रमाण (Screenshot Proof) *
                </label>
                {disburseScreenshot ? (
                  <div className="space-y-2">
                    <img src={disburseScreenshot} alt="Screenshot" className="max-h-40 rounded-xl border object-contain mx-auto" />
                    <button type="button" onClick={() => setDisburseScreenshot("")} className="text-xs text-rose-600 font-bold block mx-auto">
                      स्क्रीनशॉट बदलें
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 text-slate-500 font-semibold">
                    <span>स्क्रीनशॉट फोटो चुनें (JPEG/PNG)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const compressed = await compressImage(f, { maxWidth: 1000, maxHeight: 1000, quality: 0.75 });
                          setDisburseScreenshot(compressed);
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const lId = disburseModalLoan._id;
                    setDisburseModalLoan(null);
                    handleRejectLoanApplication(lId);
                  }}
                  className="py-3 px-3 sm:px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition active:scale-95 flex items-center justify-center gap-1 shrink-0"
                >
                  <X className="w-4 h-4 text-rose-600" />
                  <span>अस्वीकारें</span>
                </button>
                <button
                  type="submit"
                  disabled={disbursing}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition disabled:opacity-50 text-xs sm:text-sm shadow-xs"
                >
                  {disbursing ? "पुष्टि की जा रही है..." : "पुष्टि करें व लोन चालू करें"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: MANUAL LOAN REPAYMENT (किश्त / पूरा / नकद / UPI)  */}
      {/* ======================================================== */}
      {manualRepayLoan && (() => {
        const calc = calculateLoanDetails(manualRepayLoan);
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 border border-slate-200 animate-scale-in my-auto">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    मैन्युअल लोन अदायगी दर्ज करें
                  </h3>
                  <p className="text-xs text-slate-500">
                    सदस्य {manualRepayLoan.member_name} का लोन खाता अपडेट करें
                  </p>
                </div>
                <button
                  onClick={() => setManualRepayLoan(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Loan Summary Badge */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">प्लान प्रकार:</span>
                  <span className="font-bold text-slate-800">
                    {calc.planType === "installment"
                      ? `मासिक किश्त (${calc.totalInstallments} माह • 2% p.m.)`
                      : "एकमुश्त (1 माह में 0% ब्याज)"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-200/60">
                  <div>
                    <span className="text-[10px] text-slate-400 block">मूलधन</span>
                    <span className="font-bold text-slate-900">₹{manualRepayLoan.requested_amount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">
                      {calc.planType === "installment" ? "कुल देय" : "ब्याज"}
                    </span>
                    <span className="font-bold text-amber-600">
                      ₹{calc.planType === "installment" ? calc.totalPayable : calc.totalInterest}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">शेष बकाया</span>
                    <span className="font-black text-emerald-600">₹{calc.remainingBalance}</span>
                  </div>
                </div>

                {/* Quick Document Download Links */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-500">आधिकारिक दस्तावेज़:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href={`/api/loans/document?loan_id=${manualRepayLoan._id}&type=sanction`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition border border-blue-200"
                    >
                      <FileCheck className="w-3 h-3" />
                      स्वीकृति पत्र (PDF)
                    </a>
                    {manualRepayLoan.status === "repaid" && (
                      <a
                        href={`/api/loans/document?loan_id=${manualRepayLoan._id}&type=noc`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition border border-emerald-200"
                      >
                        <Sparkles className="w-3 h-3" />
                        NOC (PDF)
                      </a>
                    )}
                  </div>
                </div>

                {calc.planType === "installment" && (
                  <>
                    <div className="pt-1.5 border-t border-slate-200/60 flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">
                        किश्त प्रगति: {calc.installmentsPaid} / {calc.totalInstallments} माह पूर्ण
                      </span>
                      <span className="font-bold text-blue-600">
                        EMI: ₹{calc.monthlyEmi} / माह
                      </span>
                    </div>

                    {/* Detailed Installment Schedule Passbook in Modal */}
                    <div className="pt-2 border-t border-slate-200/60">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          किश्त पासबुक (EMI Ledger)
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {(calc.totalInstallments || 0) - (calc.installmentsPaid || 0)} किश्त शेष
                        </span>
                      </div>

                      <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] text-slate-500 font-bold sticky top-0">
                            <tr>
                              <th className="py-1 px-2">#</th>
                              <th className="py-1 px-2">देय तिथि</th>
                              <th className="py-1 px-2">राशि</th>
                              <th className="py-1 px-2">स्थिति</th>
                              <th className="py-1 px-2">भुगतान विवरण</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {generateInstallmentSchedule(manualRepayLoan).map((inst) => (
                              <tr
                                key={inst.installmentNumber}
                                className={
                                  inst.status === "paid"
                                    ? "bg-emerald-50/40"
                                    : inst.status === "due"
                                    ? "bg-amber-50/40"
                                    : ""
                                }
                              >
                                <td className="py-1 px-2 font-bold text-slate-700">#{inst.installmentNumber}</td>
                                <td className="py-1 px-2 text-slate-600 whitespace-nowrap">{inst.dueDate}</td>
                                <td className="py-1 px-2 font-bold text-slate-900 whitespace-nowrap">₹{inst.amount}</td>
                                <td className="py-1 px-2">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                                      inst.status === "paid"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : inst.status === "due"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {inst.status === "paid" ? "जमा" : inst.status === "due" ? "चालू किश्त" : "आगामी"}
                                  </span>
                                </td>
                                <td className="py-1 px-2 text-[10px] text-slate-500 whitespace-nowrap">
                                  {inst.paidDate ? `${inst.paidDate} (${inst.paymentMode || "Online"})` : "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <form onSubmit={handleManualLoanRepaySubmit} className="space-y-3.5">
                {/* 1. Payment Type Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    भुगतान श्रेणी (Payment Type) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {calc.planType === "installment" && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualRepayType("installment");
                          setManualRepayAmount(String(calc.nextEmiAmount || calc.monthlyEmi || 0));
                        }}
                        className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                          manualRepayType === "installment"
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <div>मासिक किश्त</div>
                        <div className="text-[10px] font-normal opacity-90">₹{calc.nextEmiAmount || calc.monthlyEmi}</div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setManualRepayType("full");
                        setManualRepayAmount(String(calc.remainingBalance));
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                        manualRepayType === "full"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div>पूरा चुकता (Full)</div>
                      <div className="text-[10px] font-normal opacity-90">₹{calc.remainingBalance}</div>
                    </button>

                    {calc.planType === "installment" && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualRepayType("foreclosure");
                          setManualRepayAmount(String(calc.foreclosureAmount));
                        }}
                        className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                          manualRepayType === "foreclosure"
                            ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <div>समय पूर्व क्लोजर</div>
                        <div className="text-[10px] font-normal opacity-90">₹{calc.foreclosureAmount}</div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setManualRepayType("partial")}
                      className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                        manualRepayType === "partial"
                          ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div>कस्टम / आंशिक</div>
                      <div className="text-[10px] font-normal opacity-90">अपनी मर्जी से</div>
                    </button>
                  </div>
                </div>

                {/* 2. Amount Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    जमा राशि (Amount in ₹) *
                  </label>
                  <input
                    type="number"
                    value={manualRepayAmount}
                    onChange={(e) => setManualRepayAmount(e.target.value)}
                    required
                    min={1}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                    placeholder="उदा. 1000"
                  />
                  {manualRepayType === "foreclosure" && calc.foreclosureInterestSaved > 0 && (
                    <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                      ⚡ समय पूर्व क्लोजर से सदस्य का ₹{calc.foreclosureInterestSaved} ब्याज माफ हो जाएगा।
                    </p>
                  )}
                </div>

                {/* 3. Payment Mode */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    भुगतान का माध्यम (Payment Mode) *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setManualRepayMode("direct_upi")}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold text-center transition ${
                        manualRepayMode === "direct_upi"
                          ? "bg-blue-50 border-blue-500 text-blue-700 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      डायरेक्ट UPI
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualRepayMode("cash")}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold text-center transition ${
                        manualRepayMode === "cash"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      नकद (Cash)
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualRepayMode("gateway")}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold text-center transition ${
                        manualRepayMode === "gateway"
                          ? "bg-purple-50 border-purple-500 text-purple-700 shadow-2xs"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      बैंक ट्रांसफर
                    </button>
                  </div>
                </div>

                {/* 4. Note */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    टिप्पणी / रसीद नोट (वैकल्पिक)
                  </label>
                  <input
                    type="text"
                    value={manualRepayNote}
                    onChange={(e) => setManualRepayNote(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="उदा. हाथो-हाथ नकद प्राप्त / UTR: 123456"
                  />
                </div>

                {manualRepayMsg && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      manualRepayMsg.type === "success"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-rose-50 text-rose-800 border border-rose-200"
                    }`}
                  >
                    {manualRepayMsg.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    )}
                    <span>{manualRepayMsg.text}</span>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setManualRepayLoan(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={submittingManualRepay}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {submittingManualRepay ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>सत्यापित हो रहा है...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>जमा दर्ज करें (Confirm)</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL: VIEW MEMBER DETAILS                               */}
      {/* ======================================================== */}
      {viewMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6 border border-slate-200 animate-scale-in glass-panel max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900">सदस्य प्रोफाइल व दस्तावेज</h3>
              <button
                onClick={() => setViewMember(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              {viewMember.photo ? (
                <img
                  src={viewMember.photo}
                  alt={viewMember.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-blue-500 shadow-md shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-blue-100 text-blue-700 font-black text-2xl flex items-center justify-center shrink-0">
                  {viewMember.name.charAt(0)}
                </div>
              )}
              <div>
                <h4 className="text-xl font-black text-slate-900">{viewMember.name}</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">📞 {viewMember.mobile}</p>
                <p className="text-xs text-slate-500 font-mono">✉️ {viewMember.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">आधार नंबर</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {viewMember.aadhaar_number || "—"}
                </span>
                {viewMember.aadhaar_file && (
                  <div className="mt-2">
                    <a
                      href={viewMember.aadhaar_file}
                      download={viewMember.aadhaar_file_name || "aadhaar_doc"}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>आधार फाइल डाउनलोड</span>
                    </a>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">पैन कार्ड नंबर</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {viewMember.pan_number || "—"}
                </span>
                {viewMember.pan_file && (
                  <div className="mt-2">
                    <a
                      href={viewMember.pan_file}
                      download={viewMember.pan_file_name || "pan_doc"}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>पैन फाइल डाउनलोड</span>
                    </a>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">UPI / Wallet</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {viewMember.upi_id || viewMember.wallet_number || "—"}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">बैंक खाता व IFSC</span>
                <span className="font-mono font-bold text-slate-900 text-sm block">
                  {viewMember.account_number || "—"}
                </span>
                <span className="font-mono text-slate-500 text-[11px]">
                  {viewMember.bank_name ? `${viewMember.bank_name} • ` : ""}
                  {viewMember.ifsc || ""}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setViewMember(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition"
              >
                बंद करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: EDIT MEMBER DETAILS                               */}
      {/* ======================================================== */}
      {editMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 animate-scale-in glass-panel max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900">सदस्य विवरण एडिट करें</h3>
              <button
                onClick={() => setEditMember(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-bold ${
                  editMsg.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border border-rose-200 text-rose-800"
                }`}
              >
                {editMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">नाम *</label>
                <input
                  type="text"
                  required
                  value={editForm.name || ""}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ईमेल (लॉगिन हेतु) *</label>
                  <input
                    type="email"
                    required
                    value={editForm.email || ""}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">मोबाइल नंबर *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={editForm.mobile || ""}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value.replace(/\D/g, "") })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">आधार नंबर (12 अंक)</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={editForm.aadhaar_number || ""}
                    onChange={(e) => setEditForm({ ...editForm, aadhaar_number: e.target.value.replace(/\D/g, "") })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">पैन कार्ड नंबर (10 अंक/अक्षर)</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={editForm.pan_number || ""}
                    onChange={(e) => setEditForm({ ...editForm, pan_number: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">UPI ID</label>
                  <input
                    type="text"
                    value={editForm.upi_id || ""}
                    onChange={(e) => setEditForm({ ...editForm, upi_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">PhonePe / Google Pay Number</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={editForm.wallet_number || ""}
                    onChange={(e) => setEditForm({ ...editForm, wallet_number: e.target.value.replace(/\D/g, "") })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">बैंक खाता नंबर</label>
                  <input
                    type="text"
                    value={editForm.account_number || ""}
                    onChange={(e) => setEditForm({ ...editForm, account_number: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">IFSC कोड</label>
                  <input
                    type="text"
                    value={editForm.ifsc || ""}
                    onChange={(e) => setEditForm({ ...editForm, ifsc: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">बैंक नाम</label>
                  <input
                    type="text"
                    value={editForm.bank_name || ""}
                    onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditMember(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={updatingMember}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition disabled:opacity-50"
                >
                  {updatingMember ? "अपडेट हो रहा है..." : "विवरण सेव करें"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: DELETE CONFIRMATION                               */}
      {/* ======================================================== */}
      {deleteMemberId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-slate-200 text-center animate-scale-in glass-panel">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">सदस्य को हटाएं?</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                क्या आप वाकई इस सदस्य को हटाना चाहते हैं? यह कार्रवाई अपरिवर्तनीय है।
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setDeleteMemberId(null)}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-50 transition"
              >
                रद्द करें
              </button>
              <button
                onClick={handleDeleteMember}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 font-bold text-xs text-white shadow-md transition disabled:opacity-50"
              >
                {deleting ? "हटाया जा रहा है..." : "हाँ, हटाएं"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Screenshot Zoom Modal */}
      {previewScreenshot && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 animate-scale-in glass-panel">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">लोन भुगतान स्क्रीनशॉट प्रमाण</h4>
              <button onClick={() => setPreviewScreenshot(null)} className="text-xs text-slate-500 font-bold">
                बंद करें ✕
              </button>
            </div>
            <img src={previewScreenshot} alt="Payment Proof" className="max-h-[70vh] w-full object-contain rounded-2xl bg-black" />
          </div>
        </div>
      )}
      {/* Fresh Public Launch & Database Reset Modal with OTP */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-scale-in glass-panel border border-rose-200 my-8">
            {resetStep === "otp_sent" && (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                      <AlertTriangle className="w-6 h-6 text-rose-600" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-base">
                        डेटाबेस फ़ॉर्मेट व फ्रेश लॉन्च सत्यापन
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        एडमिन ईमेल सत्यापन OTP कोड दर्ज करें
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-amber-800">
                    <Mail className="w-4 h-4 text-amber-600" />
                    <span>OTP कोड आपके ईमेल पर भेजा गया है:</span>
                  </p>
                  <p className="text-[11px] font-mono font-bold text-slate-700 pl-5">
                    {maskedAdminEmail}
                  </p>
                  <p className="text-[10px] text-amber-700 pl-5">
                    (यह कोड 10 मिनट तक मान्य है। कृपया अपना Gmail इनबॉक्स व स्पैम फोल्डर देखें)
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 text-center uppercase tracking-wider">
                    6-अंकीय सत्यापन कोड (OTP) दर्ज करें
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={resetOtpInput}
                    onChange={(e) => setResetOtpInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••••"
                    autoFocus
                    className="w-full text-center text-3xl font-mono font-black tracking-[10px] py-3 bg-slate-50 border-2 border-slate-300 rounded-2xl focus:border-rose-500 focus:bg-white focus:outline-none transition shadow-inner text-slate-900"
                  />
                </div>

                <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-[11px] text-rose-800 space-y-1 leading-snug">
                  <p className="font-bold">⚠️ पुष्टि करने पर निम्नलिखित कार्रवाई होगी:</p>
                  <p>1. वर्तमान डेटाबेस का संपूर्ण बैकअप (.json फाइल) तुरंत डाउनलोड होगा।</p>
                  <p>2. सभी टेस्ट सदस्य, जमा अंशदान व लोन रिकॉर्ड्स साफ़ हो जाएंगे।</p>
                  <p>3. आपकी Admin UPI ID, QR कोड, बैंक विवरण व मेंटेनेंस शुल्क सेटिंग्स सुरक्षित रहेंगी।</p>
                </div>

                {resetErrorMsg && (
                  <p className="text-xs text-rose-600 font-bold text-center bg-rose-50 p-2 rounded-lg border border-rose-200">
                    {resetErrorMsg}
                  </p>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    disabled={confirmingReset}
                    className="flex-1 py-3 px-4 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-50 transition"
                  >
                    रद्द करें
                  </button>
                  <button
                    type="submit"
                    disabled={confirmingReset || resetOtpInput.length !== 6}
                    className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm shadow-md shadow-rose-600/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {confirmingReset ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>फ़ॉर्मेट हो रहा है...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        <span>बैकअप डाउनलोड व फ़ॉर्मेट करें</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {resetStep === "success" && (
              <div className="space-y-4 text-center py-2">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-md">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-slate-900">
                    डेटाबेस सफलतापूर्वक फ़ॉर्मेट हो गया!
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    आपका पोर्टल अब 100% फ्रेश पब्लिक लॉन्च के लिए तैयार है।
                  </p>
                </div>

                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-left text-xs space-y-1.5 text-emerald-950">
                  <p className="font-bold text-emerald-800 flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>संपूर्ण बैकअप फ़ाइल (.json) डाउनलोड हो चुकी है</span>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    • संचित बचत फंड: <b>₹0 (शून्य)</b>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    • सदस्य रिकॉर्ड्स: <b>0</b>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    • UPI ID ({settings.admin_upi_id}) व QR कोड: <b>सक्रिय व सुरक्षित</b>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="w-full py-3 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm shadow-md transition"
                >
                  डैशबोर्ड देखें
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: DIRECT MARK PAYMENT (ADMIN MANUAL APPROVAL)       */}
      {/* ======================================================== */}
      {markPaymentMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100 animate-scale-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    डायरेक्ट जमा 'Paid' मार्क करें
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    बिना स्क्रीनशॉट के सदस्य का भुगतान तुरंत सफल करें
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMarkPaymentMember(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selected Member Info */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {markPaymentMember.photo ? (
                  <img
                    src={markPaymentMember.photo}
                    alt={markPaymentMember.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-black text-sm flex items-center justify-center">
                    {markPaymentMember.name.charAt(0)}
                  </div>
                )}
                <div>
                  <div className="font-bold text-slate-900 text-xs">{markPaymentMember.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{markPaymentMember.mobile}</div>
                </div>
              </div>

              {members.length > 1 && (
                <select
                  value={markPaymentMember._id}
                  onChange={(e) => {
                    const found = members.find((m) => m._id === e.target.value);
                    if (found) setMarkPaymentMember(found);
                  }}
                  className="text-[11px] font-bold bg-white border border-slate-200 rounded-lg p-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Feedback Messages */}
            {markPaymentMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  markPaymentMsg.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border border-rose-200 text-rose-800"
                }`}
              >
                {markPaymentMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{markPaymentMsg.text}</span>
              </div>
            )}

            {/* Mark Form */}
            <form onSubmit={handleDirectMarkPayment} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                {/* Month */}
                <div>
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    अंशदान माह (Month) *
                  </label>
                  <input
                    type="month"
                    required
                    value={markPaymentMonth}
                    onChange={(e) => setMarkPaymentMonth(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    जमा राशि (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={markPaymentAmount}
                    onChange={(e) => setMarkPaymentAmount(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Date */}
                <div>
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    भुगतान तिथि (Date) *
                  </label>
                  <input
                    type="date"
                    required
                    value={markPaymentDate}
                    onChange={(e) => setMarkPaymentDate(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    माध्यम (Mode)
                  </label>
                  <select
                    value={markPaymentMode}
                    onChange={(e) => setMarkPaymentMode(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="नकद (Cash / Hand-to-Hand)">नकद (Cash)</option>
                    <option value="PhonePe / Google Pay / UPI">PhonePe / UPI</option>
                    <option value="बैंक ट्रांसफर (NEFT / IMPS)">बैंक ट्रांसफर</option>
                  </select>
                </div>
              </div>

              {/* Note / Remarks */}
              <div>
                <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  टिप्पणी (Note / Remarks)
                </label>
                <input
                  type="text"
                  value={markPaymentNote}
                  onChange={(e) => setMarkPaymentNote(e.target.value)}
                  placeholder="उदा. नकद प्राप्त / एडमिन द्वारा सत्यापित"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMarkPaymentMember(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={submittingMarkPayment}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-md shadow-emerald-500/20 transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {submittingMarkPayment ? (
                    <span>दर्ज हो रहा है...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>✓ 'Paid' मार्क करें</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-300">DFI एडमिन कंसोल लोड हो रहा है...</p>
          </div>
        </div>
      }
    >
      <AdminPageContent />
    </Suspense>
  );
}
