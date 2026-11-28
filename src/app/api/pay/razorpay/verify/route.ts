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

      const repayAmount = Number(amount) || loan.total_payable || loan.requested_amount;

      await dbUpdateLoan(loan_id, {
        status: "repaid",
        repayment_status: "approved",
        repayment_auto_approved: true,
        repaid_at: now.toISOString(),
        total_repaid: repayAmount,
        repayment_razorpay_id: razorpay_payment_id,
        repayment_note: "Razorpay Verified Payment",
      });

      sendLoanRepaymentNotificationEmail({
        type: "approved",
        memberName: member.name,
        memberEmail: member.email,
        amount: repayAmount,
      }).catch(console.warn);

      return NextResponse.json({
        success: true,
        message: `₹${repayAmount} का लोन चुकता Razorpay द्वारा सफलतापूर्वक सत्यापित हो गया! लोन खाता बंद कर दिया गया है।`,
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
