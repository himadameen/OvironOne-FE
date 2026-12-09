import { X } from 'lucide-react'
import { ColorSwatchChip } from '@/components/inventory/ColorSwatchChip'
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock'
import { formatInr } from '@/inventory/format-money'
import type { ProductVariant } from '@/inventory/types'
import {
  BUYER_CATEGORY_LABEL,
  SALE_PAYMENT_LABEL,
  type BuyerCategory,
  type PosCartLine,
  type SalePaymentMethod,
} from '@/sales/types'
import { cn } from '@/lib/utils'

interface PosSaleConfirmModalProps {
  open: boolean
  buyerCategory: BuyerCategory
  contactName?: string
  categoryPct: number
  lines: PosCartLine[]
  variantMap: Map<string, ProductVariant>
  subtotalList: number
  subtotalSell: number
  savings: number
  pointsPreview: number
  saleReference: string
  paymentMethod: SalePaymentMethod | null
  onPaymentMethodChange: (method: SalePaymentMethod) => void
  error?: string | null
  busy?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function PosSaleConfirmModal({
  open,
  buyerCategory,
  contactName,
  categoryPct,
  lines,
  variantMap,
  subtotalList,
  subtotalSell,
  savings,
  pointsPreview,
  saleReference,
  paymentMethod,
  onPaymentMethodChange,
  error,
  busy,
  onClose,
  onConfirm,
}: PosSaleConfirmModalProps) {
  useBodyScrollLock(open)

  if (!open) return null

  return (
    <div className="confirm-backdrop" role="presentation" onClick={onClose}>
      <div
        className="support-dialog pos-sale-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-sale-confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pos-sale-dialog-head">
          <div className="min-w-0">
            <p className="pos-sale-dialog-kicker">Review bill · {saleReference}</p>
            <h2 id="pos-sale-confirm-title" className="pos-sale-dialog-title">
              Confirm sale
            </h2>
            <p className="pos-sale-dialog-sub">
              {BUYER_CATEGORY_LABEL[buyerCategory]}
              {categoryPct > 0 ? ` · ${categoryPct}% tier` : ''}
              {contactName ? ` · ${contactName}` : ' · Walk-in'}
            </p>
          </div>
          <button type="button" className="stocks-trade-close" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </header>

        <ul className="pos-sale-dialog-lines">
          {lines.map((line) => {
            const variant = variantMap.get(line.variantId)
            if (!variant) return null
            const lineList = line.listRatePerDisplay * line.qty
            const lineSell = line.sellRatePerDisplay * line.qty
            return (
              <li key={line.lineId} className="pos-sale-dialog-line">
                <ColorSwatchChip hex={variant.shadeHex} className="pos-cart-swatch" />
                <div className="min-w-0 flex-1">
                  <p className="pos-sale-dialog-line-title">{variant.productName}</p>
                  <p className="pos-sale-dialog-line-meta">
                    {variant.sku} · {line.qty} {line.unit}
                  </p>
                </div>
                <div className="text-right">
                  <p className="pos-sale-dialog-line-sell tabular-nums">{formatInr(lineSell)}</p>
                  {lineSell < lineList ? (
                    <p className="pos-sale-dialog-line-list tabular-nums">{formatInr(lineList)}</p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>

        <dl className="pos-checkout-ledger pos-sale-dialog-ledger">
          <div className="pos-checkout-ledger-row">
            <dt>List total</dt>
            <dd className="tabular-nums">{formatInr(subtotalList)}</dd>
          </div>
          {savings > 0 ? (
            <div className="pos-checkout-ledger-row pos-checkout-ledger-row--save">
              <dt>
                You save
                {categoryPct > 0 ? <span className="pos-checkout-save-pct"> ({categoryPct}%)</span> : null}
              </dt>
              <dd className="tabular-nums">−{formatInr(savings)}</dd>
            </div>
          ) : null}
          {pointsPreview > 0 ? (
            <div className="pos-checkout-ledger-row">
              <dt>Loyalty points</dt>
              <dd className="tabular-nums">+{pointsPreview}</dd>
            </div>
          ) : null}
          <div className="pos-sale-dialog-pay-row">
            <dt>Amount payable</dt>
            <dd className="pos-sale-dialog-pay tabular-nums">{formatInr(subtotalSell)}</dd>
          </div>
        </dl>

        <fieldset className="pos-sale-payment">
          <p className="pos-sale-payment-label">Payment received via</p>
          <div className="pos-sale-payment-chips" role="radiogroup" aria-label="Cash or UPI">
            {(['cash', 'upi'] as const).map((method) => (
              <button
                key={method}
                type="button"
                role="radio"
                aria-checked={paymentMethod === method}
                className={cn(
                  'pos-sale-payment-chip',
                  paymentMethod === method && 'pos-sale-payment-chip--on'
                )}
                onClick={() => onPaymentMethodChange(method)}
              >
                {SALE_PAYMENT_LABEL[method]}
              </button>
            ))}
          </div>
          <p className="pos-sale-payment-hint">
            Cash updates your till; UPI is tracked for bank reconciliation.
          </p>
        </fieldset>

        {error ? (
          <p className="pos-sale-dialog-error" role="alert">
            {error}
          </p>
        ) : null}

        <footer className="pos-sale-dialog-foot">
          <button type="button" className="btn-secondary !h-10 px-5 text-sm" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary !h-10 px-5 text-sm"
            onClick={onConfirm}
            disabled={busy || !paymentMethod}
          >
            {busy ? 'Saving…' : 'Confirm & bill'}
          </button>
        </footer>
      </div>
    </div>
  )
}