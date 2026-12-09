import type { ProductVariant } from '@/inventory/types'
import type { CompletedSale } from '@/sales/types'

/** Default quick-pick SKUs when there is no sale history yet. */
const FALLBACK_TOP_SKUS = [
  'AP-TE-OW-20L',
  'AP-TE-IM-4L',
  'BG-EC-SB-10L',
  'AP-AUP-TC-10L',
  'AP-TUP-GR-1L',
  'JK-WP-40KG',
  'LC-ETH-5L',
  'PN-RL-9',
]

export function rankTopSoldVariants(
  shopId: string,
  sales: CompletedSale[],
  variants: ProductVariant[],
  limit = 12
): ProductVariant[] {
  const byShop = variants.filter((v) => v.shopId === shopId)
  const byId = new Map(byShop.map((v) => [v.id, v]))
  const totals = new Map<string, number>()

  for (const sale of sales) {
    if (sale.shopId !== shopId) continue
    for (const line of sale.lines) {
      totals.set(line.variantId, (totals.get(line.variantId) ?? 0) + line.qty)
    }
  }

  const ranked = [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => byId.get(id))
    .filter((v): v is ProductVariant => Boolean(v))

  if (ranked.length >= limit) return ranked.slice(0, limit)

  const seen = new Set(ranked.map((v) => v.id))
  for (const sku of FALLBACK_TOP_SKUS) {
    if (ranked.length >= limit) break
    const v = byShop.find((x) => x.sku === sku)
    if (v && !seen.has(v.id)) {
      ranked.push(v)
      seen.add(v.id)
    }
  }

  for (const v of byShop) {
    if (ranked.length >= limit) break
    if (!seen.has(v.id)) {
      ranked.push(v)
      seen.add(v.id)
    }
  }

  return ranked.slice(0, limit)
}