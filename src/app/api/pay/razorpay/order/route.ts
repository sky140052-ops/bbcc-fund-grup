import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { dbFindMemberById } from "@/lib/astra";

export async function POST(req: NextRequest) {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret || key_id.includes("placeholder")) {
    return NextResponse.json(
      { error: "Razorpay पेमेंट गेटवे अभी कॉन्फ़िगर नहीं है।" },
      { status: 503 }
    );
  }

  try {
    const { member_id, amount, payment_type, loan_id } = await req.json();

    if (!member_id || !amount) {
      return NextResponse.json({ error: "सदस्य आईडी और राशि आवश्यक है।" }, { status: 400 });
    }

    const member = await dbFindMemberById(member_id);
    if (!member) {
      return NextResponse.json({ error: "सदस्य रिकॉर्ड नहीं मिला।" }, { status: 404 });
    }

    const rzp = new Razorpay({
      key_id,
      key_secret,
    });

    const parsedAmount = Math.round(Number(amount) * 100); // amount in paise
    const receiptId = `rcpt_${Date.now().toString().slice(-8)}`;

    const order = await rzp.orders.create({
      amount: parsedAmount,
      currency: "INR",
      receipt: receiptId,
      notes: {
        member_id,
        member_name: member.name,
        payment_type: payment_type || "deposit",
        loan_id: loan_id || "",
      },
    });

    return NextResponse.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id,
      member_name: member.name,
      member_email: member.email || "",
      member_mobile: member.mobile || "",
    });
  } catch (err: any) {
    console.error("Razorpay order error:", err);
    return NextResponse.json(
      { error: err?.error?.description || err?.message || "Razorpay ऑर्डर बनाने में विफल।" },
      { status: 500 }
    );
  }
}
