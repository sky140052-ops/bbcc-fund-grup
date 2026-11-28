import { NextRequest, NextResponse } from "next/server";
import { dbFindLoanById } from "@/lib/astra";
import { generateLoanSanctionDocumentHtml, generateLoanNocDocumentHtml } from "@/lib/loanDocuments";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const loanId = searchParams.get("loan_id");
    const docType = searchParams.get("type") || "sanction"; // "sanction" | "noc"

    if (!loanId) {
      return new NextResponse("लोन आईडी (loan_id) आवश्यक है।", { status: 400 });
    }

    const loan = await dbFindLoanById(loanId);
    if (!loan) {
      return new NextResponse("लोन रिकॉर्ड नहीं मिला।", { status: 404 });
    }

    const host = `${req.headers.get("x-forwarded-proto") || "https"}://${req.headers.get("host") || "bbcc-grup.onrender.com"}`;

    let html = "";
    if (docType === "noc") {
      html = generateLoanNocDocumentHtml(loan, host);
    } else {
      html = generateLoanSanctionDocumentHtml(loan, host);
    }

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (err: any) {
    console.error("Loan document error:", err);
    return new NextResponse("दस्तावेज तैयार करने में त्रुटि हुई।", { status: 500 });
  }
}
