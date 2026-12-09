import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownUp, Minus, Plus, Settings2, Trash2 } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { PosProductPicker } from '@/components/pos/PosProductPicker'
import { PosSaleConfirmModal } from '@/components/pos/PosSaleConfirmModal'
import { PosSubnav } from '@/components/pos/PosSubnav'
import { ColorSwatchChip } from '@/components/inventory/ColorSwatchChip'
import { formatInr } from '@/inventory/format-money'
import {
  categoryDiscountFromRules,
  listRatePerDisplay,
  sellRatePerDisplay,
} from '@/sales/pos-pricing'
import {
  ALL_BUYER_CATEGORIES,
  BUYER_CATEGORY_LABEL,
  REGISTRY_MENU,
  TRADE_BUYER_CATEGORIES,
  type BuyerCategory,
  type PosCartLine,
  type SalePaymentMethod,
  type TradeBuyerCategory,
} from '@/sales/types'
import { nextPosSaleReference } from '@/sales/pos-sale-reference'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useInventoryStore } from '@/stores/inventory-store'
import { useSalesStore } from '@/stores/sales-store'

function isTradeCategory(cat: BuyerCategory): cat is TradeBuyerCategory {
  return TRADE_BUYER_CATEGORIES.includes(cat as TradeBuyerCategory)
}

function formatRatePerUnit(rate: number, unit: string): string {
  const amount =
    Math.abs(rate - Math.round(rate)) < 0.001
      ? String(Math.round(rate))
      : rate.toFixed(2)
  return `₹${amount}/${unit}`
}

const BUYER_CHIP_SHORT: Record<BuyerCategory, string> = {
  customer: 'Walk-in',
  painter: 'Painter',
  shop_wholesaler: 'Wholesale',
  contractor: 'Contractor',
}

export function PosBillingPage() {
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const userEmail = useAuthStore((s) => s.email) || 'pos@oviron.local'
  const variants = useInventoryStore((s) => s.variants)
  const recordPosSale = useInventoryStore((s) => s.recordPosSale)
  const discounts = useSalesStore((s) => s.discounts)
  const loyalty = useSalesStore((s) => s.loyalty)
  const contacts = useSalesStore((s) => s.contacts)
  const sales = useSalesStore((s) => s.sales)
  const completeSale = useSalesStore((s) => s.completeSale)
  const ensureShopContacts = useSalesStore((s) => s.ensureShopContacts)

  const [buyerCategory, setBuyerCategory] = useState<BuyerCategory>('customer')
  const [contactId, setContactId] = useState('')
  const [lines, setLines] = useState<PosCartLine[]>([])
  const [cartOldestFirst, setCartOldestFirst] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<SalePaymentMethod | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [lastSaleRef, setLastSaleRef] = useState<string | null>(null)

  const MIN_LINE_QTY = 1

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
    setLines((prev) => {
      const existing = prev.find((l) => l.variantId === partial.variantId)
      if (existing) {
        const updated = { ...existing, qty: existing.qty + partial.qty }
        return [updated, ...prev.filter((l) => l.variantId !== partial.variantId)]
      }
      return [
        { ...partial, lineId: `line-${Date.now()}-${Math.random()}` },
        ...prev,
      ]
    })
  }

  const displayLines = useMemo(
    () => (cartOldestFirst ? [...lines].reverse() : lines),
    [lines, cartOldestFirst]
  )

  const totalUnits = useMemo(
    () => lines.reduce((sum, l) => sum + l.qty, 0),
    [lines]
  )

  const subtotalList = lines.reduce((s, l) => s + l.listRatePerDisplay * l.qty, 0)
  const subtotalSell = lines.reduce((s, l) => s + l.sellRatePerDisplay * l.qty, 0)
  const savings = subtotalList - subtotalSell
  const pointsPreview = contactId
    ? Math.floor((subtotalSell / 100) * loyalty.pointsPer100Inr)
    : 0

  const pendingReference = useMemo(
    () => nextPosSaleReference(shopId, sales),
    [shopId, sales]
  )

  const selectedContactName = contactId
    ? categoryContacts.find((c) => c.id === contactId)?.name
    : undefined

  const qtyStep = (variantId: string) => {
    const v = variantMap.get(variantId)
    return v?.baseKind === 'count' ? 1 : 1
  }

  const clampQty = (raw: number, variantId: string) => {
    const step = qtyStep(variantId)
    if (!Number.isFinite(raw) || raw < MIN_LINE_QTY) return MIN_LINE_QTY
    const stepped = Math.round(raw / step) * step
    return Math.max(MIN_LINE_QTY, Math.round(stepped * 1000) / 1000)
  }

  const bumpQty = (lineId: string, delta: number) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.lineId !== lineId) return l
        const step = qtyStep(l.variantId)
        const raw = Math.round((l.qty + delta * step) * 1000) / 1000
        return { ...l, qty: clampQty(raw, l.variantId) }
      })
    )
  }

  const setLineQty = (lineId: string, raw: number, variantId: string) => {
    setLines((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, qty: clampQty(raw, variantId) } : l))
    )
  }

  const removeLine = (lineId: string) => {
    setLines((prev) => prev.filter((l) => l.lineId !== lineId))
  }

  const openConfirm = () => {
    if (lines.length === 0) return
    setConfirmError(null)
    setPaymentMethod(null)
    setConfirmOpen(true)
  }

  const finalizeSale = () => {
    if (lines.length === 0 || !paymentMethod) return
    setConfirmBusy(true)
    setConfirmError(null)

    const reference = nextPosSaleReference(shopId, useSalesStore.getState().sales)
    const stock = recordPosSale(shopId, userEmail, {
      reference,
      lines: lines.map((l) => ({
        variantId: l.variantId,
        qty: l.qty,
        unit: l.unit,
      })),
    })

    if (!stock.ok) {
      setConfirmError(stock.message)
      setConfirmBusy(false)
      return
    }

    const sale = completeSale(shopId, {
      buyerCategory,
      contactId: contactId || undefined,
      lines,
      subtotalList,
      subtotalSell,
      savingsAmount: savings,
      categoryDiscountPercent: categoryPct,
      reference,
      paymentMethod,
    })

    setConfirmBusy(false)
    setConfirmOpen(false)
    setLastSaleRef(sale.reference)
    setLines([])
    setContactId('')
  }

  return (
    <div className="page-wrap pos-page pos-page--billing">
      <div className="stocks-catalog-subnav pos-billing-subnav">
        <PosSubnav />
      </div>

      <div className="pos-billing-toolbar">
        <div className="pos-billing-toolbar-copy">
          <h1 className="pos-billing-title">Billing</h1>
          <p className="pos-billing-meta">
            {categoryPct}% · {BUYER_CATEGORY_LABEL[buyerCategory]} · {loyalty.pointsPer100Inr} pt/₹100
          </p>
        </div>
        <Link to="/admin/pos/discounts" className="btn-secondary !h-9 px-3 text-sm">
          <Settings2 className="mr-1 inline h-3.5 w-3.5" aria-hidden />
          Discounts
        </Link>
      </div>

      {lastSaleRef ? (
        <p className="pos-sale-toast pos-billing-toast" role="status">
          Saved <strong>{lastSaleRef}</strong>
        </p>
      ) : null}

      <div className="pos-billing-shell">
        <div className="pos-billing-enter card-widget">
          <div className="pos-buyer-chips pos-buyer-chips--inline" role="radiogroup" aria-label="Buyer type">
            {ALL_BUYER_CATEGORIES.map((cat) => {
              const pct = categoryDiscountFromRules(discounts, cat)
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={buyerCategory === cat}
                  className={cn(
                    'pos-buyer-chip pos-buyer-chip--inline',
                    buyerCategory === cat && 'pos-buyer-chip--on'
                  )}
                  onClick={() => {
                    setBuyerCategory(cat)
                    setContactId('')
                  }}
                >
                  <span className="pos-buyer-chip-title">{BUYER_CHIP_SHORT[cat]}</span>
                  <span className="pos-buyer-chip-pct">{pct}%</span>
                </button>
              )
            })}
          </div>

          <div className="pos-billing-contact-row">
            <label className="pos-field pos-field--grow min-w-0">
              <span className="sr-only">Contact for points</span>
              <select
                className="stock-form-input !h-9"
                value={contactId}
                onChange={(e) => setContactId(e.target.value)}
              >
                <option value="">No contact — walk-in</option>
                {categoryContacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.phone ? ` (${c.phone})` : ''} · {c.pointsBalance} pts
                  </option>
                ))}
              </select>
            </label>
            {isTradeCategory(buyerCategory) ? (
              <Link
                to={REGISTRY_MENU[buyerCategory].path}
                className="btn-ghost-light !h-9 shrink-0 px-2 text-xs font-semibold"
              >
                Roster
              </Link>
            ) : null}
          </div>

          <PosProductPicker
            shopId={shopId}
            variants={variants}
            buyerCategory={buyerCategory}
            discounts={discounts}
            onAddLine={addLine}
          />
        </div>

        <aside className="pos-billing-cart card-widget">
          <div className="pos-billing-cart-head">
            <span className="pos-panel-label !mb-0">Cart</span>
            {lines.length > 0 ? (
              <div className="pos-cart-head-stats">
                <p className="pos-cart-units-total tabular-nums">
                  {totalUnits % 1 === 0 ? totalUnits : totalUnits.toFixed(2)}
                  <span className="pos-cart-units-label"> total qty</span>
                </p>
                <button
                  type="button"
                  className="pos-cart-sort-btn"
                  title={cartOldestFirst ? 'Newest first' : 'Oldest first'}
                  aria-label={cartOldestFirst ? 'Sort newest first' : 'Sort oldest first'}
                  onClick={() => setCartOldestFirst((v) => !v)}
                >
                  <ArrowDownUp className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            ) : null}
          </div>

          <div className="pos-cart-scroll">
            {lines.length === 0 ? (
              <div className="pos-cart-empty-state" role="status">
                <BrandLogo wordmark size="lg" className="pos-cart-empty-logo" />
                <p className="pos-cart-empty-title">No product has been added</p>
                <p className="pos-cart-empty-hint">Search above or tap a top seller to add items.</p>
              </div>
            ) : (
              <ul className="pos-cart-list pos-cart-list--compact">
                {displayLines.map((line) => {
                  const variant = variantMap.get(line.variantId)
                  if (!variant) return null
                  return (
                    <li key={line.lineId} className="pos-cart-line pos-cart-line--compact">
                      <div className="pos-cart-line-swatch">
                        <ColorSwatchChip hex={variant.shadeHex} className="pos-cart-swatch" />
                      </div>
                      <div className="pos-cart-line-body">
                        <div className="pos-cart-line-primary">
                          <div className="pos-cart-line-copy min-w-0">
                            <p className="pos-cart-line-title" title={variant.productName}>
                              {variant.productName}
                            </p>
                            <p className="pos-cart-line-sub">
                              <span className="tabular-nums">{variant.sku}</span>
                              {' · '}
                              {variant.shadeName}
                              {' · '}
                              {variant.packLabel}
                            </p>
                          </div>
                          <p className="pos-cart-line-total tabular-nums">
                            {formatInr(line.sellRatePerDisplay * line.qty)}
                          </p>
                        </div>
                        <div className="pos-cart-line-secondary">
                          <div className="pos-cart-line-actions">
                            <div
                              className="pos-qty-stepper"
                              role="group"
                              aria-label={`Quantity for ${variant.productName}`}
                            >
                              <button
                                type="button"
                                className="pos-qty-stepper-btn pos-qty-stepper-btn--minus"
                                aria-label={`Decrease quantity for ${variant.productName}`}
                                onClick={() => bumpQty(line.lineId, -1)}
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden />
                              </button>
                              <input
                                type="number"
                                min={MIN_LINE_QTY}
                                step={qtyStep(variant.id)}
                                className="pos-qty-stepper-input tabular-nums"
                                aria-label={`Quantity ${variant.productName}`}
                                value={line.qty}
                                onChange={(e) =>
                                  setLineQty(line.lineId, Number(e.target.value), variant.id)
                                }
                                onBlur={(e) =>
                                  setLineQty(line.lineId, Number(e.target.value), variant.id)
                                }
                              />
                              <button
                                type="button"
                                className="pos-qty-stepper-btn pos-qty-stepper-btn--plus"
                                aria-label={`Increase quantity for ${variant.productName}`}
                                onClick={() => bumpQty(line.lineId, 1)}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden />
                              </button>
                            </div>
                            <span className="pos-cart-rate-chip tabular-nums">
                              {formatRatePerUnit(line.sellRatePerDisplay, line.unit)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="pos-cart-remove"
                            aria-label={`Remove ${variant.productName}`}
                            onClick={() => removeLine(line.lineId)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <footer className="pos-billing-checkout">
            <dl className="pos-checkout-ledger">
              <div className="pos-checkout-ledger-row">
                <dt>List total</dt>
                <dd className="tabular-nums">{formatInr(subtotalList)}</dd>
              </div>
              {savings > 0 ? (
                <div className="pos-checkout-ledger-row pos-checkout-ledger-row--save">
                  <dt>
                    You save
                    {categoryPct > 0 ? (
                      <span className="pos-checkout-save-pct"> ({categoryPct}%)</span>
                    ) : null}
                  </dt>
                  <dd className="tabular-nums">−{formatInr(savings)}</dd>
                </div>
              ) : null}
              {pointsPreview > 0 ? (
                <div className="pos-checkout-ledger-row">
                  <dt>Points</dt>
                  <dd className="tabular-nums">+{pointsPreview}</dd>
                </div>
              ) : null}
            </dl>
            <div className="pos-billing-checkout-actions">
              <p className="pos-billing-total tabular-nums">{formatInr(subtotalSell)}</p>
              <button
                type="button"
                className="btn-primary !h-11 !min-w-[9.5rem] text-sm"
                disabled={lines.length === 0}
                onClick={openConfirm}
              >
                Complete sale
              </button>
            </div>
          </footer>

        </aside>
      </div>

      <PosSaleConfirmModal
        open={confirmOpen}
        buyerCategory={buyerCategory}
        contactName={selectedContactName}
        categoryPct={categoryPct}
        lines={lines}
        variantMap={variantMap}
        subtotalList={subtotalList}
        subtotalSell={subtotalSell}
        savings={savings}
        pointsPreview={pointsPreview}
        saleReference={pendingReference}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        error={confirmError}
        busy={confirmBusy}
        onClose={() => {
          if (confirmBusy) return
          setConfirmOpen(false)
          setConfirmError(null)
        }}
        onConfirm={finalizeSale}
      />

    </div>
  )
}