import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { formatInr } from '@/inventory/format-money'
import type { CompletedSale } from '@/sales/types'

function formatSaleClock(at: string): string {
  return new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(new Date(at))
}

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

interface PosTodaySalesPanelProps {
  shopId: string
  sales: CompletedSale[]
  onViewSale: (sale: CompletedSale) => void
}

export function PosTodaySalesPanel({ shopId, sales, onViewSale }: PosTodaySalesPanelProps) {
  const today = useMemo(() => new Date(), [])

  const todaySales = useMemo(
    () =>
      sales.filter(
        (s) => s.shopId === shopId && isSameLocalDay(new Date(s.at), today)
      ),
    [sales, shopId, today]
  )

  const todayTotal = useMemo(
    () => todaySales.reduce((sum, s) => sum + s.subtotalSell, 0),
    [todaySales]
  )

  return (
    <section className="pos-today-sales" aria-labelledby="pos-today-sales-title">
      <div className="pos-today-sales-head">
        <div>
          <h3 id="pos-today-sales-title" className="pos-today-sales-title">
            Today&apos;s sales
          </h3>
          <Link to="/admin/sales" className="pos-today-sales-all">
            Full reports →
          </Link>
        </div>
        <p className="pos-today-sales-total tabular-nums">{formatInr(todayTotal)}</p>
      </div>

      {todaySales.length === 0 ? (
        <p className="pos-today-sales-empty">No bills recorded today yet.</p>
      ) : (
        <ul className="pos-today-sales-list">
          {todaySales.map((sale) => (
            <li key={sale.id} className="pos-today-sales-row">
              <div className="pos-today-sales-row-main min-w-0">
                <p className="pos-today-sales-ref tabular-nums">{sale.reference}</p>
                <p className="pos-today-sales-time">{formatSaleClock(sale.at)}</p>
              </div>
              <p className="pos-today-sales-amount tabular-nums">{formatInr(sale.subtotalSell)}</p>
              <button
                type="button"
                className="pos-today-sales-view"
                onClick={() => onViewSale(sale)}
              >
                View details
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}