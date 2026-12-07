import { api } from '../utils/api'
import type { LoanApplication } from '../types/api.types'

export async function getApplications(): Promise<LoanApplication[]> {
  return api.get<LoanApplication[]>('/applications')
}

export async function getApplication(id: string): Promise<LoanApplication> {
  return api.get<LoanApplication>(`/applications/${id}`)
}

export async function createApplication(data: {
  amount: number
  term_months: number
  guarantee_id?: string
}): Promise<LoanApplication> {
  return api.post<LoanApplication>('/applications', data)
}

export async function submitApplication(id: string): Promise<LoanApplication> {
  return api.post<LoanApplication>(`/applications/${id}/submit`)
}

/** Update amount / term / guarantee on a draft application (used in resume flow). */
export async function updateApplication(id: string, data: {
  amount?: number
  term_months?: number
  guarantee_id?: string
}): Promise<LoanApplication> {
  return api.patch<LoanApplication>(`/applications/${id}`, data)
}

/** User-initiated cancellation (only draft/submitted applications). */
export async function cancelApplication(id: string): Promise<LoanApplication> {
  return api.patch<LoanApplication>(`/applications/${id}/cancel`)
}

export type ApplicationReview = Pick<LoanApplication, 'id' | 'status' | 'guarantee_id'> & {
  queue_position: number | null
  reviewer_id: string | null
  review_notes: string | null
  reviewed_at: string | null
}

export function getReviews() {
  return api.get<ApplicationReview[]>('/applications/reviews')
}

/**
 * Triggered after physical device pickup + on-site verification.
 * Provisional: will be restricted to agent/admin role.
 */
export async function disburseApplication(id: string): Promise<LoanApplication> {
  return api.patch<LoanApplication>(`/applications/${id}/disburse`)
}

export function confirmGuaranteeReturn(applicationId: string) {
  return api.patch<LoanApplication>(`/applications/${applicationId}/guarantee-return`)
}
