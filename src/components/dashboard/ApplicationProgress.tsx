import { useTranslation } from 'react-i18next'
import type { LoanApplication } from '../../types/api.types'
import { useLocaleFormat } from '../../utils/tz'
import styles from './ApplicationProgress.module.css'

type Progress = Pick<LoanApplication, 'status'> & Partial<LoanApplication>
type Step = { label: string; state: 'done' | 'active' | 'pending' | 'stopped'; date?: string | null }

export function ApplicationProgress({ app }: { app: Progress }) {
  const { t } = useTranslation()
  const { fmtShort } = useLocaleFormat()
  const steps: Step[] = []
  const status = app.status
  if (status === 'cancelled') {
    steps.push({ label: 'detalle.status.cancelled', state: 'stopped', date: app.updated_at })
  } else {
    const preparing = status === 'draft' || status === 'submitted'
    const signed = status === 'signed'
    const rejected = status === 'rejected'
    const assigned = Boolean(app.reviewer_id)
    if (preparing) steps.push({ label: 'tracking.preparing', state: 'active' })
    steps.push({ label: 'detalle.timeline.enviada', state: preparing ? 'pending' : 'done' })
    // Older loans could be automatically approved before the manual queue existed.
    if (preparing || signed || assigned || app.reviewed_at) {
      steps.push({ label: 'tracking.queue', state: preparing ? 'pending' : signed && !assigned ? 'active' : 'done' })
      steps.push({ label: 'tracking.review', state: preparing || (signed && !assigned) ? 'pending' : signed ? 'active' : 'done' })
    }
    steps.push({ label: rejected ? 'review.rejected' : 'detalle.timeline.aprobada',
      state: rejected ? 'stopped' : preparing || signed ? 'pending' : 'done', date: app.reviewed_at })
    if (!rejected) {
      const collected = !preparing && !signed && status !== 'approved'
      steps.push({ label: 'tracking.pickup', state: collected ? 'done' : status === 'approved' ? 'active' : 'pending' })
      steps.push({ label: 'detalle.timeline.desembolso', state: collected ? 'done' : 'pending', date: app.disbursed_at })
      if (status === 'defaulted') steps.push({ label: 'detalle.status.defaulted', state: 'stopped' })
      if (app.paid_off_at && app.guarantee_id) steps.push({ label: 'loan.paidInFull', state: 'done', date: app.paid_off_at })
      if (status === 'awaiting_return' || app.guarantee_returned_at) steps.push({ label: 'loan.awaitingReturn', state: app.guarantee_returned_at ? 'done' : 'active' })
      if (status === 'paid_off') steps.push({ label: 'loan.finished', state: 'done', date: app.guarantee_returned_at ?? app.paid_off_at })
    }
  }
  return <section className={styles.card}>
    <h2>{t('detalle.progress')}</h2>
    <ol>{steps.map((step, index) => <li key={step.label} data-state={step.state} aria-current={step.state === 'active' ? 'step' : undefined}>
      <span className={styles.marker} aria-hidden="true">{step.state === 'done' ? '✓' : step.state === 'stopped' ? '×' : index + 1}</span>
      <span>{t(step.label)}{step.date && <small>{fmtShort(step.date)}</small>}</span>
    </li>)}</ol>
  </section>
}
