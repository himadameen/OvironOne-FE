import type { WheelEvent } from 'react'
import { formatInr } from '@/inventory/format-money'
import { cn } from '@/lib/utils'
import { formatQtySold, type BestSellerRow } from '@/sales/sales-analytics'

interface SalesTopProductsTableProps {
  rows: BestSellerRow[]
  emptyMessage?: string
  /** Fill parent pane height (sales history board). */
  flexHeight?: boolean
}

function ProductTableCols() {
  return (
    <colgroup>
      <col className="sales-products-col-rank" />
      <col className="sales-products-col-product" />
      <col className="sales-products-col-qty" />
      <col className="sales-products-col-rev" />
    </colgroup>
  )
}

function keepWheelInPanel(e: WheelEvent<HTMLDivElement>) {
  const el = e.currentTarget
  const { scrollTop, scrollHeight, clientHeight } = el
  const atTop = scrollTop <= 0 && e.deltaY < 0
  const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && e.deltaY > 0
  if (!atTop && !atBottom) {
    e.stopPropagation()
  }
}

export function SalesTopProductsTable({
  rows,
  emptyMessage = 'No product sales in this range.',
  flexHeight = false,
}: SalesTopProductsTableProps) {
  if (rows.length === 0) {
    return <p className="sales-empty">{emptyMessage}</p>
  }

  return (
    <div
      className={cn(
        'sales-products-table-shell',
        flexHeight && 'sales-products-table-shell--flex'
      )}
    >
      <table className="sales-table sales-products-table sales-products-table--head">
        <ProductTableCols />
        <thead>
          <tr>
            <th scope="col" className="sales-products-th-rank">
              #
            </th>
            <th scope="col">Product</th>
            <th scope="col" className="text-right">
              Qty sold
            </th>
            <th scope="col" className="text-right">
              Revenue
            </th>
          </tr>
        </thead>
      </table>
      <div
        className="sales-products-tbody-scroll"
        tabIndex={0}
        role="region"
        aria-label="Top products list"
        onWheel={keepWheelInPanel}
      >
        <table className="sales-table sales-products-table sales-products-table--body">
          <ProductTableCols />
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.variantId}>
                <td className="sales-products-rank tabular-nums">{idx + 1}</td>
                <td>
                  <p className="sales-products-name">{row.productName}</p>
                  <p className="sales-products-sku tabular-nums">
                    {row.sku}
                    {row.shadeName ? ` · ${row.shadeName}` : ''}
                  </p>
                </td>
                <td className="text-right font-semibold tabular-nums">
                  {formatQtySold(row.qtySold)}
                </td>
                <td className="text-right font-semibold tabular-nums">{formatInr(row.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}