import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, FileUp, Loader2, ScanLine, CheckCircle2, ArrowLeft } from 'lucide-react'
import { BillScanReview } from '@/components/inventory/BillScanReview'
import { InventoryCatalogPageLayout } from '@/components/inventory/InventoryCatalogPageLayout'
import type { BillScanDraft, BillScanLineDraft, BillScanStep } from '@/inventory/bill-scan-types'
import { parseSupplierBill, revokeBillScanPreview } from '@/inventory/bill-scan-parser'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useInventoryStore } from '@/stores/inventory-store'

const ACCEPT = 'image/*,application/pdf'

export function InventoryScanReceivePage() {
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const userEmail = useAuthStore((s) => s.email) || 'shop@demo.local'
  const variants = useInventoryStore((s) => s.variants)
  const receiveBillScanLines = useInventoryStore((s) => s.receiveBillScanLines)

  const [step, setStep] = useState<BillScanStep>('capture')
  const [draft, setDraft] = useState<BillScanDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [receivedCount, setReceivedCount] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => revokeBillScanPreview(draft), [draft])

  const resetFlow = useCallback(() => {
    revokeBillScanPreview(draft)
    setDraft(null)
    setError(null)
    setReceivedCount(0)
    setStep('capture')
  }, [draft])

  const runScan = async (file: File) => {
    setError(null)
    setStep('scanning')
    try {
      revokeBillScanPreview(draft)
      const next = await parseSupplierBill(file, shopId, variants)
      setDraft(next)
      setStep('review')
    } catch {
      setError('Could not read that file. Try a clearer photo or PDF.')
      setStep('capture')
    }
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    void runScan(file)
  }

  const updateLine = (id: string, patch: Partial<BillScanLineDraft>) => {
    setDraft((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        lines: prev.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }
    })
  }

  const includedLines = draft?.lines.filter((l) => l.included) ?? []
  const canConfirm =
    includedLines.length > 0 &&
    includedLines.every((l) => l.variantId && l.qty > 0 && l.branchId)

  const onConfirm = () => {
    if (!draft || !canConfirm) return
    setError(null)
    const payload = includedLines.map((l) => ({
      variantId: l.variantId!,
      branchId: l.branchId,
      qty: l.qty,
      defaultDisplayUnit: l.unit,
      purchaseCost: l.purchaseCost,
      sellingCost: l.sellingCost,
      expiryDate: l.expiryDate,
    }))
    const result = receiveBillScanLines(shopId, userEmail, payload, {
      invoiceNumber: draft.invoiceNumber,
      supplierName: draft.supplierName,
    })
    if (!result.ok) {
      setError(result.message)
      return
    }
    setReceivedCount(result.received)
    setStep('done')
  }

  return (
    <InventoryCatalogPageLayout
      title="Scan & receive"
      description="Upload a supplier bill (photo or PDF). We read line items, match SKUs, and receive stock after you confirm."
      actions={
        step !== 'capture' ? (
          <button type="button" className="btn-secondary !h-10 text-sm" onClick={resetFlow}>
            Start over
          </button>
        ) : null
      }
    >
      <div className="bill-scan-page">
        <div className="bill-scan-flow-head card-widget">
          <StepIndicator step={step} />
        </div>

        {step === 'capture' ? (
          <section className="bill-scan-capture card-widget">
            <div className="bill-scan-capture-hero">
              <span className="bill-scan-icon-ring" aria-hidden>
                <ScanLine className="h-8 w-8 text-brand-primary" />
              </span>
              <h2 className="bill-scan-capture-title">Add your supplier bill</h2>
              <p className="bill-scan-capture-lead">
                Photograph the dealer bill or upload a PDF. Product names, qty, and rates should be
                easy to read.
              </p>
            </div>

            <div className="bill-scan-capture-actions">
              <button
                type="button"
                className="bill-scan-capture-btn bill-scan-capture-btn--primary"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera className="h-6 w-6 shrink-0" aria-hidden />
                <span>
                  <span className="bill-scan-capture-btn-label">Take photo</span>
                  <span className="bill-scan-capture-btn-hint">Opens camera on mobile</span>
                </span>
              </button>
              <button
                type="button"
                className="bill-scan-capture-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp className="h-6 w-6 shrink-0" aria-hidden />
                <span>
                  <span className="bill-scan-capture-btn-label">Upload file</span>
                  <span className="bill-scan-capture-btn-hint">JPEG, PNG, or PDF</span>
                </span>
              </button>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                onFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => {
                onFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />

            {error ? (
              <p className="bill-scan-error" role="alert">
                {error}
              </p>
            ) : null}

            <aside className="bill-scan-demo-note" aria-label="Demo note">
              <p>
                Demo mode — OCR is simulated from your catalog. Connect a document AI service in{' '}
                <code>bill-scan-parser.ts</code> for live bills.
              </p>
            </aside>
          </section>
        ) : null}

        {step === 'scanning' ? (
          <section className="bill-scan-scanning card-widget" aria-live="polite">
            <Loader2 className="h-10 w-10 animate-spin text-brand-primary" aria-hidden />
            <h2 className="text-lg font-semibold text-charcoal">Reading your bill…</h2>
            <p className="max-w-sm text-center text-sm text-muted">
              Detecting supplier, invoice number, and product lines. This usually takes a few
              seconds.
            </p>
          </section>
        ) : null}

        {step === 'review' && draft ? (
          <>
            <BillScanReview shopId={shopId} draft={draft} variants={variants} onChangeLine={updateLine} />
            {error ? (
              <p className="bill-scan-error mt-3" role="alert">
                {error}
              </p>
            ) : null}
            <div className="bill-scan-sticky-foot">
              <p className="bill-scan-sticky-meta text-sm text-muted">
                {includedLines.length} line{includedLines.length === 1 ? '' : 's'} selected
              </p>
              <button
                type="button"
                className="btn-primary !h-11 w-full text-sm sm:!w-auto sm:!min-w-[12rem]"
                disabled={!canConfirm}
                onClick={onConfirm}
              >
                Confirm &amp; update stock
              </button>
            </div>
          </>
        ) : null}

        {step === 'done' ? (
          <section className="bill-scan-done card-widget">
            <CheckCircle2 className="h-12 w-12 text-[#1f6b47]" aria-hidden />
            <h2 className="text-xl font-semibold text-charcoal">Stock updated</h2>
            <p className="text-sm text-muted">
              Recorded <strong>{receivedCount}</strong> receive line
              {receivedCount === 1 ? '' : 's'} from {draft?.supplierName ?? 'supplier bill'}. New
              batch lots appear on Stocks and Batch lots.
            </p>
            <div className="bill-scan-done-actions">
              <Link to="/admin/inventory" className="btn-primary !h-10 text-sm">
                View stocks
              </Link>
              <Link to="/admin/inventory/batches" className="btn-secondary !h-10 text-sm">
                Batch lots
              </Link>
              <button type="button" className="btn-ghost-light !h-10 text-sm" onClick={resetFlow}>
                Scan another bill
              </button>
            </div>
          </section>
        ) : null}

      </div>
    </InventoryCatalogPageLayout>
  )
}

function StepIndicator({ step }: { step: BillScanStep }) {
  const labels = ['Capture', 'Scan', 'Confirm', 'Done'] as const
  const activeIdx = { capture: 0, scanning: 1, review: 2, done: 3 }[step]

  return (
    <ol className="bill-scan-steps" aria-label="Progress">
      {labels.map((label, idx) => (
        <li
          key={label}
          className={cn(
            'bill-scan-step',
            idx < activeIdx && 'bill-scan-step--complete',
            idx === activeIdx && 'bill-scan-step--active',
            idx > activeIdx && 'bill-scan-step--todo'
          )}
        >
          <div className="bill-scan-step-track" aria-hidden>
            <span className="bill-scan-step-dot" />
          </div>
          <span className="bill-scan-step-label">{label}</span>
          {idx === 0 ? (
            <Link to="/admin/inventory" className="bill-scan-back-link">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Back to stocks
            </Link>
          ) : null}
        </li>
      ))}
    </ol>
  )
}