import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { ShadeSwatch } from '@/components/inventory/ShadeSwatch'
import { searchCatalogVariants } from '@/inventory/catalog-search'
import { formatInr } from '@/inventory/format-money'
import { categoryDiscountFromRules, listRatePerDisplay, sellRatePerDisplay } from '@/sales/pos-pricing'
import { rankTopSoldVariants } from '@/sales/pos-top-sellers'
import type { BuyerCategory } from '@/sales/types'
import type { CategoryDiscountRule, PosCartLine } from '@/sales/types'
import type { ProductVariant } from '@/inventory/types'
import { cn } from '@/lib/utils'
import { useSalesStore } from '@/stores/sales-store'

interface PosProductPickerProps {
  shopId: string
  variants: ProductVariant[]
  buyerCategory: BuyerCategory
  discounts: CategoryDiscountRule[]
  onAddLine: (line: Omit<PosCartLine, 'lineId'>) => void
}

export function PosProductPicker({
  shopId,
  variants,
  buyerCategory,
  discounts,
  onAddLine,
}: PosProductPickerProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [qty, setQty] = useState(1)
  const [highlight, setHighlight] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const sales = useSalesStore((s) => s.sales)
  const categoryPct = categoryDiscountFromRules(discounts, buyerCategory)

  const topVariants = useMemo(
    () => rankTopSoldVariants(shopId, sales, variants, 12),
    [shopId, sales, variants]
  )

  const hits = useMemo(() => {
    if (!query.trim()) {
      return topVariants.map((v) => ({
        variantId: v.id,
        label: v.productName,
        sublabel: `${v.sku} · ${v.shadeName} · ${v.packLabel}`,
        score: 0,
      }))
    }
    return searchCatalogVariants(variants, shopId, query, 12)
  }, [variants, shopId, query, topVariants])

  const browsingTopSellers = !query.trim()
  const showResults = browsingTopSellers ? hits.length > 0 : open && hits.length > 0

  const variantById = useMemo(() => new Map(variants.map((v) => [v.id, v])), [variants])

  useEffect(() => {
    setHighlight(0)
  }, [query, hits.length])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const pick = (variantId: string) => {
    const variant = variantById.get(variantId)
    if (!variant || qty <= 0) return
    const listRate = listRatePerDisplay(variant)
    const sellRate = sellRatePerDisplay(variant, categoryPct)
    const discountPercent =
      listRate > 0 ? Math.round((1 - sellRate / listRate) * 1000) / 10 : 0
    onAddLine({
      variantId,
      qty,
      unit: variant.defaultDisplayUnit,
      listRatePerDisplay: listRate,
      sellRatePerDisplay: sellRate,
      discountPercent,
    })
    setQuery('')
    setQty(1)
    setOpen(false)
    inputRef.current?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) setOpen(true)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, hits.length - 1))
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    }
    if (e.key === 'Enter' && hits[highlight]) {
      e.preventDefault()
      pick(hits[highlight].variantId)
    }
    if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="pos-picker" ref={wrapRef}>
      <div className="pos-picker-row">
        <label className="pos-picker-search stocks-list-search flex-1">
          <Search className="h-4 w-4 text-muted" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            placeholder="Search SKU, product, shade…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            aria-expanded={open}
            aria-controls="pos-picker-list"
            aria-autocomplete="list"
          />
        </label>
        <label className="pos-picker-qty">
          <span className="sr-only">Qty</span>
          <input
            type="number"
            min={0.01}
            step={1}
            className="stock-form-input tabular-nums"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
          />
        </label>
      </div>

      {showResults ? (
        <div className="pos-picker-panel">
          {browsingTopSellers ? (
            <p className="pos-picker-panel-label">Top sellers — tap to add</p>
          ) : null}
          <ul id="pos-picker-list" className="pos-picker-list" role="listbox">
          {hits.map((hit, idx) => {
            const variant = variantById.get(hit.variantId)
            if (!variant) return null
            const sell = sellRatePerDisplay(variant, categoryPct)
            const list = listRatePerDisplay(variant)
            return (
              <li key={hit.variantId} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={idx === highlight}
                  className={cn('pos-picker-option', idx === highlight && 'pos-picker-option--on')}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(hit.variantId)}
                >
                  <ShadeSwatch hex={variant.shadeHex} shadeName={variant.shadeName} />
                  <div className="pos-picker-option-text min-w-0">
                    <p className="pos-picker-option-title">{hit.label}</p>
                    <p className="pos-picker-option-sub">{hit.sublabel}</p>
                  </div>
                  <div className="pos-picker-option-price text-right">
                    <p className="font-semibold tabular-nums text-charcoal">{formatInr(sell)}</p>
                    {sell < list ? (
                      <p className="text-xs text-muted line-through tabular-nums">{formatInr(list)}</p>
                    ) : null}
                  </div>
                </button>
              </li>
            )
          })}
          </ul>
        </div>
      ) : null}

      {open && query.trim() && hits.length === 0 ? (
        <p className="pos-picker-empty">No SKU match — try brand or product name.</p>
      ) : null}
    </div>
  )
}