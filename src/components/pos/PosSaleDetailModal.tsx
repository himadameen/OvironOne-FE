import { X } from 'lucide-react'
import { ColorSwatchChip } from '@/components/inventory/ColorSwatchChip'
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock'
import { formatInr } from '@/inventory/format-money'
import type { ProductVariant } from '@/inventory/types'
import {
  BUYER_CATEGORY_LABEL,
  SALE_PAYMENT_LABEL,
  type CompletedSale,
} from '@/sales/types'

function formatSaleTime(at: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(at))
}

interface PosSaleDetailModalProps {
  open: boolean
  sale: CompletedSale | null
  variantMap: Map<string, ProductVariant>
  onClose: () => void
}

export function PosSaleDetailModal({ open, sale, variantMap, onClose }: PosSaleDetailModalProps) {
  useBodyScrollLock(open)

  if (!open || !sale) return null

  const savings =
    sale.savingsAmount > 0 ? sale.savingsAmount : Math.max(0, sale.subtotalList - sale.subtotalSell)

  return (
    <div className="confirm-backdrop" role="presentation" onClick={onClose}>
      <div
        className="support-dialog pos-sale-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-sale-detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pos-sale-dialog-head">
          <div className="min-w-0">
            <p className="pos-sale-dialog-kicker">{formatSaleTime(sale.at)}</p>
            <h2 id="pos-sale-detail-title" className="pos-sale-dialog-title">
              {sale.reference}
            </h2>
            <p className="pos-sale-dialog-sub">
              {BUYER_CATEGORY_LABEL[sale.buyerCategory]}
              {sale.categoryDiscountPercent > 0 ? ` · ${sale.categoryDiscountPercent}%` : ''}
              {sale.contactName ? ` · ${sale.contactName}` : ''}
              {' · '}
              {SALE_PAYMENT_LABEL[sale.paymentMethod]}
            </p>
          </div>
          <button type="button" className="stocks-trade-close" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </header>

        <ul className="pos-sale-dialog-lines">
          {sale.lines.map((line) => {
            const variant = variantMap.get(line.variantId)
            if (!variant) return null
            const lineSell = line.sellRatePerDisplay * line.qty
            const lineList = line.listRatePerDisplay * line.qty
            return (
              <li key={line.lineId} className="pos-sale-dialog-line">
                <ColorSwatchChip hex={variant.shadeHex} className="pos-cart-swatch" />
                <div className="min-w-0 flex-1">
                  <p className="pos-sale-dialog-line-title">{variant.productName}</p>
                  <p className="pos-sale-dialog-line-meta">
                    {variant.sku} · {variant.shadeName} · {line.qty} {line.unit} @{' '}
                    {formatInr(line.sellRatePerDisplay)}/{line.unit}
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
            <dd className="tabular-nums">{formatInr(sale.subtotalList)}</dd>
          </div>
          {savings > 0 ? (
            <div className="pos-checkout-ledger-row pos-checkout-ledger-row--save">
              <dt>Discount saved</dt>
              <dd className="tabular-nums">−{formatInr(savings)}</dd>
            </div>
          ) : null}
          {sale.pointsEarned > 0 ? (
            <div className="pos-checkout-ledger-row">
              <dt>Points earned</dt>
              <dd className="tabular-nums">+{sale.pointsEarned}</dd>
            </div>
          ) : null}
          <div className="pos-sale-dialog-pay-row">
            <dt>Billed amount</dt>
            <dd className="pos-sale-dialog-pay tabular-nums">{formatInr(sale.subtotalSell)}</dd>
          </div>
        </dl>

        <footer className="pos-sale-dialog-foot pos-sale-dialog-foot--single">
          <button type="button" className="btn-primary !h-10 w-full text-sm" onClick={onClose}>
            Close
          </button>
        </footer>
      </div>
    </div>
  )
}