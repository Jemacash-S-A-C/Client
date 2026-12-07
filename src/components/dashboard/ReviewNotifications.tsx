import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ApplicationReview } from '../../services/application.service'
import { useLocaleFormat } from '../../utils/tz'
import { IconBell } from './icons'
import styles from './ReviewNotifications.module.css'

export function ReviewNotifications({ userId, reviews, onView }: {
  userId: string
  reviews: ApplicationReview[]
  onView: (id: string) => void
}) {
  const { t } = useTranslation()
  const { fmtShort } = useLocaleFormat()
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const storageKey = 'jemacash.reviewNotices.' + userId
  const [seen, setSeen] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []
    } catch { return [] }
  })
  const decisions = reviews.filter(r => r.reviewed_at)
    .sort((a, b) => Date.parse(b.reviewed_at!) - Date.parse(a.reviewed_at!))
  const unread = decisions.filter(r => !seen.includes(r.id)).length

  function markRead(ids: string[]) {
    const next = [...new Set([...seen, ...ids])]
    setSeen(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Keep session state when storage is unavailable. */ }
  }

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <div className={styles.root} ref={root} onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <button type="button" className={styles.bell} ref={trigger} aria-expanded={open} aria-controls={panelId}
      aria-label={unread ? t('notices.unread', { count: unread }) : t('notices.title')} onClick={() => setOpen(!open)}>
      <IconBell />{unread > 0 && <b aria-hidden="true">{unread > 99 ? '99+' : unread}</b>}
    </button>
    {open && <section id={panelId} className={styles.panel} aria-label={t('notices.title')}>
      <header><h2>{t('notices.title')}</h2>
        {unread > 0 && <button type="button" onClick={() => markRead(decisions.map(r => r.id))}>{t('notices.readAll')}</button>}
      </header>
      {decisions.length === 0 ? <p className={styles.empty}>{t('notices.empty')}</p> :
        <ul>{decisions.map(r => <li key={r.id}>
          <button type="button" className={styles.item} data-unread={!seen.includes(r.id)} onClick={() => {
            markRead([r.id]); setOpen(false); onView(r.id)
          }}>
            <strong>{t(r.status === 'rejected' ? 'review.rejected' : 'review.approved')}</strong>
            <small>JM-{r.id.slice(0, 6).toUpperCase()} · {fmtShort(r.reviewed_at!)}</small>
            <span>{r.review_notes?.trim() || t(r.status === 'rejected' ? 'review.noReason' : 'review.noMessage')}</span>
          </button>
        </li>)}</ul>}
    </section>}
  </div>
}
