import { Loan } from "./types";

export interface LoanCalculationResult {
  planType: "onetime" | "installment";
  monthsElapsed: number;
  isGracePeriod: boolean; // within 30 days for onetime -> 0% interest
  principal: number;
  totalInterest: number;
  totalPayable: number;
  totalRepaid: number;
  remainingBalance: number;
  monthlyEmi?: number;
  totalInstallments?: number;
  installmentsPaid?: number;
  installmentsRemaining?: number;
  nextEmiAmount?: number;
  foreclosureAmount: number; // Amount to pay today to completely settle and close
  foreclosureInterestSaved: number; // Interest saved by preclosing
}

/**
 * Calculates dynamic loan details based on:
 * 1. One-time Repayment:
 *    - If repaid within 1 month (<= 30 days): 0% interest!
 *    - If > 30 days: 1% per month
 * 2. Monthly Installments (2, 3, 4, 5, 6 months):
 *    - 2% interest per month distributed equally into monthly EMIs (rounded to whole rupees)
 *    - Pre-closure / Foreclosure: charges interest ONLY for actual months elapsed!
 */
export function calculateLoanDetails(loan: Loan, asOfDate: Date = new Date()): LoanCalculationResult {
  const principal = Math.round(loan.requested_amount || 0);
  const planType: "onetime" | "installment" = loan.repayment_plan_type === "installment" ? "installment" : "onetime";
  const totalRepaid = Math.round(Number(loan.total_repaid) || 0);

  if (loan.status !== "disbursed" || !loan.disbursed_at) {
    const isInstallment = planType === "installment";
    const totalInstallments = isInstallment ? (loan.installment_months || 2) : 1;
    const totalInterest = isInstallment ? Math.round(principal * 0.02 * totalInstallments) : 0;
    const totalPayable = principal + totalInterest;
    const monthlyEmi = isInstallment ? Math.round(totalPayable / totalInstallments) : totalPayable;

    return {
      planType,
      monthsElapsed: 0,
      isGracePeriod: !isInstallment,
      principal,
      totalInterest,
      totalPayable,
      totalRepaid: 0,
      remainingBalance: totalPayable,
      monthlyEmi: isInstallment ? monthlyEmi : undefined,
      totalInstallments: isInstallment ? totalInstallments : undefined,
      installmentsPaid: 0,
      installmentsRemaining: totalInstallments,
      nextEmiAmount: isInstallment ? monthlyEmi : totalPayable,
      foreclosureAmount: principal,
      foreclosureInterestSaved: totalInterest,
    };
  }

  const disbursalDate = new Date(loan.disbursed_at);
  const diffTime = Math.max(0, asOfDate.getTime() - disbursalDate.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const monthsElapsed = Math.max(1, Math.ceil(diffDays / 30));

  if (planType === "onetime") {
    // ONE-TIME PLAN:
    // If within 1 month (<= 30 days): 0% interest!
    // If > 30 days: 1% per month on principal.
    const isGracePeriod = diffDays <= 30;
    const totalInterest = isGracePeriod ? 0 : Math.round(principal * 0.01 * monthsElapsed);
    const totalPayable = principal + totalInterest;
    const remainingBalance = Math.max(0, totalPayable - totalRepaid);

    return {
      planType: "onetime",
      monthsElapsed: isGracePeriod ? 0 : monthsElapsed,
      isGracePeriod,
      principal,
      totalInterest,
      totalPayable,
      totalRepaid,
      remainingBalance,
      nextEmiAmount: remainingBalance,
      foreclosureAmount: remainingBalance,
      foreclosureInterestSaved: 0,
    };
  } else {
    // INSTALLMENT PLAN (2 to 6 months):
    const totalInstallments = Math.max(2, Math.min(6, loan.installment_months || 6));
    const fullInterest = Math.round(principal * 0.02 * totalInstallments);
    const totalPayable = principal + fullInterest;
    const monthlyEmi = Math.round(totalPayable / totalInstallments);
    const installmentsPaid = loan.installments_paid_count || Math.min(totalInstallments, Math.floor(totalRepaid / monthlyEmi));
    const installmentsRemaining = Math.max(0, totalInstallments - installmentsPaid);
    const remainingBalance = Math.max(0, totalPayable - totalRepaid);
    const nextEmiAmount = Math.min(monthlyEmi, remainingBalance);

    // Foreclosure: only interest up to elapsed months (capped at totalInstallments)
    const effectiveElapsed = Math.min(totalInstallments, Math.max(1, monthsElapsed));
    const elapsedInterest = Math.round(principal * 0.02 * effectiveElapsed);
    const foreclosedTotal = principal + elapsedInterest;
    const foreclosureAmount = Math.max(0, foreclosedTotal - totalRepaid);
    const foreclosureInterestSaved = Math.max(0, remainingBalance - foreclosureAmount);

    return {
      planType: "installment",
      monthsElapsed,
      isGracePeriod: false,
      principal,
      totalInterest: fullInterest,
      totalPayable,
      totalRepaid,
      remainingBalance,
      monthlyEmi,
      totalInstallments,
      installmentsPaid,
      installmentsRemaining,
      nextEmiAmount,
      foreclosureAmount,
      foreclosureInterestSaved,
    };
  }
}
