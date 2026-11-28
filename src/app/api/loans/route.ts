import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "../../../lib/auth";
import {
  dbFindLoans,
  dbFindLoanById,
  dbInsertLoan,
  dbUpdateLoan,
  dbFindContributions,
  dbFindMemberById,
  dbGetSystemSettings,
} from "../../../lib/astra";
import { sanitize } from "../../../lib/crypto";
import { Loan } from "../../../lib/types";
import {
  sendLoanApplicationEmail,
  sendLoanDisbursalEmail,
  sendLoanRepaymentNotificationEmail,
} from "../../../lib/email";
import { calculateLoanDetails } from "../../../lib/loanCalculations";

// GET: Fetch loans (All loans or member specific loans)
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = req.cookies.get("bbcc_session")?.value || bearerToken;
  const session = token ? verifyToken(token) : null;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const memberId = url.searchParams.get("member_id");

    const allLoans = await dbFindLoans();

    // 24-Hour Auto-Approval for pending loan repayments
    const now = Date.now();
    for (const l of allLoans) {
      if (l.repayment_status === "pending_approval" && l.repayment_submitted_at) {
        const subTime = new Date(l.repayment_submitted_at).getTime();
        if (now - subTime >= 24 * 60 * 60 * 1000) {
          l.status = "repaid";
          l.repayment_status = "approved";
          l.repayment_auto_approved = true;
          l.repaid_at = new Date(subTime + 24 * 60 * 60 * 1000).toISOString();
          await dbUpdateLoan(l._id, {
            status: "repaid",
            repayment_status: "approved",
            repayment_auto_approved: true,
            repaid_at: l.repaid_at,
          });
          // Send notification email to member
          dbFindMemberById(l.member_id).then((m) => {
            if (m?.email) {
              sendLoanRepaymentNotificationEmail({
                loanId: l._id,
                type: "approved",
                memberName: l.member_name,
                memberEmail: m.email,
                amount: l.total_repaid || l.requested_amount,
              }).catch(console.warn);
            }
          }).catch(console.warn);
        }
      }
    }

    // Attach dynamic interest calculations
    const enrichedLoans = allLoans.map((l) => {
      const calc = calculateLoanDetails(l);
      return {
        ...l,
        interest_accumulated: calc.totalInterest,
        total_payable: calc.totalPayable,
        remaining_balance: calc.remainingBalance,
        elapsed_months: calc.monthsElapsed,
        is_grace_period: calc.isGracePeriod,
        monthly_installment_amount: calc.monthlyEmi || l.monthly_installment_amount,
        next_emi_amount: calc.nextEmiAmount,
        foreclosure_amount: calc.foreclosureAmount,
        foreclosure_interest_saved: calc.foreclosureInterestSaved,
        installments_remaining: calc.installmentsRemaining,
      };
    });

    // Sort newest first
    enrichedLoans.sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime());

    // Target member's loan
    const targetMemberId = memberId || (session.role === "member" ? session.userId : null);
    const memberLoans = targetMemberId
      ? enrichedLoans.filter((l) => l.member_id === targetMemberId)
      : [];

    const activeLoan = memberLoans.find((l) => l.status === "disbursed" || l.status === "pending") || null;

    return NextResponse.json({
      success: true,
      loans: enrichedLoans,
      member_loans: memberLoans,
      active_loan: activeLoan,
    });
  } catch (err: any) {
    console.error("Loans GET error:", err);
    return NextResponse.json({ error: "लोन सूची लोड करने में विफल।" }, { status: 500 });
  }
}

// POST: Member applies for Loan (Max 90% of total deposited amount)
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = req.cookies.get("bbcc_session")?.value || bearerToken;
  const session = token ? verifyToken(token) : null;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const requestedAmount = Math.round(Number(body.amount) || 0);
    const reason = sanitize(body.reason || "आपातकालीन वित्तीय आवश्यकता");

    if (requestedAmount < 10) {
      return NextResponse.json({ error: "कृपया न्यूनतम ₹10 की राशि दर्ज करें।" }, { status: 400 });
    }

    // Check community pool and member's deposited amount
    const allContributions = await dbFindContributions();
    const approvedContributions = allContributions.filter((c) => c.status === "paid");
    const communityTotalDeposited = approvedContributions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

    const memberTotalDeposited = approvedContributions
      .filter((c) => (c.member_id === session.userId || (c as any).user_id === session.userId))
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

    const maxEligibleAmount = communityTotalDeposited;

    if (communityTotalDeposited <= 0) {
      return NextResponse.json(
        { error: "कम्युनिटी फंड में अभी पर्याप्त जमा राशि उपलब्ध नहीं है।" },
        { status: 400 }
      );
    }

    if (requestedAmount > maxEligibleAmount) {
      return NextResponse.json(
        {
          error: `आपकी अधिकतम लोन पात्रता ₹${maxEligibleAmount} है (सभी सदस्यों द्वारा कुल जमा कम्युनिटी फंड के बराबर)।`,
        },
        { status: 400 }
      );
    }

    // Check if member already has an active loan
    const existingLoans = await dbFindLoans({ member_id: session.userId });
    const hasUnresolvedLoan = existingLoans.some((l) => l.status === "pending" || l.status === "disbursed");

    if (hasUnresolvedLoan) {
      return NextResponse.json(
        { error: "आपका पहले से ही एक लोन आवेदन लंबित या सक्रिय है। कृपया पहले उसे पूरा या चुकता करें।" },
        { status: 400 }
      );
    }

    // Fetch member payment details
    const member = await dbFindMemberById(session.userId);

    // Calculate 5% processing fee
    const processingFeePercent = 5;
    const processingFeeAmount = Math.round(requestedAmount * 0.05);
    const disbursedAmount = requestedAmount - processingFeeAmount; // 95% net to member

    // Repayment Plan: One-time or Monthly EMI (2-6 months at 2% p.m.)
    const planType: "onetime" | "installment" = body.repayment_plan_type === "installment" ? "installment" : "onetime";
    const installmentMonths = planType === "installment" ? Math.max(2, Math.min(6, Number(body.installment_months) || 6)) : undefined;
    const totalInterest = installmentMonths ? Math.round(requestedAmount * 0.02 * installmentMonths) : 0;
    const totalPayable = requestedAmount + totalInterest;
    const monthlyEmi = installmentMonths ? Math.round(totalPayable / installmentMonths) : undefined;

    const newLoan: Loan = {
      _id: `loan_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      member_id: session.userId,
      member_name: member?.name || session.name,
      member_mobile: member?.mobile || session.mobile,
      member_upi: member?.upi_id || "",
      member_wallet: member?.wallet_number || "",
      member_account: member?.account_number || "",
      member_ifsc: member?.ifsc || "",
      requested_amount: requestedAmount,
      processing_fee_percent: processingFeePercent,
      processing_fee_amount: processingFeeAmount,
      disbursed_amount: disbursedAmount,
      interest_rate_monthly: planType === "installment" ? 2 : 1,
      repayment_plan_type: planType,
      installment_months: installmentMonths,
      monthly_installment_amount: monthlyEmi,
      installments_paid_count: 0,
      total_payable: totalPayable,
      remaining_balance: totalPayable,
      status: "pending",
      requested_at: new Date().toISOString(),
      reason,
    };

    await dbInsertLoan(newLoan);

    // Trigger Email Notification to Admin & Member
    sendLoanApplicationEmail({
      memberName: newLoan.member_name,
      memberEmail: member?.email,
      requestedAmount,
      disbursedAmount,
      reason,
      totalDeposit: memberTotalDeposited,
      eligibleMax: maxEligibleAmount,
      communityPool: communityTotalDeposited,
    }).catch(console.warn);

    return NextResponse.json({
      success: true,
      message: `₹${requestedAmount} के लोन का आवेदन सफलतापूर्वक दर्ज हो गया है! (5% प्रोसेसिंग शुल्क कटने के बाद आपके खाते में ₹${disbursedAmount} भेजे जाएंगे)।`,
      loan: newLoan,
    });
  } catch (err: any) {
    console.error("Loan application error:", err);
    return NextResponse.json({ error: "लोन आवेदन में त्रुटि।" }, { status: 500 });
  }
}

// PUT: Admin Approves & Disburses with Screenshot OR Member Repays Loan
export async function PUT(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = req.cookies.get("bbcc_session")?.value || bearerToken;
  const session = token ? verifyToken(token) : null;

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { loan_id, action } = body;

    if (!loan_id) {
      return NextResponse.json({ error: "Loan ID आवश्यक है।" }, { status: 400 });
    }

    const loan = await dbFindLoanById(loan_id);
    if (!loan) {
      return NextResponse.json({ error: "लोन रिकॉर्ड नहीं मिला।" }, { status: 404 });
    }

    const memberObj = await dbFindMemberById(loan.member_id);

    // Action 1: Admin Approves & Disburses with Screenshot Proof
    if (action === "admin_disburse") {
      if (session.role !== "admin" && session.role !== "founder") {
        return NextResponse.json({ error: "केवल एडमिन ही लोन डिस्बर्स कर सकते हैं।" }, { status: 403 });
      }

      const transactionUtr = sanitize(body.transaction_utr || "").trim();
      const paymentScreenshot = body.payment_screenshot || "";
      const adminNotes = sanitize(body.admin_notes || "");

      if (!paymentScreenshot) {
        return NextResponse.json(
          { error: "कृपया सदस्य को पैसा भेजने का स्क्रीनशॉट प्रूफ अपलोड/संलग्न करें।" },
          { status: 400 }
        );
      }

      const updates: Partial<Loan> = {
        status: "disbursed",
        disbursed_at: new Date().toISOString(),
        transaction_utr: transactionUtr || `UTR_${Date.now()}`,
        payment_screenshot: paymentScreenshot,
        admin_notes: adminNotes,
      };

      await dbUpdateLoan(loan_id, updates);

      // Trigger Email Notification to Member with Disbursal Proof
      sendLoanDisbursalEmail({
        loanId: loan._id,
        memberName: loan.member_name,
        memberEmail: memberObj?.email,
        requestedAmount: loan.requested_amount,
        disbursedAmount: loan.disbursed_amount,
        processingFee: loan.processing_fee_amount,
        interestRate: loan.interest_rate_monthly,
        utr: transactionUtr || loan.transaction_utr,
        paymentScreenshot,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: `लोन सफलतापूर्वक चालू (Disbursed) कर दिया गया है! पेमेंट स्क्रीनशॉट सभी सदस्यों के लिए उपलब्ध है।`,
        loan: { ...loan, ...updates },
      });
    }

    // Action 2: Member Repays Loan via Direct UPI Screenshot
    if (action === "member_repay") {
      const currentDay = new Date().getDate();
      const settings = await dbGetSystemSettings();
      const isRepayAllowed = (currentDay <= 15) || settings.allow_loan_repay_after_15th || session.role === "admin";
      if (!isRepayAllowed) {
        return NextResponse.json(
          { error: "लोन चुकता करने की निर्धारित तारीख (15 तारीख) निकल चुकी है। कृपया एडमिन से इसे पुनः सक्रिय (Enable) करवाएं।" },
          { status: 403 }
        );
      }

      // Check duplicate pending repayment
      if (loan.repayment_status === "pending_approval") {
        return NextResponse.json(
          { error: "आपका लोन अदायगी स्क्रीनशॉट पहले से समीक्षाधीन है (24 घंटे में स्वतः स्वीकृत)। दोबारा अपलोड नहीं कर सकते।" },
          { status: 400 }
        );
      }

      const calc = calculateLoanDetails(loan);
      const totalAmountPaid = Number(body.amount) || calc.remainingBalance || calc.totalPayable;
      const screenshot = body.repayment_screenshot || "";

      const isAdmin = session.role === "admin" || session.role === "founder";

      const updates: Partial<Loan> = {
        repayment_screenshot: screenshot,
        repayment_submitted_at: new Date().toISOString(),
        total_repaid: totalAmountPaid,
        repayment_status: isAdmin ? "approved" : "pending_approval",
        status: isAdmin ? "repaid" : loan.status,
        repaid_at: isAdmin ? new Date().toISOString() : undefined,
      };

      await dbUpdateLoan(loan_id, updates);

      // Trigger Email Notification
      sendLoanRepaymentNotificationEmail({
        loanId: loan._id,
        type: isAdmin ? "approved" : "pending",
        memberName: loan.member_name,
        memberEmail: memberObj?.email,
        amount: totalAmountPaid,
        screenshotUrl: screenshot,
      }).catch(console.warn);

      const msg = isAdmin
        ? `₹${totalAmountPaid} का लोन चुकता दर्ज कर दिया गया!`
        : `₹${totalAmountPaid} का पेमेंट स्क्रीनशॉट दर्ज हो गया है! एडमिन द्वारा या 24 घंटे में स्वतः (Auto-Approve) चुकता हो जाएगा।`;

      return NextResponse.json({
        success: true,
        message: msg,
        loan: { ...loan, ...updates },
      });
    }

    // Action 2B: Admin Approves Loan Repayment
    if (action === "admin_approve_repayment") {
      if (session.role !== "admin" && session.role !== "founder") {
        return NextResponse.json({ error: "केवल एडमिन ही लोन चुकता स्वीकार कर सकते हैं।" }, { status: 403 });
      }

      const updates: Partial<Loan> = {
        status: "repaid",
        repayment_status: "approved",
        repaid_at: new Date().toISOString(),
        repayment_auto_approved: false,
        repayment_note: "",
      };

      await dbUpdateLoan(loan_id, updates);

      sendLoanRepaymentNotificationEmail({
        loanId: loan._id,
        type: "approved",
        memberName: loan.member_name,
        memberEmail: memberObj?.email,
        amount: loan.total_repaid || loan.requested_amount,
        screenshotUrl: loan.repayment_screenshot,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: "लोन चुकता अनुरोध सफलतापूर्वक स्वीकार कर लिया गया!",
        loan: { ...loan, ...updates },
      });
    }

    // Action 2C: Admin Rejects Loan Repayment (Even after 24 hrs or auto-approval or fake screenshot)
    if (action === "admin_reject_repayment") {
      if (session.role !== "admin" && session.role !== "founder") {
        return NextResponse.json({ error: "केवल एडमिन ही लोन अदायगी अस्वीकृत कर सकते हैं।" }, { status: 403 });
      }

      const cleanReason = sanitize(body.reason || "अमान्य अथवा फ़र्ज़ी भुगतान स्क्रीनशॉट");
      const updates: Partial<Loan> = {
        status: "disbursed", // Revert back to active loan
        repayment_status: "rejected",
        repayment_auto_approved: false,
        repayment_note: cleanReason,
        repaid_at: "",
        total_repaid: 0,
      };

      await dbUpdateLoan(loan_id, updates);

      sendLoanRepaymentNotificationEmail({
        loanId: loan._id,
        type: "rejected",
        memberName: loan.member_name,
        memberEmail: memberObj?.email,
        amount: loan.total_repaid || loan.requested_amount,
        rejectionReason: cleanReason,
        screenshotUrl: loan.repayment_screenshot,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: "लोन अदायगी स्क्रीनशॉट अस्वीकृत (Reject) कर दिया गया है। लोन पुनः चालू (Disbursed) कर दिया गया है।",
        loan: { ...loan, ...updates },
      });
    }

    // Action 2D: Admin Records Manual Loan Repayment (Cash, Direct UPI, Bank Transfer)
    if (action === "admin_record_manual_payment") {
      if (session.role !== "admin" && session.role !== "founder") {
        return NextResponse.json({ error: "केवल एडमिन ही मैन्युअल भुगतान दर्ज कर सकते हैं।" }, { status: 403 });
      }

      const amountPaid = Math.round(Number(body.amount) || 0);
      if (amountPaid <= 0) {
        return NextResponse.json({ error: "कृपया वैध भुगतान राशि दर्ज करें।" }, { status: 400 });
      }

      const paymentType: "installment" | "full" | "foreclosure" | "partial" =
        body.payment_type === "full"
          ? "full"
          : body.payment_type === "foreclosure"
          ? "foreclosure"
          : body.payment_type === "partial"
          ? "partial"
          : "installment";

      const paymentMode: "gateway" | "direct_upi" | "cash" =
        body.payment_mode === "cash"
          ? "cash"
          : body.payment_mode === "gateway"
          ? "gateway"
          : "direct_upi";
      const paymentNote = sanitize(body.note || "");
      const nowIso = new Date().toISOString();

      const currentRepaid = Math.round(Number(loan.total_repaid) || 0);
      const newTotalRepaid = currentRepaid + amountPaid;

      // Calculate details
      const calc = calculateLoanDetails(loan);
      const newRemainingBalance = Math.max(0, calc.remainingBalance - amountPaid);

      // New installment count if installment
      let newInstallmentsPaid = loan.installments_paid_count || 0;
      if (loan.repayment_plan_type === "installment") {
        if (paymentType === "installment") {
          newInstallmentsPaid = Math.min(calc.totalInstallments || 6, (loan.installments_paid_count || 0) + 1);
        } else if (calc.monthlyEmi) {
          newInstallmentsPaid = Math.min(calc.totalInstallments || 6, Math.max((loan.installments_paid_count || 0), Math.floor(newTotalRepaid / calc.monthlyEmi)));
        }
      }

      // Is it fully closed?
      const isFullySettled = newRemainingBalance <= 0 || paymentType === "full" || (paymentType === "foreclosure" && amountPaid >= calc.foreclosureAmount);

      const historyEntry = {
        _id: `repay_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        amount: amountPaid,
        date: nowIso,
        type: paymentType,
        payment_mode: paymentMode,
        note: paymentNote || `एडमिन द्वारा मैन्युअल दर्ज (${paymentMode === "cash" ? "नकद" : paymentMode === "direct_upi" ? "डायरेक्ट UPI" : "बैंक ट्रांसफर"})`,
      };

      const existingHistory = Array.isArray(loan.repayments_history) ? loan.repayments_history : [];

      const updates: Partial<Loan> = {
        total_repaid: newTotalRepaid,
        remaining_balance: isFullySettled ? 0 : newRemainingBalance,
        installments_paid_count: isFullySettled ? (loan.installment_months || 1) : newInstallmentsPaid,
        status: isFullySettled ? "repaid" : loan.status,
        repayment_status: "approved",
        repaid_at: isFullySettled ? nowIso : loan.repaid_at,
        repayment_verified_at: nowIso,
        repayment_note: isFullySettled ? "लोन पूर्ण चुकता" : `आंशिक जमा: ₹${amountPaid}`,
        repayments_history: [...existingHistory, historyEntry],
      };

      await dbUpdateLoan(loan_id, updates);

      // Trigger email receipt
      if (memberObj?.email) {
        sendLoanRepaymentNotificationEmail({
          loanId: loan._id,
          type: "approved",
          memberName: loan.member_name,
          memberEmail: memberObj.email,
          amount: amountPaid,
        }).catch(console.warn);
      }

      return NextResponse.json({
        success: true,
        message: isFullySettled
          ? `✓ ₹${amountPaid} का भुगतान दर्ज हुआ! सदस्य ${loan.member_name} का लोन पूर्ण चुकता (Closed) हो गया है।`
          : `✓ ₹${amountPaid} का भुगतान दर्ज हुआ! शेष बकाया: ₹${newRemainingBalance}`,
        loan: { ...loan, ...updates },
      });
    }

    // Action 3: Admin Rejects Pending Loan Application
    if (action === "admin_reject" || action === "admin_reject_loan" || action === "admin_reject_application") {
      if (session.role !== "admin" && session.role !== "founder") {
        return NextResponse.json({ error: "केवल एडमिन ही लोन आवेदन अस्वीकृत कर सकते हैं।" }, { status: 403 });
      }

      if (loan.status !== "pending") {
        return NextResponse.json(
          { error: `केवल लंबित (Pending) लोन आवेदन ही अस्वीकृत किए जा सकते हैं। वर्तमान स्थिति: ${loan.status}` },
          { status: 400 }
        );
      }

      const cleanReason = sanitize(body.reason || "एडमिन द्वारा आवेदन अस्वीकृत किया गया");
      const updates: Partial<Loan> = {
        status: "rejected",
        admin_notes: cleanReason,
        rejection_reason: cleanReason,
      };

      await dbUpdateLoan(loan_id, updates);

      return NextResponse.json({
        success: true,
        message: "लोन आवेदन सफलतापूर्वक अस्वीकृत (Reject) कर दिया गया है।",
        loan: { ...loan, ...updates },
      });
    }

    // Action 4: Member Cancels Pending Loan Application
    if (action === "member_cancel" || action === "member_cancel_loan") {
      const isOwner = loan.member_id === session.userId;
      const isAdmin = session.role === "admin" || session.role === "founder";

      if (!isOwner && !isAdmin) {
        return NextResponse.json({ error: "आप इस लोन आवेदन को रद्द करने के लिए अधिकृत नहीं हैं।" }, { status: 403 });
      }

      if (loan.status !== "pending") {
        return NextResponse.json(
          { error: `केवल लंबित (Pending) लोन ही रद्द किया जा सकता है। वर्तमान स्थिति: ${loan.status}` },
          { status: 400 }
        );
      }

      const cleanReason = isOwner ? "सदस्य द्वारा स्वयं रद्द किया गया (Cancelled by member)" : "एडमिन द्वारा रद्द किया गया";
      const updates: Partial<Loan> = {
        status: "cancelled",
        admin_notes: cleanReason,
        rejection_reason: cleanReason,
      };

      await dbUpdateLoan(loan_id, updates);

      return NextResponse.json({
        success: true,
        message: "लोन आवेदन सफलतापूर्वक रद्द (Cancel) कर दिया गया है। आप आवश्यकता पड़ने पर नया आवेदन कर सकते हैं।",
        loan: { ...loan, ...updates },
      });
    }

    return NextResponse.json({ error: "अमान्य एक्शन।" }, { status: 400 });
  } catch (err: any) {
    console.error("Loan PUT error:", err);
    return NextResponse.json({ error: "लोन प्रक्रिया में त्रुटि।" }, { status: 500 });
  }
}
