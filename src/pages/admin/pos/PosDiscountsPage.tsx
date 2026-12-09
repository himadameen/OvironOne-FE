import { Link } from 'react-router-dom'
import { PosSubnav } from '@/components/pos/PosSubnav'
import {
  ALL_BUYER_CATEGORIES,
  BUYER_CATEGORY_HINT,
  BUYER_CATEGORY_LABEL,
  REGISTRY_MENU,
  TRADE_BUYER_CATEGORIES,
} from '@/sales/types'
import { useSalesStore } from '@/stores/sales-store'

export function PosDiscountsPage() {
  const discounts = useSalesStore((s) => s.discounts)
  const loyalty = useSalesStore((s) => s.loyalty)
  const setCategoryDiscount = useSalesStore((s) => s.setCategoryDiscount)
  const setLoyalty = useSalesStore((s) => s.setLoyalty)

  return (
    <div className="page-wrap pos-page">
      <div className="stocks-catalog-subnav">
        <PosSubnav />
      </div>
      <div className="pos-page-body">
        <header className="stocks-hero card-widget stocks-hero--compact">
          <div className="stocks-hero-copy">
            <h1 className="stocks-hero-title">Discount strategy</h1>
            <p className="stocks-hero-desc">
              Set list-price discount % for each buyer type. POS never goes below each SKU&apos;s max
              discount cap from inventory.
            </p>
          </div>
        </header>

        <section className="pos-panel card-widget">
          <h2 className="pos-section-title">Discount by buyer type</h2>
          <ul className="pos-discount-tier-list">
            {ALL_BUYER_CATEGORIES.map((cat) => {
              const rule = discounts.find((d) => d.category === cat)
              const tradeLink = TRADE_BUYER_CATEGORIES.includes(cat as (typeof TRADE_BUYER_CATEGORIES)[number])
                ? REGISTRY_MENU[cat as (typeof TRADE_BUYER_CATEGORIES)[number]]
                : null
              return (
                <li key={cat} className="pos-discount-tier card-widget">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-charcoal">{BUYER_CATEGORY_LABEL[cat]}</p>
                    <p className="text-sm text-muted">{BUYER_CATEGORY_HINT[cat]}</p>
                    {tradeLink ? (
                      <Link to={tradeLink.path} className="mt-1 inline-block text-xs font-semibold text-brand-primary">
                        Manage {tradeLink.navLabel.toLowerCase()} →
                      </Link>
                    ) : null}
                  </div>
                  <label className="pos-discount-tier-input">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      className="stock-form-input tabular-nums !w-[5.5rem] !text-center font-semibold"
                      value={rule?.discountPercent ?? 0}
                      onChange={(e) => setCategoryDiscount(cat, Number(e.target.value))}
                    />
                    <span className="text-sm text-muted">%</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="pos-panel card-widget">
          <h2 className="pos-section-title">Points &amp; rewards</h2>
          <div className="pos-field-grid">
            <label className="pos-field">
              <span className="pos-field-label">Points per ₹100 sale</span>
              <input
                type="number"
                min={0}
                step={0.5}
                className="stock-form-input tabular-nums"
                value={loyalty.pointsPer100Inr}
                onChange={(e) => setLoyalty({ pointsPer100Inr: Number(e.target.value) })}
              />
            </label>
            <label className="pos-field">
              <span className="pos-field-label">Cashback % (future redeem)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                className="stock-form-input tabular-nums"
                value={loyalty.cashbackPercent}
                onChange={(e) => setLoyalty({ cashbackPercent: Number(e.target.value) })}
              />
            </label>
            <label className="pos-field">
              <span className="pos-field-label">Welcome bonus points</span>
              <input
                type="number"
                min={0}
                step={1}
                className="stock-form-input tabular-nums"
                value={loyalty.welcomeBonusPoints}
                onChange={(e) => setLoyalty({ welcomeBonusPoints: Number(e.target.value) })}
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  )
}