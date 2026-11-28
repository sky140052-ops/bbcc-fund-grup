import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  dbFindMemberById,
  dbFindContributions,
  dbInsertContribution,
  dbUpdateContribution,
  dbFindLoanById,
  dbUpdateLoan,
} from "@/lib/astra";
import { sendDepositNotificationEmail, sendLoanRepaymentNotificationEmail } from "@/lib/email";
import { Contribution } from "@/lib/types";
import { calculateLoanDetails } from "@/lib/loanCalculations";

export async function POST(req: NextRequest) {
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_secret) {
    return NextResponse.json({ error: "Razorpay Secret उपलब्ध नहीं है।" }, { status: 500 });
  }

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      member_id,
      amount,
      payment_type,
      loan_id,
    } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !member_id) {
      return NextResponse.json({ error: "अपूर्ण सत्यापन डेटा।" }, { status: 400 });
    }

    // Verify HMAC SHA256 Signature
    const bodyToSign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", key_secret)
      .update(bodyToSign)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json(
        { error: "अमान्य डिजिटल हस्ताक्षर! भुगतान सत्यापन विफल।" },
        { status: 400 }
      );
    }

    const member = await dbFindMemberById(member_id);
    if (!member) {
      return NextResponse.json({ error: "सदस्य नहीं मिला।" }, { status: 404 });
    }

    const now = new Date();

    // 1. Process Deposit Contribution
    if (payment_type === "deposit") {
      const month = now.toLocaleString("hi-IN", { month: "long", year: "numeric" });
      const allContributions = await dbFindContributions();
      const existing = allContributions.find(
        (c) => (c.member_id === member_id || (c as any).user_id === member_id) && c.month === month
      );

      const depositAmount = Number(amount) || 100;

      if (existing) {
        await dbUpdateContribution(existing._id, {
          status: "paid",
          paid_at: now.toISOString(),
          approved_at: now.toISOString(),
          auto_approved: true,
          razorpay_order_id,
          razorpay_payment_id,
        });
      } else {
        const newRecord: Contribution = {
          _id: `cntr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          member_id,
          member_name: member.name,
          member_mobile: member.mobile,
          month,
          amount: depositAmount,
          paid_at: now.toISOString(),
          status: "paid",
          approved_at: now.toISOString(),
          auto_approved: true,
          razorpay_order_id,
          razorpay_payment_id,
        };
        await dbInsertContribution(newRecord);
      }

      sendDepositNotificationEmail({
        type: "approved",
        memberName: member.name,
        memberEmail: member.email,
        amount: depositAmount,
        month,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: `₹${depositAmount} का मासिक बचत अंशदान Razorpay द्वारा सफलतापूर्वक जमा हो गया! रसीद ईमेल कर दी गई है।`,
        payment_id: razorpay_payment_id,
      });
    }

    // 2. Process Loan Repayment
    if (payment_type === "loan_repay" && loan_id) {
      const loan = await dbFindLoanById(loan_id);
      if (!loan) {
        return NextResponse.json({ error: "लोन रिकॉर्ड नहीं मिला।" }, { status: 404 });
      }

      const calc = calculateLoanDetails(loan);
      const repayAmount = Math.round(Number(amount) || calc.remainingBalance || loan.requested_amount);
      const currentRepaid = Math.round(Number(loan.total_repaid) || 0);
      const newTotalRepaid = currentRepaid + repayAmount;
      const newRemainingBalance = Math.max(0, calc.remainingBalance - repayAmount);

      const isFullySettled =
        newRemainingBalance <= 0 ||
        repayAmount >= calc.foreclosureAmount ||
        repayAmount >= calc.totalPayable;

      let newInstallmentsPaid = loan.installments_paid_count || 0;
      if (loan.repayment_plan_type === "installment" && calc.monthlyEmi) {
        newInstallmentsPaid = Math.min(
          calc.totalInstallments || 6,
          Math.floor(newTotalRepaid / calc.monthlyEmi)
        );
      }

      const historyEntry: {
        _id: string;
        amount: number;
        date: string;
        type: "installment" | "full" | "foreclosure" | "partial";
        payment_mode: "gateway" | "direct_upi" | "cash";
        note?: string;
      } = {
        _id: `repay_rzp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        amount: repayAmount,
        date: now.toISOString(),
        type: isFullySettled ? "foreclosure" : "installment",
        payment_mode: "gateway",
        note: `Razorpay Online Payment (Txn: ${razorpay_payment_id})`,
      };

      const existingHistory = Array.isArray(loan.repayments_history) ? loan.repayments_history : [];

      await dbUpdateLoan(loan_id, {
        status: isFullySettled ? "repaid" : loan.status,
        repayment_status: "approved",
        repayment_auto_approved: true,
        repaid_at: isFullySettled ? now.toISOString() : loan.repaid_at,
        total_repaid: newTotalRepaid,
        remaining_balance: isFullySettled ? 0 : newRemainingBalance,
        installments_paid_count: isFullySettled ? (loan.installment_months || 1) : newInstallmentsPaid,
        repayment_razorpay_id: razorpay_payment_id,
        repayment_note: isFullySettled ? "Razorpay द्वारा पूर्ण चुकता" : `Razorpay किश्त भुगतान: ₹${repayAmount}`,
        repayments_history: [...existingHistory, historyEntry],
      });

      sendLoanRepaymentNotificationEmail({
        loanId: loan._id,
        type: "approved",
        memberName: member.name,
        memberEmail: member.email,
        amount: repayAmount,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: isFullySettled
          ? `₹${repayAmount} का लोन चुकता Razorpay द्वारा सफलतापूर्वक सत्यापित हो गया! लोन खाता बंद कर दिया गया है।`
          : `₹${repayAmount} की किश्त Razorpay द्वारा सफलतापूर्वक दर्ज हुई! शेष बकाया: ₹${newRemainingBalance}`,
        payment_id: razorpay_payment_id,
      });
    }

    return NextResponse.json({ error: "अमान्य भुगतान प्रकार।" }, { status: 400 });
  } catch (err: any) {
    console.error("Razorpay verify error:", err);
    return NextResponse.json(
      { error: err?.message || "भुगतान सत्यापन में आंतरिक त्रुटि।" },
      { status: 500 }
    );
  }
}
