import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { PosSaleDetailModal } from '@/components/pos/PosSaleDetailModal'
import { SalesTopProductsTable } from '@/components/pos/SalesTopProductsTable'
import { formatInr } from '@/inventory/format-money'
import {
  filterSalesInRange,
  formatSalesPeriodRange,
  getCalendarMonthBounds,
  getSalesPeriodBounds,
  rankBestSellers,
  SALES_PERIOD_OPTIONS,
  summarizeSales,
  type SalesReportPeriod,
} from '@/sales/sales-analytics'
import { downloadSalesBillsCsv } from '@/sales/sales-export'
import {
  BUYER_CATEGORY_LABEL,
  SALE_PAYMENT_LABEL,
  type CompletedSale,
} from '@/sales/types'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useInventoryStore } from '@/stores/inventory-store'
import { useSalesStore } from '@/stores/sales-store'

function formatSaleDateTime(at: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(at))
}

export function PosSalesHistoryPage() {
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const sales = useSalesStore((s) => s.sales)
  const variants = useInventoryStore((s) => s.variants)

  const [period, setPeriod] = useState<SalesReportPeriod>('month')
  const [productRankView, setProductRankView] = useState<'period' | 'calendar_month'>('period')
  const [detailSale, setDetailSale] = useState<CompletedSale | null>(null)

  const variantMap = useMemo(() => new Map(variants.map((v) => [v.id, v])), [variants])

  const bounds = useMemo(() => getSalesPeriodBounds(period), [period])
  const filtered = useMemo(
    () => filterSalesInRange(sales, shopId, bounds.start, bounds.end),
    [sales, shopId, bounds.start, bounds.end]
  )

  const summary = useMemo(() => summarizeSales(filtered), [filtered])
  const bestSellers = useMemo(
    () => rankBestSellers(filtered, variants, 25),
    [filtered, variants]
  )

  const monthBounds = useMemo(() => getCalendarMonthBounds(), [])
  const monthSales = useMemo(
    () => filterSalesInRange(sales, shopId, monthBounds.start, monthBounds.end),
    [sales, shopId, monthBounds.start, monthBounds.end]
  )
  const monthBest = useMemo(
    () => rankBestSellers(monthSales, variants, 25),
    [monthSales, variants]
  )

  const sortedBills = useMemo(
    () => [...filtered].sort((a, b) => b.at.localeCompare(a.at)),
    [filtered]
  )

  const showMonthRankTab = period !== 'month'
  const productRows =
    showMonthRankTab && productRankView === 'calendar_month' ? monthBest : bestSellers

  const downloadBills = () => {
    downloadSalesBillsCsv(
      period,
      bounds.label,
      bounds.start,
      bounds.end,
      summary,
      sortedBills
    )
  }

  return (
    <div className="page-wrap sales-history-page sales-history-page--anchored">
      <header className="stocks-hero card-widget stocks-hero--compact sales-history-hero">
        <div className="stocks-hero-top">
          <div className="stocks-hero-copy">
            <h1 className="stocks-hero-title">Sales history &amp; reports</h1>
            <p className="stocks-hero-desc">
              Bills, cash vs UPI, discounts, and best sellers — one workspace for the selected
              period.
            </p>
          </div>
          <div className="stocks-hero-aside stocks-hero-actions">
            <Link to="/admin/pos" className="btn-primary stocks-hero-btn text-sm">
              New sale
            </Link>
          </div>
        </div>
      </header>

      <div className="sales-history-summary">
        <div className="sales-history-period-card card-widget">
          <p className="sales-history-period-label">View period</p>
          <div className="sales-history-period" role="tablist" aria-label="Report period">
            {SALES_PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={period === opt.id}
                className={cn('sales-period-chip', period === opt.id && 'sales-period-chip--on')}
                onClick={() => {
                  setPeriod(opt.id)
                  setProductRankView('period')
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="sales-history-period-footer">
            <p className="sales-history-period-range">
              {formatSalesPeriodRange(bounds.start, bounds.end)}
              {sortedBills.length > 0 ? ` · ${sortedBills.length} bills` : ''}
            </p>
            <button
              type="button"
              className="btn-secondary sales-history-download-bills !h-9 text-sm"
              disabled={sortedBills.length === 0}
              onClick={downloadBills}
            >
              <Download className="mr-1 inline h-3.5 w-3.5" aria-hidden />
              Download bills CSV
            </button>
          </div>
        </div>

        <div className="sales-kpi-grid sales-history-kpi-grid">
          <article className="card-widget sales-kpi">
            <p className="sales-kpi-label">Revenue</p>
            <p className="sales-kpi-value tabular-nums">{formatInr(summary.revenue)}</p>
            <p className="sales-kpi-meta">{summary.billCount} bills · {bounds.label}</p>
          </article>
          <article className="card-widget sales-kpi">
            <p className="sales-kpi-label">Cash</p>
            <p className="sales-kpi-value tabular-nums">{formatInr(summary.cashTotal)}</p>
          </article>
          <article className="card-widget sales-kpi">
            <p className="sales-kpi-label">UPI / Bank</p>
            <p className="sales-kpi-value tabular-nums">{formatInr(summary.upiTotal)}</p>
          </article>
          <article className="card-widget sales-kpi sales-kpi--save">
            <p className="sales-kpi-label">Customer savings</p>
            <p className="sales-kpi-value tabular-nums">{formatInr(summary.savings)}</p>
            <p className="sales-kpi-meta">Loyalty points +{summary.pointsIssued}</p>
          </article>
        </div>
      </div>

      <div className="sales-history-board card-widget">
        <div className="sales-history-split">
          <section className="sales-history-pane sales-history-pane--bills">
            <header className="sales-history-pane-head">
              <h3 className="sales-history-pane-title">Bills · {bounds.label}</h3>
            </header>
            {sortedBills.length === 0 ? (
              <p className="sales-empty sales-history-pane-empty">No sales in this period.</p>
            ) : (
              <div className="sales-pane-scroll">
                <table className="sales-table sales-table--dense">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Bill</th>
                      <th>Buyer</th>
                      <th>Pay</th>
                      <th className="text-right">Amount</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedBills.map((sale) => (
                      <tr key={sale.id}>
                        <td className="tabular-nums text-muted">{formatSaleDateTime(sale.at)}</td>
                        <td className="font-semibold tabular-nums">{sale.reference}</td>
                        <td className="sales-table-buyer">
                          {BUYER_CATEGORY_LABEL[sale.buyerCategory]}
                          {sale.contactName ? (
                            <span className="sales-table-buyer-sub"> · {sale.contactName}</span>
                          ) : null}
                        </td>
                        <td>
                          <span
                            className={cn(
                              'sales-pay-pill',
                              sale.paymentMethod === 'upi' && 'sales-pay-pill--upi'
                            )}
                          >
                            {SALE_PAYMENT_LABEL[sale.paymentMethod]}
                          </span>
                        </td>
                        <td className="text-right font-semibold tabular-nums">
                          {formatInr(sale.subtotalSell)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            className="sales-view-btn"
                            onClick={() => setDetailSale(sale)}
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="sales-history-pane sales-history-pane--products">
            <header className="sales-history-pane-head">
              <h3 className="sales-history-pane-title">Top products</h3>
              {showMonthRankTab ? (
                <div className="sales-products-view-tabs" role="tablist" aria-label="Top products range">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={productRankView === 'period'}
                    className={cn(
                      'sales-products-view-tab',
                      productRankView === 'period' && 'sales-products-view-tab--on'
                    )}
                    onClick={() => setProductRankView('period')}
                  >
                    {bounds.label}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={productRankView === 'calendar_month'}
                    className={cn(
                      'sales-products-view-tab',
                      productRankView === 'calendar_month' && 'sales-products-view-tab--on'
                    )}
                    onClick={() => setProductRankView('calendar_month')}
                  >
                    This month
                  </button>
                </div>
              ) : (
                <span className="sales-history-pane-badge">{bounds.label}</span>
              )}
            </header>
            <SalesTopProductsTable rows={productRows} flexHeight />
          </section>
        </div>
      </div>

      <PosSaleDetailModal
        open={Boolean(detailSale)}
        sale={detailSale}
        variantMap={variantMap}
        onClose={() => setDetailSale(null)}
      />
    </div>
  )
}