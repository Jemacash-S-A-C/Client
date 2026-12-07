export const MAX_LOAN_AMOUNT = 5000
export const CURRENT_MONTHLY_RATE = 0.035

export function applicationRate(app: { monthly_rate_bps?: number }) {
  return (app.monthly_rate_bps ?? 125) / 10000
}

export function annualRatePercent(rate: number) {
  return ((1 + rate) ** 12 - 1) * 100
}

export function calcCuota(amount: number, months: number, monthlyRate: number) {
  return monthlyRate === 0 ? amount / months : amount * monthlyRate / (1 - (1 + monthlyRate) ** -months)
}
export const LOAN_TERMS = [1, 2, 3, 4, 5] as const
export type LoanTerm = (typeof LOAN_TERMS)[number]

export function isAvailableTerm(months: number, amount: number): months is LoanTerm {
  return Number.isInteger(months) && months >= 1 && months <= (amount > 2500 ? 5 : 3)
}

export function collateralLoanLimit(value: number) {
  const cents = Math.round(value * 100)
  return Math.min(MAX_LOAN_AMOUNT, Math.floor(cents * 9 / 10) / 100)
}
