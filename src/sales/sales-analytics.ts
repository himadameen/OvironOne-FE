import type { ProductVariant } from '@/inventory/types'
import type { CompletedSale } from '@/sales/types'

export type SalesReportPeriod =
  | 'day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'half_year'
  | 'year'
  | 'all'

export const SALES_PERIOD_OPTIONS: { id: SalesReportPeriod; label: string }[] = [
  { id: 'day', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'This quarter' },
  { id: 'half_year', label: 'Half-year' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
]

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

export function getSalesPeriodBounds(
  period: SalesReportPeriod,
  anchor = new Date()
): { start: Date; end: Date; label: string } {
  const opt = SALES_PERIOD_OPTIONS.find((o) => o.id === period)
  const label = opt?.label ?? period

  if (period === 'all') {
    return { start: new Date(0), end: endOfDay(anchor), label }
  }

  if (period === 'day') {
    return { start: startOfDay(anchor), end: endOfDay(anchor), label }
  }

  if (period === 'week') {
    const day = anchor.getDay()
    const diffToMon = (day + 6) % 7
    const start = startOfDay(new Date(anchor))
    start.setDate(start.getDate() - diffToMon)
    const end = endOfDay(new Date(start))
    end.setDate(end.getDate() + 6)
    return { start, end, label }
  }

  if (period === 'month') {
    const start = startOfDay(new Date(anchor.getFullYear(), anchor.getMonth(), 1))
    const end = endOfDay(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0))
    return { start, end, label }
  }

  if (period === 'quarter') {
    const q = Math.floor(anchor.getMonth() / 3)
    const start = startOfDay(new Date(anchor.getFullYear(), q * 3, 1))
    const end = endOfDay(new Date(anchor.getFullYear(), q * 3 + 3, 0))
    return { start, end, label }
  }

  if (period === 'half_year') {
    const startMonth = anchor.getMonth() < 6 ? 0 : 6
    const start = startOfDay(new Date(anchor.getFullYear(), startMonth, 1))
    const end = endOfDay(new Date(anchor.getFullYear(), startMonth + 6, 0))
    return { start, end, label }
  }

  const start = startOfDay(new Date(anchor.getFullYear(), 0, 1))
  const end = endOfDay(new Date(anchor.getFullYear(), 11, 31))
  return { start, end, label }
}

export function formatSalesPeriodRange(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate()
  if (sameDay) return fmt.format(start)
  return `${fmt.format(start)} – ${fmt.format(end)}`
}

export function filterSalesInRange(
  sales: CompletedSale[],
  shopId: string,
  start: Date,
  end: Date
): CompletedSale[] {
  const startMs = start.getTime()
  const endMs = end.getTime()
  return sales.filter((s) => {
    if (s.shopId !== shopId) return false
    const t = new Date(s.at).getTime()
    return t >= startMs && t <= endMs
  })
}

export interface SalesReportSummary {
  billCount: number
  revenue: number
  listTotal: number
  savings: number
  cashTotal: number
  upiTotal: number
  pointsIssued: number
}

export function summarizeSales(filtered: CompletedSale[]): SalesReportSummary {
  let revenue = 0
  let listTotal = 0
  let savings = 0
  let cashTotal = 0
  let upiTotal = 0
  let pointsIssued = 0

  for (const s of filtered) {
    revenue += s.subtotalSell
    listTotal += s.subtotalList
    savings += s.savingsAmount > 0 ? s.savingsAmount : Math.max(0, s.subtotalList - s.subtotalSell)
    pointsIssued += s.pointsEarned
    if (s.paymentMethod === 'upi') upiTotal += s.subtotalSell
    else cashTotal += s.subtotalSell
  }

  return {
    billCount: filtered.length,
    revenue,
    listTotal,
    savings,
    cashTotal,
    upiTotal,
    pointsIssued,
  }
}

export interface BestSellerRow {
  variantId: string
  sku: string
  productName: string
  shadeName: string
  qtySold: number
  revenue: number
}

export function formatQtySold(qty: number): string {
  return Math.abs(qty - Math.round(qty)) < 0.001 ? String(Math.round(qty)) : qty.toFixed(2)
}

export function rankBestSellers(
  filtered: CompletedSale[],
  variants: ProductVariant[],
  limit = 20
): BestSellerRow[] {
  const byId = new Map(variants.map((v) => [v.id, v]))
  const totals = new Map<string, { qty: number; revenue: number }>()

  for (const sale of filtered) {
    for (const line of sale.lines) {
      const cur = totals.get(line.variantId) ?? { qty: 0, revenue: 0 }
      cur.qty += line.qty
      cur.revenue += line.sellRatePerDisplay * line.qty
      totals.set(line.variantId, cur)
    }
  }

  return [...totals.entries()]
    .map(([variantId, t]) => {
      const v = byId.get(variantId)
      return {
        variantId,
        sku: v?.sku ?? variantId,
        productName: v?.productName ?? 'Unknown product',
        shadeName: v?.shadeName ?? '',
        qtySold: t.qty,
        revenue: t.revenue,
      }
    })
    .sort((a, b) => b.revenue - a.revenue || b.qtySold - a.qtySold)
    .slice(0, limit)
}

export function getCalendarMonthBounds(anchor = new Date()) {
  return getSalesPeriodBounds('month', anchor)
}