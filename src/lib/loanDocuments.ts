import { Loan } from "./types";
import { calculateLoanDetails, generateInstallmentSchedule } from "./loanCalculations";

/**
 * Generates an official, print-ready A4 Loan Sanction Letter & Agreement HTML
 */
export function generateLoanSanctionDocumentHtml(loan: Loan, hostUrl: string = "https://bbcc-grup.onrender.com"): string {
  const calc = calculateLoanDetails(loan);
  const schedule = generateInstallmentSchedule(loan);
  const docNumber = `DFI-SANCTION-${new Date().getFullYear()}-${loan._id.slice(-6).toUpperCase()}`;
  const disbursalDateStr = loan.disbursed_at
    ? new Date(loan.disbursed_at).toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });

  const qrVerifyUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    `${hostUrl}/api/loans/document?loan_id=${loan._id}&type=sanction`
  )}`;

  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>लोन स्वीकृति एवं अनुबंध पत्र - ${loan.member_name} (${docNumber})</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @page {
      size: A4;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #1e293b;
      background: #f1f5f9;
      margin: 0;
      padding: 20px;
    }
    .print-bar {
      max-width: 800px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #0f172a;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .print-btn {
      background: #2563eb;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      font-size: 13px;
      font-weight: bold;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }
    .print-btn:hover { background: #1d4ed8; }
    .page-container {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      padding: 36px 40px;
      border-radius: 16px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);
      position: relative;
    }
    .header {
      border-bottom: 2px solid #2563eb;
      padding-bottom: 16px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .org-title {
      font-size: 22px;
      font-weight: 900;
      color: #1e3a8a;
      margin: 0 0 4px 0;
      letter-spacing: -0.5px;
    }
    .org-subtitle {
      font-size: 12px;
      color: #64748b;
      margin: 0;
    }
    .doc-badge {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e40af;
      padding: 6px 14px;
      border-radius: 8px;
      text-align: right;
    }
    .doc-badge .title {
      font-size: 13px;
      font-weight: 800;
      display: block;
    }
    .doc-badge .num {
      font-size: 11px;
      font-family: monospace;
      color: #3b82f6;
    }
    .doc-heading {
      text-align: center;
      margin: 16px 0;
    }
    .doc-heading h1 {
      font-size: 18px;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-heading p {
      font-size: 12px;
      color: #64748b;
      margin: 4px 0 0 0;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    .info-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .info-card h4 {
      font-size: 12px;
      font-weight: 800;
      color: #334155;
      margin: 0 0 8px 0;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 4px;
      text-transform: uppercase;
    }
    .row {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      margin-bottom: 4px;
    }
    .row .label { color: #64748b; }
    .row .val { font-weight: 700; color: #0f172a; }
    .table-container {
      margin: 18px 0;
    }
    .table-container h4 {
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 8px 0;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th {
      background: #f1f5f9;
      color: #475569;
      font-weight: 800;
      text-align: left;
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
    }
    td {
      padding: 7px 10px;
      border: 1px solid #e2e8f0;
    }
    tr:nth-child(even) { background: #fafafa; }
    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 800;
    }
    .status-paid { background: #dcfce7; color: #166534; }
    .status-due { background: #fef3c7; color: #92400e; }
    .status-upcoming { background: #f1f5f9; color: #475569; }
    .terms-box {
      background: #fffbeb;
      border: 1px solid #fef3c7;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 10.5px;
      color: #78350f;
      line-height: 1.5;
      margin: 16px 0;
    }
    .terms-box ol { margin: 4px 0 0 16px; padding: 0; }
    .footer-signs {
      margin-top: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
    }
    .sign-box {
      text-align: center;
      width: 180px;
    }
    .stamp-badge {
      width: 80px;
      height: 80px;
      border: 2px dashed #2563eb;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #2563eb;
      font-size: 9px;
      font-weight: 900;
      margin: 0 auto 6px auto;
      text-transform: uppercase;
      transform: rotate(-8deg);
      background: #eff6ff;
    }
    .sign-line {
      border-top: 1px solid #64748b;
      margin-top: 36px;
      padding-top: 4px;
      font-size: 11px;
      font-weight: 800;
      color: #334155;
    }
    .qr-side {
      text-align: center;
    }
    .qr-side img {
      width: 70px;
      height: 70px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
    }
    .qr-side p {
      font-size: 9px;
      color: #64748b;
      margin: 2px 0 0 0;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-bar { display: none !important; }
      .page-container {
        border: none;
        box-shadow: none;
        padding: 0;
        max-width: 100%;
      }
    }
  </style>
</head>
<body>

  <div class="print-bar">
    <div>
      <span style="font-weight: bold; font-size: 14px;">📄 लोन स्वीकृति एवं डिस्बर्सल पत्र (Sanction Letter)</span>
      <span style="font-size: 12px; color: #94a3b8; margin-left: 8px;">• ${loan.member_name}</span>
    </div>
    <div style="display: flex; gap: 8px;">
      <button class="print-btn" onclick="window.print()">
        <span>🖨️ PDF डाउनलोड / प्रिंट करें</span>
      </button>
      <button class="print-btn" style="background: #334155;" onclick="window.close()">
        <span>✕ बंद करें</span>
      </button>
    </div>
  </div>

  <div class="page-container">
    <!-- Header -->
    <div class="header">
      <div>
        <h2 class="org-title">DFI इमरजेंसी सेवा स्वयं सहायता समूह</h2>
        <p class="org-subtitle">पारदर्शी बचत एवं आपातकालीन वित्तीय सहयोग कम्युनिटी ट्रस्ट</p>
        <p class="org-subtitle">पंजीकृत कार्यालय: दाहिला, परजुआर, अरर, मधुबनी, बिहार - 847229</p>
      </div>
      <div class="doc-badge">
        <span class="title">ऋण स्वीकृति पत्र</span>
        <span class="num">${docNumber}</span>
      </div>
    </div>

    <!-- Title -->
    <div class="doc-heading">
      <h1>आधिकारिक लोन स्वीकृति एवं अनुबंध पत्र</h1>
      <p>Official Loan Sanction Letter & Repayment Agreement</p>
    </div>

    <!-- 2 Column Details -->
    <div class="grid-2">
      <!-- Member Info -->
      <div class="info-card">
        <h4>1. ऋणी सदस्य का विवरण (Borrower)</h4>
        <div class="row">
          <span class="label">सदस्य का नाम:</span>
          <span class="val">${loan.member_name}</span>
        </div>
        <div class="row">
          <span class="label">मोबाइल नंबर:</span>
          <span class="val">${loan.member_mobile}</span>
        </div>
        <div class="row">
          <span class="label">सदस्य आईडी:</span>
          <span class="val">${loan.member_id}</span>
        </div>
        <div class="row">
          <span class="label">बैंक / UPI विवरण:</span>
          <span class="val">${loan.member_upi || loan.member_wallet || loan.member_account || "Direct UPI"}</span>
        </div>
        <div class="row">
          <span class="label">स्वीकृति / डिस्बर्सल तिथि:</span>
          <span class="val">${disbursalDateStr}</span>
        </div>
      </div>

      <!-- Financial Info -->
      <div class="info-card">
        <h4>2. लोन एवं वित्तीय विवरण (Financial Terms)</h4>
        <div class="row">
          <span class="label">कुल स्वीकृत लोन राशि:</span>
          <span class="val" style="color: #2563eb; font-size: 13px;">₹${loan.requested_amount}</span>
        </div>
        <div class="row">
          <span class="label">5% प्रोसेसिंग शुल्क:</span>
          <span class="val" style="color: #dc2626;">-₹${loan.processing_fee_amount}</span>
        </div>
        <div class="row">
          <span class="label">हस्तांतरित शुद्ध राशि (95%):</span>
          <span class="val" style="color: #16a34a; font-size: 13px;">₹${loan.disbursed_amount}</span>
        </div>
        <div class="row">
          <span class="label">वापसी का प्रकार (Plan):</span>
          <span class="val">${calc.planType === "installment" ? `मासिक किश्त (${calc.totalInstallments} माह)` : "एकमुश्त वापसी (30 दिन में 0% ब्याज)"}</span>
        </div>
        <div class="row">
          <span class="label">मासिक ब्याज दर:</span>
          <span class="val">${calc.planType === "installment" ? "2% प्रति माह" : "1% प्रति माह (30 दिन में 0%)"}</span>
        </div>
        <div class="row">
          <span class="label">मासिक किश्त (EMI):</span>
          <span class="val">${calc.planType === "installment" ? `₹${calc.monthlyEmi} / माह` : "एकमुश्त देय"}</span>
        </div>
        <div class="row" style="border-top: 1px solid #cbd5e1; padding-top: 3px; margin-top: 3px;">
          <span class="label" style="font-weight: 800; color: #0f172a;">कुल देय राशि (Total Payable):</span>
          <span class="val" style="color: #0f172a; font-weight: 900; font-size: 13px;">₹${calc.totalPayable}</span>
        </div>
      </div>
    </div>

    <!-- Installment Passbook Table -->
    <div class="table-container">
      <h4>3. मासिक किश्त तालिका एवं भुगतान समय-सारणी (EMI Schedule & Passbook)</h4>
      <table>
        <thead>
          <tr>
            <th style="width: 50px;">किश्त #</th>
            <th>देय तिथि (Due Date)</th>
            <th>किश्त राशि (EMI)</th>
            <th>स्थिति (Status)</th>
            <th>भुगतान तिथि (Paid On)</th>
            <th>माध्यम / विवरण</th>
          </tr>
        </thead>
        <tbody>
          ${schedule
            .map(
              (item) => `
            <tr>
              <td style="font-weight: bold; text-align: center;">#${item.installmentNumber}</td>
              <td style="font-weight: 600;">${item.dueDate}</td>
              <td style="font-weight: 800; color: #1e3a8a;">₹${item.amount}</td>
              <td>
                <span class="status-badge ${
                  item.status === "paid" ? "status-paid" : item.status === "due" ? "status-due" : "status-upcoming"
                }">
                  ${item.status === "paid" ? "✓ जमा (Paid)" : item.status === "due" ? "⏳ चालू किश्त (Due)" : "📅 आगामी (Upcoming)"}
                </span>
              </td>
              <td>${item.paidDate || "—"}</td>
              <td style="font-size: 10px; color: #64748b;">${
                item.paymentMode === "gateway"
                  ? "ऑनलाइन गेटवे (Razorpay/PhonePe)"
                  : item.paymentMode === "cash"
                  ? "नकद (Cash)"
                  : item.paymentMode === "direct_upi"
                  ? "डायरेक्ट UPI"
                  : item.note || "—"
              }</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <!-- Terms -->
    <div class="terms-box">
      <b>समूह के नियम एवं शर्तें (Obligations & Agreement):</b>
      <ol>
        <li>सदस्य प्रत्येक माह की नियत तिथि तक अपनी किश्त ऑनलाइन गेटवे अथवा अधिकृत UPI/नकद द्वारा जमा करने के लिए बाध्य हैं।</li>
        <li>एकमुश्त वापसी में यदि 30 दिन (1 माह) के अंदर पूरा पैसा जमा किया जाता है तो 0% ब्याज का लाभ दिया जाता है।</li>
        <li>समय पूर्व लोन बंद करने पर (Foreclosure) केवल वास्तविक बीती अवधि का ही ब्याज देय होगा, भविष्य का ब्याज स्वतः माफ होगा।</li>
        <li>यह ऋण समूह के सदस्यों की सामूहिक बचत राशि से आपातकालीन सहयोग हेतु दिया गया है।</li>
      </ol>
    </div>

    <!-- Signatures and QR -->
    <div class="footer-signs">
      <div class="qr-side">
        <img src="${qrVerifyUrl}" alt="Verify QR">
        <p>ऑनलाइन सत्यापन QR</p>
      </div>

      <div class="sign-box">
        <div class="stamp-badge">
          <span>DFI TRUST</span>
          <span>★ VERIFIED ★</span>
          <span>DISBURSED</span>
        </div>
        <div class="sign-line">अधिकृत प्रबंधक / कोषाध्यक्ष</div>
      </div>

      <div class="sign-box">
        <div style="height: 80px; display: flex; align-items: flex-end; justify-content: center;">
          <span style="font-size: 11px; color: #64748b; font-style: italic;">डिजिटल रूप से हस्ताक्षरित</span>
        </div>
        <div class="sign-line">ऋणी सदस्य के हस्ताक्षर</div>
      </div>
    </div>
  </div>

</body>
</html>`;
}

/**
 * Generates an official, print-ready A4 Loan Clearance Certificate / No Objection Certificate (NOC) HTML
 */
export function generateLoanNocDocumentHtml(loan: Loan, hostUrl: string = "https://bbcc-grup.onrender.com"): string {
  const calc = calculateLoanDetails(loan);
  const docNumber = `DFI-NOC-${new Date().getFullYear()}-${loan._id.slice(-6).toUpperCase()}`;
  const repaidDateStr = loan.repaid_at
    ? new Date(loan.repaid_at).toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
  const disbursalDateStr = loan.disbursed_at
    ? new Date(loan.disbursed_at).toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" })
    : "—";

  const totalRepaidAmount = loan.total_repaid || calc.totalRepaid || calc.totalPayable || loan.requested_amount;

  const qrVerifyUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    `${hostUrl}/api/loans/document?loan_id=${loan._id}&type=noc`
  )}`;

  const repaymentsHistory = Array.isArray(loan.repayments_history) ? loan.repayments_history : [];

  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>लोन बेबाकी / चुकता प्रमाण पत्र (NOC) - ${loan.member_name} (${docNumber})</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @page {
      size: A4;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #1e293b;
      background: #f1f5f9;
      margin: 0;
      padding: 20px;
    }
    .print-bar {
      max-width: 800px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #064e3b;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .print-btn {
      background: #10b981;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      font-size: 13px;
      font-weight: bold;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }
    .print-btn:hover { background: #059669; }
    .page-container {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      padding: 40px 45px;
      border-radius: 16px;
      border: 2px solid #10b981;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);
      position: relative;
    }
    .watermark {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-30deg);
      font-size: 72px;
      font-weight: 900;
      color: rgba(16, 185, 129, 0.05);
      white-space: nowrap;
      pointer-events: none;
      letter-spacing: 4px;
      text-transform: uppercase;
    }
    .header {
      border-bottom: 2px solid #10b981;
      padding-bottom: 16px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .org-title {
      font-size: 22px;
      font-weight: 900;
      color: #065f46;
      margin: 0 0 4px 0;
      letter-spacing: -0.5px;
    }
    .org-subtitle {
      font-size: 12px;
      color: #64748b;
      margin: 0;
    }
    .doc-badge {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      padding: 6px 14px;
      border-radius: 8px;
      text-align: right;
    }
    .doc-badge .title {
      font-size: 13px;
      font-weight: 800;
      display: block;
    }
    .doc-badge .num {
      font-size: 11px;
      font-family: monospace;
      color: #059669;
    }
    .doc-heading {
      text-align: center;
      margin: 20px 0;
    }
    .doc-heading h1 {
      font-size: 20px;
      font-weight: 900;
      color: #064e3b;
      margin: 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-heading p {
      font-size: 12.5px;
      color: #64748b;
      margin: 4px 0 0 0;
    }
    .clearance-statement {
      background: #ecfdf5;
      border: 1.5px solid #10b981;
      border-radius: 12px;
      padding: 18px 22px;
      margin: 20px 0;
      text-align: center;
      line-height: 1.7;
    }
    .clearance-statement p {
      margin: 0;
      font-size: 14px;
      color: #064e3b;
    }
    .clearance-statement b {
      color: #047857;
      font-size: 15px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }
    .info-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .info-card h4 {
      font-size: 12px;
      font-weight: 800;
      color: #334155;
      margin: 0 0 8px 0;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 4px;
      text-transform: uppercase;
    }
    .row {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      margin-bottom: 4px;
    }
    .row .label { color: #64748b; }
    .row .val { font-weight: 700; color: #0f172a; }
    .footer-signs {
      margin-top: 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-top: 20px;
      border-top: 1px dashed #cbd5e1;
    }
    .sign-box {
      text-align: center;
      width: 180px;
    }
    .stamp-badge {
      width: 85px;
      height: 85px;
      border: 2px dashed #059669;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #047857;
      font-size: 8.5px;
      font-weight: 900;
      margin: 0 auto 6px auto;
      text-transform: uppercase;
      transform: rotate(-8deg);
      background: #ecfdf5;
    }
    .sign-line {
      border-top: 1px solid #64748b;
      margin-top: 36px;
      padding-top: 4px;
      font-size: 11px;
      font-weight: 800;
      color: #334155;
    }
    .qr-side {
      text-align: center;
    }
    .qr-side img {
      width: 75px;
      height: 75px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
    }
    .qr-side p {
      font-size: 9px;
      color: #64748b;
      margin: 2px 0 0 0;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-bar { display: none !important; }
      .page-container {
        border: none;
        box-shadow: none;
        padding: 0;
        max-width: 100%;
      }
    }
  </style>
</head>
<body>

  <div class="print-bar">
    <div>
      <span style="font-weight: bold; font-size: 14px;">🏆 लोन बेबाकी प्रमाण पत्र (NOC / No Dues Certificate)</span>
      <span style="font-size: 12px; color: #a7f3d0; margin-left: 8px;">• ${loan.member_name}</span>
    </div>
    <div style="display: flex; gap: 8px;">
      <button class="print-btn" onclick="window.print()">
        <span>🖨️ PDF डाउनलोड / प्रिंट करें</span>
      </button>
      <button class="print-btn" style="background: #064e3b; border: 1px solid #059669;" onclick="window.close()">
        <span>✕ बंद करें</span>
      </button>
    </div>
  </div>

  <div class="page-container">
    <div class="watermark">NO DUES CLEARED</div>

    <!-- Header -->
    <div class="header">
      <div>
        <h2 class="org-title">DFI इमरजेंसी सेवा स्वयं सहायता समूह</h2>
        <p class="org-subtitle">पारदर्शी बचत एवं आपातकालीन वित्तीय सहयोग कम्युनिटी ट्रस्ट</p>
        <p class="org-subtitle">पंजीकृत कार्यालय: दाहिला, परजुआर, अरर, मधुबनी, बिहार - 847229</p>
      </div>
      <div class="doc-badge">
        <span class="title">बेबाकी प्रमाण पत्र (NOC)</span>
        <span class="num">${docNumber}</span>
      </div>
    </div>

    <!-- Title -->
    <div class="doc-heading">
      <h1>लोन बेबाकी / पूर्ण चुकता प्रमाण पत्र</h1>
      <p>Official Loan Clearance Certificate / No Objection Certificate (NOC)</p>
    </div>

    <!-- Formal Statement -->
    <div class="clearance-statement">
      <p>
        प्रमाणित किया जाता है कि सदस्य श्री/श्रीमती <b>${loan.member_name}</b> (आईडी: ${loan.member_id}) द्वारा DFI इमरजेंसी सेवा ग्रुप से लिए गए कुल <b>₹${loan.requested_amount}</b> के ऋण का समस्त मूलधन एवं ब्याज पूर्ण रूप से <b>₹${totalRepaidAmount}</b> जमा कर चुकता कर दिया गया है।<br><br>
        दिनांक <b>${repaidDateStr}</b> के अनुसार इस ऋण खाते पर अब कोई भी शेष बकाया (Dues) लंबित नहीं है। इस लोन खाते को समूह बहीखाते में पूर्णतः <b>चुकता एवं बंद (CLOSED • NO DUES)</b> घोषित किया जाता है।
      </p>
    </div>

    <!-- 2 Column Summary -->
    <div class="grid-2">
      <!-- Member Info -->
      <div class="info-card">
        <h4>सदस्य विवरण (Member Information)</h4>
        <div class="row">
          <span class="label">सदस्य का नाम:</span>
          <span class="val">${loan.member_name}</span>
        </div>
        <div class="row">
          <span class="label">मोबाइल नंबर:</span>
          <span class="val">${loan.member_mobile}</span>
        </div>
        <div class="row">
          <span class="label">सदस्य आईडी:</span>
          <span class="val">${loan.member_id}</span>
        </div>
        <div class="row">
          <span class="label">ऋण डिस्बर्सल तिथि:</span>
          <span class="val">${disbursalDateStr}</span>
        </div>
        <div class="row">
          <span class="label">पूर्ण चुकता (NOC) तिथि:</span>
          <span class="val" style="color: #10b981; font-weight: 800;">${repaidDateStr}</span>
        </div>
      </div>

      <!-- Financial Info -->
      <div class="info-card">
        <h4>ऋण निपटान विवरण (Settlement Details)</h4>
        <div class="row">
          <span class="label">मूल स्वीकृत राशि:</span>
          <span class="val">₹${loan.requested_amount}</span>
        </div>
        <div class="row">
          <span class="label">कुल चुकता राशि (Total Paid):</span>
          <span class="val" style="color: #10b981; font-size: 13px;">₹${totalRepaidAmount}</span>
        </div>
        <div class="row">
          <span class="label">शेष बकाया राशि (Remaining):</span>
          <span class="val" style="color: #10b981; font-size: 13px;">₹0 (शून्य - NIL)</span>
        </div>
        <div class="row">
          <span class="label">ऋण की स्थिति (Final Status):</span>
          <span class="val" style="color: #047857;">पूर्ण चुकता (CLOSED)</span>
        </div>
        <div class="row">
          <span class="label">भुगतान सत्यापन:</span>
          <span class="val">${loan.repayment_razorpay_id ? "Razorpay Verified" : loan.repayment_utr ? "Bank Verified (UTR)" : "एडमिन सत्यापित"}</span>
        </div>
      </div>
    </div>

    ${
      repaymentsHistory.length > 0
        ? `
      <!-- History Table if installments were paid -->
      <div style="margin: 16px 0;">
        <h4 style="font-size: 12px; font-weight: 800; color: #0f172a; margin: 0 0 8px 0; text-transform: uppercase;">
          भुगतान रसीद इतिहास (Repayment Log)
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr>
              <th style="padding: 6px 8px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: left;">रसीद #</th>
              <th style="padding: 6px 8px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: left;">तिथि (Date)</th>
              <th style="padding: 6px 8px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: left;">जमा राशि (Amount)</th>
              <th style="padding: 6px 8px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: left;">माध्यम (Mode)</th>
              <th style="padding: 6px 8px; background: #f8fafc; border: 1px solid #cbd5e1; text-align: left;">नोट / संदर्भ</th>
            </tr>
          </thead>
          <tbody>
            ${repaymentsHistory
              .map(
                (h, idx) => `
              <tr>
                <td style="padding: 5px 8px; border: 1px solid #e2e8f0; font-weight: bold;">#${idx + 1}</td>
                <td style="padding: 5px 8px; border: 1px solid #e2e8f0;">${new Date(h.date).toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                <td style="padding: 5px 8px; border: 1px solid #e2e8f0; font-weight: 800; color: #047857;">₹${h.amount}</td>
                <td style="padding: 5px 8px; border: 1px solid #e2e8f0;">${h.payment_mode === "gateway" ? "ऑनलाइन गेटवे" : h.payment_mode === "cash" ? "नकद" : "डायरेक्ट UPI"}</td>
                <td style="padding: 5px 8px; border: 1px solid #e2e8f0; color: #64748b;">${h.note || "—"}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `
        : ""
    }

    <!-- Signatures and QR -->
    <div class="footer-signs">
      <div class="qr-side">
        <img src="${qrVerifyUrl}" alt="Verify QR">
        <p>ऑनलाइन सत्यापन QR</p>
      </div>

      <div class="sign-box">
        <div class="stamp-badge">
          <span>DFI TRUST</span>
          <span>★ NO DUES ★</span>
          <span>CLOSED NOC</span>
        </div>
        <div class="sign-line">अधिकृत प्रबंधक / कोषाध्यक्ष</div>
      </div>

      <div class="sign-box">
        <div style="height: 80px; display: flex; align-items: flex-end; justify-content: center;">
          <span style="font-size: 11px; color: #059669; font-weight: bold;">✓ खाते में शून्य बकाया</span>
        </div>
        <div class="sign-line">अध्यक्ष (President)</div>
      </div>
    </div>
  </div>

</body>
</html>`;
}
