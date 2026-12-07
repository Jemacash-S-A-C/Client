export const MAX_LOAN_AMOUNT = 5000
export const LOAN_TERMS = [1, 2, 3, 4, 5] as const
export type LoanTerm = (typeof LOAN_TERMS)[number]

export function isAvailableTerm(months: number, amount: number): months is LoanTerm {
  return Number.isInteger(months) && months >= 1 && months <= (amount > 2500 ? 5 : 3)
}
