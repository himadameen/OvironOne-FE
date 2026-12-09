import type { ProductVariant } from '@/inventory/types'
import type { CompletedSale } from '@/sales/types'
import { BUYER_CATEGORY_LABEL, SALE_PAYMENT_LABEL } from '@/sales/types'
import {
  formatSalesPeriodRange,
  type BestSellerRow,
  type SalesReportPeriod,
  type SalesReportSummary,
} from '@/sales/sales-analytics'

function csvCell(value: string | number): string {
  const s = String(value)
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const body = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob(['\ufeff', body], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function periodSlug(periodId: SalesReportPeriod, label: string): string {
  const safe = label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  return `${periodId}-${safe}`
}

function reportHeaderRows(
  periodId: SalesReportPeriod,
  periodLabel: string,
  start: Date,
  end: Date
): (string | number)[][] {
  return [
    ['Oviron One — Sales report'],
    ['Report period', periodLabel],
    ['Period key', periodId],
    ['From', start.toISOString()],
    ['To', end.toISOString()],
    ['Range (display)', formatSalesPeriodRange(start, end)],
    ['Generated', new Date().toISOString()],
    [],
  ]
}

export function downloadSalesBillsCsv(
  periodId: SalesReportPeriod,
  periodLabel: string,
  start: Date,
  end: Date,
  summary: SalesReportSummary,
  sales: CompletedSale[]
) {
  const rows: (string | number)[][] = [
  ...reportHeaderRows(periodId, periodLabel, start, end),
    ['Bill count', summary.billCount],
    ['Revenue', summary.revenue.toFixed(2)],
    ['Cash', summary.cashTotal.toFixed(2)],
    ['UPI', summary.upiTotal.toFixed(2)],
    ['Customer savings (INR)', summary.savings.toFixed(2)],
    ['Points issued', summary.pointsIssued],
    [],
    [
      'Reference',
      'Date & time',
      'Buyer type',
      'Contact',
      'Payment',
      'List total',
      'Billed',
      'Discount',
      'Points',
    ],
  ]

  for (const s of sales) {
    const savings =
      s.savingsAmount > 0 ? s.savingsAmount : Math.max(0, s.subtotalList - s.subtotalSell)
    rows.push([
      s.reference,
      new Date(s.at).toISOString(),
      BUYER_CATEGORY_LABEL[s.buyerCategory],
      s.contactName ?? '',
      SALE_PAYMENT_LABEL[s.paymentMethod],
      s.subtotalList.toFixed(2),
      s.subtotalSell.toFixed(2),
      savings.toFixed(2),
      s.pointsEarned,
    ])
  }

  downloadCsv(`oviron-sales-bills-${periodSlug(periodId, periodLabel)}.csv`, rows)
}

export function downloadTopProductsCsv(
  periodId: SalesReportPeriod,
  periodLabel: string,
  start: Date,
  end: Date,
  rows: BestSellerRow[]
) {
  const data: (string | number)[][] = [
  ...reportHeaderRows(periodId, periodLabel, start, end),
    ['Rank', 'SKU', 'Product', 'Shade', 'Qty sold', 'Revenue (INR)'],
  ]
  rows.forEach((r, i) => {
    data.push([i + 1, r.sku, r.productName, r.shadeName, r.qtySold, r.revenue.toFixed(2)])
  })
  downloadCsv(`oviron-top-products-${periodSlug(periodId, periodLabel)}.csv`, data)
}

/** Single workbook-style CSV: summary + bills + top products */
export function downloadFullSalesReportCsv(
  periodId: SalesReportPeriod,
  periodLabel: string,
  start: Date,
  end: Date,
  summary: SalesReportSummary,
  sales: CompletedSale[],
  topProducts: BestSellerRow[],
  variantMap: Map<string, ProductVariant>
) {
  const rows: (string | number)[][] = [
  ...reportHeaderRows(periodId, periodLabel, start, end),
    ['Summary metric', 'Value'],
    ['Bills', summary.billCount],
    ['Revenue (INR)', summary.revenue.toFixed(2)],
    ['Cash (INR)', summary.cashTotal.toFixed(2)],
    ['UPI / Bank (INR)', summary.upiTotal.toFixed(2)],
    ['Customer savings (INR)', summary.savings.toFixed(2)],
    ['Points issued', summary.pointsIssued],
    [],
    ['--- Bills ---'],
    [
      'Reference',
      'When',
      'Buyer',
      'Contact',
      'Payment',
      'List',
      'Billed',
      'You save',
      'Points',
    ],
  ]

  for (const s of sales) {
    const savings =
      s.savingsAmount > 0 ? s.savingsAmount : Math.max(0, s.subtotalList - s.subtotalSell)
    rows.push([
      s.reference,
      new Date(s.at).toLocaleString('en-IN'),
      BUYER_CATEGORY_LABEL[s.buyerCategory],
      s.contactName ?? 'Walk-in',
      SALE_PAYMENT_LABEL[s.paymentMethod],
      s.subtotalList.toFixed(2),
      s.subtotalSell.toFixed(2),
      savings.toFixed(2),
      s.pointsEarned,
    ])
  }

  rows.push([], ['--- Line items ---'], ['Bill', 'SKU', 'Product', 'Qty', 'Unit', 'Line total'])
  for (const s of sales) {
    for (const line of s.lines) {
      const v = variantMap.get(line.variantId)
      rows.push([
        s.reference,
        v?.sku ?? line.variantId,
        v?.productName ?? '',
        line.qty,
        line.unit,
        (line.sellRatePerDisplay * line.qty).toFixed(2),
      ])
    }
  }

  rows.push([], ['--- Top products ---'], ['Rank', 'SKU', 'Product', 'Qty sold', 'Revenue'])
  topProducts.forEach((r, i) => {
    rows.push([i + 1, r.sku, r.productName, r.qtySold, r.revenue.toFixed(2)])
  })

  downloadCsv(`oviron-sales-report-${periodSlug(periodId, periodLabel)}.csv`, rows)
}