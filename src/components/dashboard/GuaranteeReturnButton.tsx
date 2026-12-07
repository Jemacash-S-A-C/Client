import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { confirmGuaranteeReturn } from '../../services/application.service'
import type { LoanApplication } from '../../types/api.types'
import styles from './MisGarantiasView.module.css'

export function GuaranteeReturnButton({ applicationId, onReturned }: {
  applicationId: string
  onReturned: (loan: LoanApplication) => void
}) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function confirm() {
    if (!window.confirm(t('loan.confirmReturn'))) return
    setBusy(true)
    setError('')
    try {
      onReturned(await confirmGuaranteeReturn(applicationId))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('loan.returnError'))
    } finally { setBusy(false) }
  }
  return <div>
    <button type="button" className={styles.gar_section_add} disabled={busy} onClick={confirm}>
      {t('loan.returnButton')}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>
}
