import type { CompletedSale } from '@/sales/types'

export function nextPosSaleReference(shopId: string, sales: CompletedSale[]): string {
  const seq = sales.filter((s) => s.shopId === shopId).length + 1
  return `POS-${String(seq).padStart(5, '0')}`
}