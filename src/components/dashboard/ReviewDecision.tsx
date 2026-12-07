import { useTranslation } from 'react-i18next'
import type { LoanApplication } from '../../types/api.types'
import styles from './ReviewWaitingView.module.css'

type Decision = Pick<LoanApplication, 'status' | 'reviewed_at' | 'review_notes'>

export function hasReviewDecision(app: Decision) {
  return Boolean(app.reviewed_at) || ['approved', 'rejected', 'disbursed', 'defaulted', 'awaiting_return', 'paid_off'].includes(app.status)
}

export function ReviewDecision({ app }: { app: Decision }) {
  const { t } = useTranslation()
  if (!hasReviewDecision(app)) return null
  const rejected = app.status === 'rejected'
  return <section className={styles.decision} data-rejected={rejected}>
    <h2>{t(rejected ? 'review.reasonTitle' : 'review.messageTitle')}</h2>
    <p>{app.review_notes?.trim() || t(rejected ? 'review.noReason' : 'review.noMessage')}</p>
  </section>
}
