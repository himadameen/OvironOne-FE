import { ChevronDown } from 'lucide-react'
import { ShadeSwatch } from '@/components/inventory/ShadeSwatch'
import { branchesForShop } from '@/data/mock-branches'
import type { BillScanDraft, BillScanLineDraft } from '@/inventory/bill-scan-types'
import { formatInventoryDate } from '@/inventory/format-date'
import { ratePerDisplayUnit } from '@/inventory/display'
import type { ProductVariant } from '@/inventory/types'
import { cn } from '@/lib/utils'

interface BillScanReviewProps {
  shopId: string
  draft: BillScanDraft
  variants: ProductVariant[]
  onChangeLine: (id: string, patch: Partial<BillScanLineDraft>) => void
}

function confidenceLabel(c: number): { text: string; tone: 'ok' | 'warn' | 'muted' } {
  if (c >= 0.85) return { text: 'High match', tone: 'ok' }
  if (c >= 0.55) return { text: 'Review match', tone: 'warn' }
  return { text: 'Needs SKU', tone: 'warn' }
}

export function BillScanReview({ shopId, draft, variants, onChangeLine }: BillScanReviewProps) {
  const branches = branchesForShop(shopId)
  const shopVariants = variants.filter((v) => v.shopId === shopId)
  const included = draft.lines.filter((l) => l.included)

  return (
    <div className="bill-scan-review">
      <header className="bill-scan-invoice card-widget">
        <div className="bill-scan-invoice-grid">
          <div>
            <p className="bill-scan-meta-label">Supplier</p>
            <p className="bill-scan-meta-value">{draft.supplierName}</p>
          </div>
          <div>
            <p className="bill-scan-meta-label">Invoice</p>
            <p className="bill-scan-meta-value tabular-nums">{draft.invoiceNumber}</p>
          </div>
          <div>
            <p className="bill-scan-meta-label">Date</p>
            <p className="bill-scan-meta-value">{formatInventoryDate(draft.invoiceDate)}</p>
          </div>
          <div>
            <p className="bill-scan-meta-label">Lines</p>
            <p className="bill-scan-meta-value">
              {included.length} of {draft.lines.length} to receive
            </p>
          </div>
        </div>
        {draft.previewUrl ? (
          <figure className="bill-scan-thumb">
            <img src={draft.previewUrl} alt="Uploaded bill preview" />
          </figure>
        ) : (
          <p className="bill-scan-doc-name">{draft.sourceFileName}</p>
        )}
      </header>

      <p className="bill-scan-review-hint">
        Check each line — fix SKU, qty, cost, branch, or expiry before you confirm. Uncheck lines you
        want to skip.
      </p>

      <ul className="bill-scan-line-list">
        {draft.lines.map((line) => (
          <BillScanLineCard
            key={line.id}
            line={line}
            branches={branches}
            shopVariants={shopVariants}
            onChange={(patch) => onChangeLine(line.id, patch)}
          />
        ))}
      </ul>
    </div>
  )
}

function BillScanLineCard({
  line,
  branches,
  shopVariants,
  onChange,
}: {
  line: BillScanLineDraft
  branches: ReturnType<typeof branchesForShop>
  shopVariants: ProductVariant[]
  onChange: (patch: Partial<BillScanLineDraft>) => void
}) {
  const variant = shopVariants.find((v) => v.id === line.variantId)
  const conf = confidenceLabel(line.matchConfidence)

  return (
    <li className={cn('bill-scan-line card-widget', !line.included && 'bill-scan-line--off')}>
      <div className="bill-scan-line-head">
        <label className="bill-scan-include">
          <input
            type="checkbox"
            checked={line.included}
            onChange={(e) => onChange({ included: e.target.checked })}
          />
          <span>Receive</span>
        </label>
        <span className={cn('bill-scan-confidence', `bill-scan-confidence--${conf.tone}`)}>
          {conf.text}
        </span>
      </div>

      <p className="bill-scan-raw text-sm text-muted">{line.rawDescription}</p>
      {line.rawSku ? (
        <p className="text-xs text-muted">
          On bill: <span className="tabular-nums font-medium">{line.rawSku}</span>
        </p>
      ) : null}

      {variant ? (
        <div className="bill-scan-matched">
          <ShadeSwatch hex={variant.shadeHex} shadeName={variant.shadeName} />
          <div className="min-w-0">
            <p className="font-medium text-charcoal">{variant.productName}</p>
            <p className="text-xs text-muted">{variant.sku}</p>
          </div>
        </div>
      ) : null}

      <label className="bill-scan-field">
        <span className="bill-scan-field-label">Map to SKU</span>
        <div className="bill-scan-select-wrap">
          <select
            className="stock-form-input bill-scan-select"
            value={line.variantId ?? ''}
            onChange={(e) => {
              const variantId = e.target.value || null
              const picked = shopVariants.find((v) => v.id === variantId)
              onChange({
                variantId,
                unit: picked?.defaultDisplayUnit ?? line.unit,
                matchConfidence: variantId ? 1 : line.matchConfidence,
                ...(picked
                  ? {
                      sellingCost:
                        picked.sellingCostPerBase *
                        (picked.defaultDisplayUnit === 'L' || picked.defaultDisplayUnit === 'kg'
                          ? 1000
                          : 1),
                    }
                  : {}),
              })
            }}
          >
            <option value="">Select product…</option>
            {shopVariants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.sku} — {v.shadeName}
              </option>
            ))}
          </select>
          <ChevronDown className="bill-scan-select-icon" aria-hidden />
        </div>
      </label>

      <div className="bill-scan-field-grid">
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Qty</span>
          <input
            type="number"
            min={0}
            step={line.unit === 'nos' ? 1 : 0.01}
            className="stock-form-input tabular-nums"
            value={line.qty}
            onChange={(e) => onChange({ qty: Number(e.target.value) })}
          />
        </label>
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Unit</span>
          <select
            className="stock-form-input"
            value={line.unit}
            onChange={(e) => onChange({ unit: e.target.value as BillScanLineDraft['unit'] })}
          >
            {['L', 'ml', 'kg', 'g', 'nos'].map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Purc cost (₹)</span>
          <input
            type="number"
            min={0}
            step={0.01}
            className="stock-form-input tabular-nums"
            value={line.purchaseCost}
            onChange={(e) => onChange({ purchaseCost: Number(e.target.value) })}
          />
        </label>
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Sell (₹)</span>
          <input
            type="number"
            min={0}
            step={0.01}
            className="stock-form-input tabular-nums"
            value={line.sellingCost}
            onChange={(e) => onChange({ sellingCost: Number(e.target.value) })}
          />
        </label>
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Branch</span>
          <select
            className="stock-form-input"
            value={line.branchId}
            onChange={(e) => onChange({ branchId: e.target.value })}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="bill-scan-field">
          <span className="bill-scan-field-label">Expiry</span>
          <input
            type="date"
            className="stock-form-input"
            value={line.expiryDate}
            onChange={(e) => onChange({ expiryDate: e.target.value })}
          />
        </label>
      </div>

      {variant ? (
        <p className="bill-scan-line-foot text-xs text-muted">
          List rate {ratePerDisplayUnit(variant.sellingCostPerBase, variant)} · purc on bill ₹
          {line.purchaseCost.toFixed(2)} / {line.unit}
        </p>
      ) : null}
    </li>
  )
}