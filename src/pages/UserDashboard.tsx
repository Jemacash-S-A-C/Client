import { ReviewWaitingView } from '../components/dashboard/ReviewWaitingView'
import { getApplication, getReviews, type ApplicationReview } from '../services/application.service'
import { subscribeLive } from '../utils/live'
import reviewStyles from '../components/dashboard/FirmaVerificacionView.module.css'
import { type ReactElement, useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './UserDashboard.module.css'
import type { UserSession } from '../types/api.types'
import {
  IconSettings,
  IconChart,
  IconWallet,
  IconDocument,
  IconCalendar,
  IconShield,
} from '../components/dashboard/icons'

function IconLogout() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
import { ResumenView } from '../components/dashboard/ResumenView'
import { MisPrestamosView } from '../components/dashboard/MisPrestamosView'
import { MisSolicitudesView } from '../components/dashboard/MisSolicitudesView'
import { ConfiguracionView } from '../components/dashboard/ConfiguracionView'
import { CalendarioView } from '../components/dashboard/CalendarioView'
import { SolicitarPrestamoView } from '../components/dashboard/SolicitarPrestamoView'
import { AuditorTecnicoView } from '../components/dashboard/AuditorTecnicoView'
import { TasacionResultadosView } from '../components/dashboard/TasacionResultadosView'
import { FirmaVerificacionView } from '../components/dashboard/FirmaVerificacionView'
import { MisGarantiasView } from '../components/dashboard/MisGarantiasView'
import { RegistrarGarantiaTecView } from '../components/dashboard/RegistrarGarantiaTecView'
import { RegistrarGarantiaVehView } from '../components/dashboard/RegistrarGarantiaVehView'
import { PagarCuotaView } from '../components/dashboard/PagarCuotaView'
import { DetalleSolicitudView } from '../components/dashboard/DetalleSolicitudView'
import { SubirDocumentosView } from '../components/dashboard/SubirDocumentosView'
import type { LoanPaymentInfo } from '../components/dashboard/PagarCuotaView'
import type { LoanApplication } from '../types/api.types'
import { getEvaluation } from '../services/evaluation.service'
import { getDocumentsByApplication } from '../services/document.service'
import { mpSync } from '../services/payment.service'

type ActiveView =
  | 'resumen'
  | 'prestamos'
  | 'solicitudes'
  | 'garantias'
  | 'documentos'
  | 'configuracion'
  | 'calendario'
  | 'solicitar'
  | 'auditoria'
  | 'tasacion'
  | 'firma'
  | 'revision'
  | 'registrar-garantia-tec'
  | 'registrar-garantia-veh'
  | 'pagar-cuota'
  | 'detalle-solicitud'

type UserDashboardProps = {
  user: UserSession
  onLogout: () => void
  onUserUpdate: (updated: UserSession) => void
}

export default function UserDashboard({ user, onLogout, onUserUpdate }: UserDashboardProps) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const navItems: { view: ActiveView; label: string; icon: () => ReactElement }[] = [
    { view: 'resumen',       label: t('nav.resume'),           icon: IconChart    },
    { view: 'prestamos',     label: t('nav.myLoans'),          icon: IconWallet   },
    { view: 'garantias',     label: t('nav.myGuarantees'),     icon: IconShield   },
    { view: 'solicitudes',   label: t('nav.myApplications'),   icon: IconDocument },
    { view: 'configuracion', label: t('nav.settings'),         icon: IconSettings },
    { view: 'calendario',    label: t('nav.calendar'),         icon: IconCalendar },
  ]
  const [activeView, setActiveView] = useState<ActiveView>('resumen')
  const skipNextHistoryPushRef = useRef(false)
  const [activeApplicationId, setActiveApplicationId] = useState<string | null>(null)
  const [activeApprovedAmount, setActiveApprovedAmount] = useState<number | null>(null)
  const [postGuaranteeView, setPostGuaranteeView] = useState<'garantias' | 'solicitar'>('garantias')
  const [activeLoanPayment, setActiveLoanPayment] = useState<LoanPaymentInfo | null>(null)
  const [activeApplication, setActiveApplication] = useState<LoanApplication | null>(null)
  /** Resumable app surfaced by ResumenView — null when none */
  const [resumableApp, setResumableApp] = useState<LoanApplication | null>(null)
  const hasResumable = resumableApp !== null
  const [mpReturnMsg, setMpReturnMsg] = useState<{ ok: boolean; text: string } | null>(null)
  /** Bumped when an MP payment confirms, to force MisPrestamosView to re-fetch. */
  const [paymentsRefreshKey, setPaymentsRefreshKey] = useState(0)

  const [reviews, setReviews] = useState<ApplicationReview[]>([])
  const [reviewConnected, setReviewConnected] = useState(false)
  const [reviewOffline, setReviewOffline] = useState(false)
  const seenKey = 'jemacash.reviewNotices.' + user.id
  const [seen, setSeen] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(seenKey) ?? '[]') } catch { return [] }
  })
  const onSubmitted = useCallback(() => {
    setResumableApp(null)
    setActiveView('revision')
  }, [])

  useEffect(() => {
    let active = true
    let version = 0
    async function refresh() {
      const request = ++version
      try {
        const next = await getReviews()
        if (active && request === version) { setReviews(next); setReviewOffline(false) }
      } catch { if (active && request === version) setReviewOffline(true) }
    }
    void refresh()
    const stop = subscribeLive(refresh, connected => { if (active) { setReviewConnected(connected); if (!connected) setReviewOffline(true) } })
    return () => { active = false; stop() }
  }, [user.id])

  const liveReviews = reviews.filter(review => review.status === 'signed')
  const decisions = reviews.filter(r => r.reviewed_at && !seen.includes(r.id))
  const reviewsKey = reviews.filter(r => r.reviewed_at || r.status === 'awaiting_return' || r.status === 'paid_off').map(r => r.id + r.status).join(',')
  const latestStatus = reviews.find(r => r.id === activeApplication?.id)?.status
  useEffect(() => {
    if (activeView !== 'detalle-solicitud' || (latestStatus !== 'paid_off' && latestStatus !== 'awaiting_return') || !activeApplication || activeApplication.status === latestStatus) return
    let active = true
    getApplication(activeApplication.id).then(app => {
      if (active) setActiveApplication({ ...activeApplication, ...app })
    }).catch(() => {})
    return () => { active = false }
  }, [activeApplication, activeView, latestStatus])
  function handleGuaranteeReturn(loan: LoanApplication) {
    setReviews(previous => previous.map(r => r.id === loan.id ? { ...r, status: loan.status } : r))
    setActiveApplication(previous => previous?.id === loan.id ? { ...previous, ...loan } : previous)
  }
  const firstName = user.displayName.split(' ')[0] ?? user.displayName

  useEffect(() => {
    window.history.replaceState({ dashboardView: activeView }, '')
    const onPopState = (event: PopStateEvent) => {
      const prevView = event.state?.dashboardView as ActiveView | undefined
      if (!prevView) return
      skipNextHistoryPushRef.current = true
      setActiveView(prevView)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (skipNextHistoryPushRef.current) {
      skipNextHistoryPushRef.current = false
      return
    }
    window.history.pushState({ dashboardView: activeView }, '')
  }, [activeView])

  // ── Mercado Pago: confirm pending payments ───────────────────────────────────
  /**
   * Polls mpSync() up to `attempts` times. MP accredits the payment a moment
   * after the redirect, so the first check often runs before it's `approved`.
   * On confirmation, surfaces a message and bumps the refresh key so the loans
   * card re-fetches. Returns whether anything was confirmed.
   */
  const syncPendingPayments = useCallback(
    async (attempts = 1, delayMs = 2000): Promise<boolean> => {
      for (let i = 0; i < attempts; i++) {
        try {
          const confirmed = await mpSync()
          if (confirmed.length > 0) {
            setMpReturnMsg({ ok: true, text: '¡Pago con Mercado Pago confirmado exitosamente!' })
            setPaymentsRefreshKey((k) => k + 1)
            return true
          }
        } catch { /* network/MP error — retry */ }
        if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, delayMs))
      }
      return false
    },
    [],
  )

  // Handle the MP "return to site" redirect (carries ?mp_status=…)
  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const mpStatus = params.get('mp_status')

    void (async () => {
      if (mpStatus) {
        // Clean the URL so a refresh doesn't re-trigger
        window.history.replaceState({ dashboardView: 'prestamos' }, '', window.location.pathname)

        if (mpStatus === 'success') {
          setActiveView('prestamos')
          setMpReturnMsg({ ok: true, text: 'Verificando tu pago con Mercado Pago…' })
          const ok = await syncPendingPayments(5, 2000)
          if (!cancelled && !ok) {
            setMpReturnMsg({ ok: false, text: 'Tu pago está siendo procesado. Se reflejará en unos minutos.' })
          }
        } else if (mpStatus === 'failure') {
          setMpReturnMsg({ ok: false, text: 'El pago fue rechazado. Puedes intentarlo de nuevo.' })
          setActiveView('prestamos')
        } else if (mpStatus === 'pending') {
          setMpReturnMsg({ ok: false, text: 'Tu pago está pendiente de acreditación.' })
          setActiveView('prestamos')
        }
      } else {
        // Normal load — silently sync any pending MP payment in the background
        const ok = await syncPendingPayments(1)
        if (!cancelled && ok) setActiveView('prestamos')
      }
    })()

    return () => { cancelled = true }
  }, [syncPendingPayments])

  // Re-sync when the app regains visibility — covers returning from MP via the
  // browser Back button or bfcache restore (no mp_status param, no page reload).
  useEffect(() => {
    let syncing = false
    async function trigger() {
      if (syncing || document.visibilityState !== 'visible') return
      syncing = true
      try {
        const ok = await syncPendingPayments(1)
        if (ok) setActiveView('prestamos')
      } finally {
        syncing = false
      }
    }
    function onVisibility() { void trigger() }
    function onPageShow(e: PageTransitionEvent) { if (e.persisted) void trigger() }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [syncPendingPayments])

  /** Navigate to the correct save-point for a resumable application.
   *
   *  Routing is derived entirely from server-side state — no localStorage.
   *
   *  1. draft      → solicitar
   *  2. submitted  → check evaluation.approved_amount:
   *       • null        → auditoria  (AI hasn't run or user hasn't viewed results)
   *       • set + docs missing → documentos  (tasacion accepted, docs pending)
   *       • set + docs done    → firma        (docs uploaded, ready to sign)
   *
   *  signed / approved / disbursed are terminal — not resumable.
   */
  async function handleResume(app: LoanApplication) {
    setActiveApplicationId(app.id)
    if (app.status === 'draft') {
      setActiveView('solicitar')
      return
    }
    try {
      const [ev, docs] = await Promise.all([
        getEvaluation(app.id),
        getDocumentsByApplication(app.id).catch(() => [] as Awaited<ReturnType<typeof getDocumentsByApplication>>),
      ])
      if (ev.approved_amount != null) {
        const uploaded = new Set(docs.map(d => d.document_type))
        const allDone = (['dni', 'pay_stub', 'utility_bill'] as const).every(t => uploaded.has(t))
        setActiveView(allDone ? 'firma' : 'documentos')
        return
      }
    } catch { /* evaluation not found or network error — fall through */ }
    setActiveView('auditoria')
  }

  // ── Full-screen flow views ────────────────────────────────────────────────

  if (activeView === 'detalle-solicitud' && activeApplication) {
    return (
      <DetalleSolicitudView
        app={activeApplication}
        onReturned={handleGuaranteeReturn}
        onBack={() => setActiveView('solicitudes')}
        onContinue={(appId) => {
          setActiveApplicationId(appId)
          setActiveView('auditoria')
        }}
      />
    )
  }

  if (activeView === 'pagar-cuota' && activeLoanPayment) {
    return (
      <PagarCuotaView
        info={activeLoanPayment}
        userEmail={user.email}
        onBack={() => setActiveView('prestamos')}
        onSuccess={() => { setActiveLoanPayment(null); setActiveView('prestamos') }}
      />
    )
  }

  if (activeView === 'registrar-garantia-tec') {
    return (
      <RegistrarGarantiaTecView
        onBack={() => setActiveView(postGuaranteeView)}
        onSuccess={() => setActiveView(postGuaranteeView)}
      />
    )
  }

  if (activeView === 'registrar-garantia-veh') {
    return (
      <RegistrarGarantiaVehView
        onBack={() => setActiveView(postGuaranteeView)}
        onSuccess={() => setActiveView(postGuaranteeView)}
      />
    )
  }

  if (activeView === 'tasacion') {
    return (
      <TasacionResultadosView
        applicationId={activeApplicationId}
        onCancel={() => {
          setActiveApplicationId(null); setResumableApp(null); setActiveView('solicitudes')
        }}
        onAccept={(amount) => { setActiveApprovedAmount(amount); setActiveView('documentos') }}
      />
    )
  }

  if (activeView === 'documentos' && activeApplicationId) {
    return (
      <SubirDocumentosView
        applicationId={activeApplicationId}
        onBack={() => setActiveView('tasacion')}
        onContinue={() => setActiveView('firma')}
      />
    )
  }

  if (activeView === 'revision' && activeApplicationId) {
    const review = reviews.find(r => r.id === activeApplicationId)
    return <ReviewWaitingView id={activeApplicationId} review={review}
      connected={reviewConnected} offline={reviewOffline} onBack={() => setActiveView('resumen')} />
  }

  if (activeView === 'firma') {
    return (
      <FirmaVerificacionView
        applicationId={activeApplicationId}
        approvedAmount={activeApprovedAmount}
        onSubmitted={onSubmitted}
        onCancelApp={() => {
          setActiveApplicationId(null); setResumableApp(null); setActiveView('solicitudes')
        }}
        user={user}
      />
    )
  }

  if (activeView === 'auditoria') {
    return (
      <AuditorTecnicoView
        applicationId={activeApplicationId}
        onCancel={() => {
          setActiveApplicationId(null); setResumableApp(null); setActiveView('solicitudes')
        }}
        onComplete={() => setActiveView('tasacion')}
      />
    )
  }

  // ── Main dashboard shell ──────────────────────────────────────────────────

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brand_name}>{t('nav.brand')}</span>
          <span className={styles.brand_subtitle}>{t('nav.brandSubtitle')}</span>
        </div>

        <nav className={styles.side_nav} aria-label="Navegación del panel">
          {navItems.map(({ view, label, icon: NavIcon }) => (
            <button
              key={view}
              type="button"
              className={`${styles.side_link} ${activeView === view ? styles.side_link_active : ''}`}
              onClick={() => setActiveView(view)}
            >
              <span className={styles.side_icon}><NavIcon /></span>
              {label}
            </button>
          ))}
        </nav>

        {liveReviews.length > 0 ? (
          <section className={styles.sidebar_reviews} aria-label={t('solicitudes.active.title')}>
            {liveReviews.map(review => (
              <article className={styles.sidebar_review} key={review.id}>
                <div className={styles.review_heading}>
                  <strong>{t('solicitudes.loan.personal')}</strong>
                  <small>JM-{review.id.slice(0, 6).toUpperCase()}</small>
                </div>
                <div className={styles.review_state} aria-live="polite">
                  <b>{t(review.reviewer_id ? 'tracking.review' : 'tracking.queue')}</b>
                  {reviewOffline ? <span>{t('review.offline')}</span> :
                    !review.reviewer_id && review.queue_position != null &&
                    <span className={styles.review_position}>{t('tracking.yourPosition')} <strong>{review.queue_position}</strong></span>}
                </div>
                <button type="button" onClick={() => {
                  setActiveApplicationId(review.id)
                  setActiveView('revision')
                }}>{t('tracking.open')} <span aria-hidden="true">→</span></button>
              </article>
            ))}
          </section>
        ) : (
        <button
          type="button"
          className={`${styles.sidebar_cta} ${hasResumable ? styles.sidebar_cta_resume : ''}`}
          onClick={() => resumableApp ? handleResume(resumableApp) : setActiveView('solicitar')}
        >
          {hasResumable ? (
            <>
              <span className={styles.resume_dot} aria-hidden="true" />
              {t('nav.resumeLoan')}
            </>
          ) : (
            <>
              <span aria-hidden="true">+</span>
              {t('nav.requestLoan')}
            </>
          )}
        </button>
        )}
      </aside>

      <div className={styles.content}>
        <header className={styles.topbar}>
          <div className={styles.topbar_actions}>
            <div className={styles.avatar_menu_wrap} ref={menuRef}>
              <button
                type="button"
                className={styles.user_chip}
                onClick={() => setMenuOpen(o => !o)}
                aria-expanded={menuOpen}
              >
                <div className={styles.user_meta}>
                  <strong>{user.displayName}</strong>
                  <span>{user.role}</span>
                </div>
                <span className={styles.avatar} aria-hidden="true">
                  {user.initials}
                </span>
              </button>

              {menuOpen && (
                <div className={styles.avatar_dropdown}>
                  <div className={styles.dropdown_header}>
                    <span className={styles.dropdown_avatar}>{user.initials}</span>
                    <div className={styles.dropdown_header_meta}>
                      <strong>{user.displayName}</strong>
                      <span>{user.role}</span>
                    </div>
                  </div>
                  <div className={styles.dropdown_divider} />
                  <button
                    type="button"
                    className={styles.dropdown_item}
                    onClick={() => { setMenuOpen(false); setActiveView('configuracion') }}
                  >
                    <IconSettings /> {t('nav.settings')}
                  </button>
                  <div className={styles.dropdown_divider} />
                  <button
                    type="button"
                    className={styles.dropdown_item_danger}
                    onClick={() => { setMenuOpen(false); onLogout() }}
                  >
                    <IconLogout /> {t('topbar.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.main}>
          {decisions.map(r => <div key={r.id} role="status" className={reviewStyles.frm_success_time}>
            <strong>JM-{r.id.slice(0, 6).toUpperCase()} · {r.status === 'rejected' ? t('review.rejected') : t('review.approved')}.</strong>
            <span>{r.review_notes?.trim() || t(r.status === 'rejected' ? 'review.noReason' : 'review.noMessage')}</span>
            <button type="button" onClick={() => {
              const next = [...seen, r.id]
              setSeen(next)
              localStorage.setItem(seenKey, JSON.stringify(next))
            }}>{t('review.dismiss')}</button>
          </div>)}
          {mpReturnMsg && (
            <div
              role="alert"
              style={{
                margin: '0 0 1.25rem',
                padding: '0.85rem 1.1rem',
                borderRadius: '0.85rem',
                background: mpReturnMsg.ok ? '#dcfce7' : '#fee2e2',
                color: mpReturnMsg.ok ? '#166534' : '#991b1b',
                fontWeight: 600,
                fontSize: '0.92rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <span>{mpReturnMsg.text}</span>
              <button
                type="button"
                onClick={() => setMpReturnMsg(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1, color: 'inherit', padding: 0 }}
                aria-label="Cerrar"
              >✕</button>
            </div>
          )}
          {activeView === 'resumen' && (
            <ResumenView key={reviewsKey}
              firstName={firstName}
              onSolicitar={() => setActiveView('solicitar')}
              onGarantias={() => setActiveView('garantias')}
              onPay={() => setActiveView('prestamos')}
              onResume={handleResume}
              onResumableChange={setResumableApp}
            />
          )}
          {activeView === 'prestamos' && (
            <MisPrestamosView
              refreshKey={paymentsRefreshKey}
              onPay={(info) => {
                setActiveLoanPayment(info)
                setActiveView('pagar-cuota')
              }}
            />
          )}
          {activeView === 'solicitudes' && (
            <MisSolicitudesView key={reviews.map(r => r.id + r.status).join(',')}
              onDetalle={(app) => {
                if (app.status === 'signed') { setActiveApplicationId(app.id); setActiveView('revision'); return }
                setActiveApplication(app)
                setActiveView('detalle-solicitud')
              }}
            />
          )}
          {activeView === 'configuracion' && <ConfiguracionView user={user} onUpdate={onUserUpdate} />}
          {activeView === 'calendario' && (
            <CalendarioView
              onPay={(info) => {
                setActiveLoanPayment(info)
                setActiveView('pagar-cuota')
              }}
            />
          )}
          {activeView === 'garantias' && (
            <MisGarantiasView key={reviewsKey} reviews={reviews} onReturned={handleGuaranteeReturn}
              onRegisterTec={() => {
                setPostGuaranteeView('garantias')
                setActiveView('registrar-garantia-tec')
              }}
            />
          )}
          {activeView === 'solicitar' && (
            <SolicitarPrestamoView
              applicationId={activeApplicationId}
              onBack={() => { setActiveApplicationId(null); setActiveView('resumen') }}
              onContinue={(appId) => {
                setActiveApplicationId(appId)
                setActiveView('auditoria')
              }}
              onAddGuarantee={() => {
                setPostGuaranteeView('solicitar')
                setActiveView('registrar-garantia-tec')
              }}
            />
          )}
        </main>
      </div>
    </div>
  )
}

