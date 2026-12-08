import { maxDiscountPercentFor, sellingPriceAfterMaxDiscount } from '@/inventory/pricing'
import type { BuyerCategory } from '@/sales/types'
import type { ProductVariant } from '@/inventory/types'

export function listRatePerDisplay(variant: ProductVariant): number {
  let per = variant.sellingCostPerBase
  if (variant.baseKind === 'volume' && variant.defaultDisplayUnit === 'L') per *= 1000
  if (variant.baseKind === 'mass' && variant.defaultDisplayUnit === 'kg') per *= 1000
  return per
}

/** Effective discount % for a buyer category on this SKU (never exceeds SKU max discount cap). */
export function effectivePosDiscountPercent(
  variant: ProductVariant,
  categoryDiscountPercent: number
): number {
  const cap = maxDiscountPercentFor(variant)
  return Math.min(Math.max(0, categoryDiscountPercent), cap)
}

export function sellRatePerDisplay(variant: ProductVariant, categoryDiscountPercent: number): number {
  const pct = effectivePosDiscountPercent(variant, categoryDiscountPercent)
  const perBase = variant.sellingCostPerBase
  const floorBase = sellingPriceAfterMaxDiscount(perBase, pct)
  let display = floorBase
  if (variant.baseKind === 'volume' && variant.defaultDisplayUnit === 'L') display = floorBase * 1000
  if (variant.baseKind === 'mass' && variant.defaultDisplayUnit === 'kg') display = floorBase * 1000
  return Math.round(display * 100) / 100
}

export function categoryDiscountFromRules(
  rules: { category: BuyerCategory; discountPercent: number }[],
  category: BuyerCategory
): number {
  return rules.find((r) => r.category === category)?.discountPercent ?? 0
}