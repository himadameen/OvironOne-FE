import { branchesForShop } from '@/data/mock-branches'
import type { BillScanDraft, BillScanLineDraft } from '@/inventory/bill-scan-types'
import type { ProductVariant } from '@/inventory/types'

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function purchaseCostDisplay(variant: ProductVariant): number {
  let per = variant.purchaseCostPerBase
  if (variant.baseKind === 'volume' && variant.defaultDisplayUnit === 'L') per *= 1000
  if (variant.baseKind === 'mass' && variant.defaultDisplayUnit === 'kg') per *= 1000
  return Math.round(per * 100) / 100
}

function sellingCostDisplay(variant: ProductVariant): number {
  let per = variant.sellingCostPerBase
  if (variant.baseKind === 'volume' && variant.defaultDisplayUnit === 'L') per *= 1000
  if (variant.baseKind === 'mass' && variant.defaultDisplayUnit === 'kg') per *= 1000
  return Math.round(per * 100) / 100
}

function defaultExpiryYears(years = 2): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() + years)
  return d.toISOString().slice(0, 10)
}

const SUPPLIERS = ['Asian Paints Ltd', 'Berger Paints India', 'Nerolac Paints', 'Indigo Paints Pvt Ltd']

/**
 * Mock document OCR — replace with API / vision service in production.
 * Picks plausible lines from the shop catalog so preview → receive works end-to-end.
 */
export async function parseSupplierBill(
  file: File,
  shopId: string,
  variants: ProductVariant[]
): Promise<BillScanDraft> {
  await delay(1200 + Math.random() * 900)

  const shopVariants = variants.filter((v) => v.shopId === shopId)
  const branches = branchesForShop(shopId)
  const branchId = branches.find((b) => b.isPrimary)?.id ?? branches[0]?.id ?? 'branch-ambur-main'

  const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null
  const picked = shuffle(shopVariants).slice(0, Math.min(4, Math.max(2, shopVariants.length)))

  const lines: BillScanLineDraft[] = picked.map((variant, index) => {
    const qty =
      variant.defaultDisplayUnit === 'nos'
        ? Math.floor(6 + Math.random() * 24)
        : Math.round((4 + Math.random() * 16) * 10) / 10

    return {
      id: `scan-line-${index}-${Date.now()}`,
      rawDescription: `${variant.brand} ${variant.productName} · ${variant.shadeName} · ${variant.packLabel}`,
      rawSku: variant.sku,
      matchConfidence: 0.97 - index * 0.08,
      variantId: variant.id,
      qty,
      unit: variant.defaultDisplayUnit,
      purchaseCost: purchaseCostDisplay(variant) * (0.98 + Math.random() * 0.04),
      sellingCost: sellingCostDisplay(variant),
      branchId,
      expiryDate: defaultExpiryYears(2),
      included: true,
    }
  })

  if (shopVariants.length > picked.length) {
    const unknown = shopVariants[picked.length] ?? shopVariants[0]
    lines.push({
      id: `scan-line-unknown-${Date.now()}`,
      rawDescription: `Ext roofing enamel white 20L drum`,
      rawSku: `UNK-${Math.floor(Math.random() * 9000) + 1000}`,
      matchConfidence: 0.32,
      variantId: null,
      qty: 2,
      unit: unknown.defaultDisplayUnit,
      purchaseCost: purchaseCostDisplay(unknown),
      sellingCost: sellingCostDisplay(unknown),
      branchId,
      expiryDate: defaultExpiryYears(2),
      included: true,
    })
  }

  const invoiceDate = new Date().toISOString().slice(0, 10)
  const supplierName = SUPPLIERS[Math.floor(Math.random() * SUPPLIERS.length)] ?? SUPPLIERS[0]

  return {
    supplierName,
    invoiceNumber: `${supplierName.slice(0, 2).toUpperCase()}/${invoiceDate.replace(/-/g, '')}/${String(Math.floor(Math.random() * 900) + 100)}`,
    invoiceDate,
    sourceFileName: file.name,
    previewUrl,
    lines,
  }
}

export function revokeBillScanPreview(draft: BillScanDraft | null) {
  if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
}