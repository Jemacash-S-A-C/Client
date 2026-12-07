import { useTranslation } from 'react-i18next'
import type { ApplicationReview } from '../../services/application.service'
import { ApplicationProgress } from './ApplicationProgress'
import { hasReviewDecision, ReviewDecision } from './ReviewDecision'
import { IconArrowRight, IconCheck, IconDocument, IconPerson, IconWarning } from './icons'
import styles from './ReviewWaitingView.module.css'

export function ReviewWaitingView({ id, review, connected, offline, onBack }: {
  id: string; review?: ApplicationReview; connected: boolean; offline: boolean; onBack: () => void
}) {
  const { t } = useTranslation()
  const decided = review && hasReviewDecision(review)
  const rejected = review?.status === 'rejected'
  const assigned = Boolean(review?.reviewer_id)
  const live = connected && !offline
  const position = live && review?.status === 'signed' && !assigned ? review.queue_position : null
  const title = decided ? (rejected ? 'review.rejected' : 'review.approved') : assigned ? 'tracking.review' : 'review.sent'
  return <main className={styles.screen}>
    <article className={styles.card} data-rejected={rejected}>
      <header className={styles.header}><strong>Jemacash</strong><span>JM-{id.slice(0, 6).toUpperCase()}</span></header>
      <div className={styles.hero} aria-live="polite">
        <div className={styles.emblem} data-pulse={Boolean(live && !decided)} aria-hidden="true">
          {decided ? (rejected ? <IconWarning /> : <IconCheck />) : assigned ? <IconPerson /> :
            position != null ? <b key={position}>{position}</b> : <IconDocument />}
        </div>
        <span className={styles.indicator} data-live={live && !decided}>{offline ? t('review.offline') :
          decided ? t('review.resolved') : live ? t('review.live') : t('review.connecting')}</span>
        <h1>{t(title)}</h1>
        {!decided && <p>{position != null ? t('tracking.position', { count: position }) :
          assigned ? t('review.assigned') : t('review.queued')}</p>}
      </div>
      {review && <div className={styles.body}>
        {decided && <div aria-live="polite"><ReviewDecision app={review} /></div>}
        <ApplicationProgress app={review} />
      </div>}
      <footer className={styles.footer}>
        {!decided && <p>{t('review.wait')}</p>}
        <button type="button" onClick={onBack}>{t('review.back')} <IconArrowRight /></button>
      </footer>
    </article>
  </main>
}
