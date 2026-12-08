import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings2, Trash2 } from 'lucide-react'
import { PosProductPicker } from '@/components/pos/PosProductPicker'
import { PosSubnav } from '@/components/pos/PosSubnav'
import { ShadeSwatch } from '@/components/inventory/ShadeSwatch'
import { formatInr } from '@/inventory/format-money'
import {
  categoryDiscountFromRules,
  listRatePerDisplay,
  sellRatePerDisplay,
} from '@/sales/pos-pricing'
import { BUYER_CATEGORY_LABEL, type BuyerCategory, type PosCartLine } from '@/sales/types'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useInventoryStore } from '@/stores/inventory-store'
import { useSalesStore } from '@/stores/sales-store'

const CATEGORIES: BuyerCategory[] = ['customer', 'painter', 'shop_staff']

export function PosBillingPage() {
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const variants = useInventoryStore((s) => s.variants)
  const discounts = useSalesStore((s) => s.discounts)
  const loyalty = useSalesStore((s) => s.loyalty)
  const contacts = useSalesStore((s) => s.contacts)
  const completeSale = useSalesStore((s) => s.completeSale)
  const ensureShopContacts = useSalesStore((s) => s.ensureShopContacts)

  const [buyerCategory, setBuyerCategory] = useState<BuyerCategory>('customer')
  const [contactId, setContactId] = useState('')
  const [lines, setLines] = useState<PosCartLine[]>([])
  const [lastSaleRef, setLastSaleRef] = useState<string | null>(null)

  useEffect(() => {
    ensureShopContacts(shopId)
  }, [shopId, ensureShopContacts])

  const categoryPct = categoryDiscountFromRules(discounts, buyerCategory)
  const categoryContacts = contacts.filter(
    (c) => c.shopId === shopId && c.category === buyerCategory && c.active
  )

  const variantMap = useMemo(() => new Map(variants.map((v) => [v.id, v])), [variants])

  const recalcLine = (line: PosCartLine, variantId: string): PosCartLine => {
    const variant = variantMap.get(variantId)
    if (!variant) return line
    const listRate = listRatePerDisplay(variant)
    const sellRate = sellRatePerDisplay(variant, categoryPct)
    const discountPercent =
      listRate > 0 ? Math.round((1 - sellRate / listRate) * 1000) / 10 : 0
    return {
      ...line,
      variantId,
      unit: variant.defaultDisplayUnit,
      listRatePerDisplay: listRate,
      sellRatePerDisplay: sellRate,
      discountPercent,
    }
  }

  useEffect(() => {
    setLines((prev) => prev.map((l) => recalcLine(l, l.variantId)))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recalc when category discount changes
  }, [buyerCategory, categoryPct, variants])

  const addLine = (partial: Omit<PosCartLine, 'lineId'>) => {
    const existing = lines.find((l) => l.variantId === partial.variantId)
    if (existing) {
      setLines(
        lines.map((l) =>
          l.variantId === partial.variantId
            ? { ...l, qty: l.qty + partial.qty }
            : l
        )
      )
      return
    }
    setLines([...lines, { ...partial, lineId: `line-${Date.now()}-${Math.random()}` }])
  }

  const subtotalList = lines.reduce((s, l) => s + l.listRatePerDisplay * l.qty, 0)
  const subtotalSell = lines.reduce((s, l) => s + l.sellRatePerDisplay * l.qty, 0)
  const savings = subtotalList - subtotalSell

  const onComplete = () => {
    if (lines.length === 0) return
    const sale = completeSale(shopId, {
      buyerCategory,
      contactId: contactId || undefined,
      lines,
      subtotalList,
      subtotalSell,
    })
    setLastSaleRef(sale.reference)
    setLines([])
    setContactId('')
  }

  return (
    <div className="page-wrap pos-page">
      <div className="stocks-catalog-subnav">
        <PosSubnav />
      </div>
      <div className="pos-page-body">
        <header className="stocks-hero card-widget stocks-hero--compact">
          <div className="stocks-hero-top">
            <div className="stocks-hero-copy">
              <h1 className="stocks-hero-title">Billing</h1>
              <p className="stocks-hero-desc">
                Search SKU, prices apply per buyer type ({categoryPct}% {BUYER_CATEGORY_LABEL[buyerCategory].toLowerCase()}).
                Earn {loyalty.pointsPer100Inr} pt / ₹100.
              </p>
            </div>
            <div className="stocks-hero-aside">
              <Link to="/admin/pos/people" className="btn-secondary stocks-hero-btn">
                <Settings2 className="h-4 w-4" aria-hidden />
                People &amp; %
              </Link>
            </div>
          </div>
        </header>

        <section className="pos-panel card-widget">
          <p className="pos-panel-label">Buyer type</p>
          <div className="pos-buyer-chips" role="radiogroup" aria-label="Buyer type">
            {CATEGORIES.map((cat) => {
              const pct = categoryDiscountFromRules(discounts, cat)
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={buyerCategory === cat}
                  className={cn('pos-buyer-chip', buyerCategory === cat && 'pos-buyer-chip--on')}
                  onClick={() => {
                    setBuyerCategory(cat)
                    setContactId('')
                  }}
                >
                  <span className="pos-buyer-chip-title">{BUYER_CATEGORY_LABEL[cat]}</span>
                  <span className="pos-buyer-chip-pct">{pct}% off</span>
                </button>
              )
            })}
          </div>

          <label className="pos-field mt-4">
            <span className="pos-field-label">
              {BUYER_CATEGORY_LABEL[buyerCategory]} — link for points
            </span>
            <select
              className="stock-form-input"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
            >
              <option value="">Walk-in (no contact)</option>
              {categoryContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.phone ? ` · ${c.phone}` : ''} · {c.pointsBalance} pts
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="pos-panel card-widget">
          <p className="pos-panel-label">Add items</p>
          <PosProductPicker
            shopId={shopId}
            variants={variants}
            buyerCategory={buyerCategory}
            discounts={discounts}
            onAddLine={addLine}
          />
        </section>

        <section className="pos-panel card-widget pos-cart-panel">
          <div className="flex items-center justify-between gap-2">
            <p className="pos-panel-label !mb-0">Cart</p>
            <span className="text-sm text-muted">{lines.length} line(s)</span>
          </div>

          {lines.length === 0 ? (
            <p className="pos-cart-empty">Search and select products above — qty carries to the next add.</p>
          ) : (
            <ul className="pos-cart-list">
              {lines.map((line) => {
                const variant = variantMap.get(line.variantId)
                if (!variant) return null
                return (
                  <li key={line.lineId} className="pos-cart-line">
                    <ShadeSwatch hex={variant.shadeHex} shadeName={variant.shadeName} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-charcoal">{variant.productName}</p>
                      <p className="text-xs text-muted">{variant.sku}</p>
                    </div>
                    <label className="pos-cart-qty">
                      <span className="sr-only">Quantity</span>
                      <input
                        type="number"
                        min={0.01}
                        step={variant.baseKind === 'count' ? 1 : 0.01}
                        className="stock-form-input tabular-nums !h-9 !w-[4.5rem]"
                        value={line.qty}
                        onChange={(e) => {
                          const qty = Number(e.target.value)
                          setLines(lines.map((l) => (l.lineId === line.lineId ? { ...l, qty } : l)))
                        }}
                      />
                      <span className="text-xs text-muted">{line.unit}</span>
                    </label>
                    <div className="pos-cart-line-money text-right">
                      <p className="font-semibold tabular-nums">{formatInr(line.sellRatePerDisplay * line.qty)}</p>
                      <p className="text-xs text-muted">
                        {formatInr(line.sellRatePerDisplay)} · {line.discountPercent}% off
                      </p>
                    </div>
                    <button
                      type="button"
                      className="stocks-icon-btn stocks-icon-btn--danger"
                      aria-label="Remove line"
                      onClick={() => setLines(lines.filter((l) => l.lineId !== line.lineId))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {lastSaleRef ? (
          <p className="pos-sale-toast" role="status">
            Saved <strong>{lastSaleRef}</strong> — points updated for linked contact.
          </p>
        ) : null}

        <footer className="pos-checkout-foot">
          <div className="pos-checkout-totals">
            <p className="text-sm text-muted">
              List {formatInr(subtotalList)}
              {savings > 0 ? (
                <span className="text-[#1f6b47]"> · You save {formatInr(savings)}</span>
              ) : null}
            </p>
            <p className="pos-checkout-total">
              Total <span className="tabular-nums">{formatInr(subtotalSell)}</span>
            </p>
            {contactId ? (
              <p className="text-xs text-muted">
                +{Math.floor((subtotalSell / 100) * loyalty.pointsPer100Inr)} points to{' '}
                {categoryContacts.find((c) => c.id === contactId)?.name}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="btn-primary !h-12 w-full text-sm sm:!w-auto sm:!min-w-[11rem]"
            disabled={lines.length === 0}
            onClick={onComplete}
          >
            Complete sale
          </button>
        </footer>
      </div>
    </div>
  )
}