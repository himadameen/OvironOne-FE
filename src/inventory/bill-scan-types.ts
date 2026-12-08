import type { DisplayUnit } from '@/inventory/types'

export type BillScanStep = 'capture' | 'scanning' | 'review' | 'done'

/** One line extracted from a supplier invoice (editable before commit). */
export type BillScanLineDraft = {
  id: string
  rawDescription: string
  rawSku?: string
  /** 0–1 OCR match confidence to catalog SKU */
  matchConfidence: number
  variantId: string | null
  qty: number
  unit: DisplayUnit
  purchaseCost: number
  sellingCost: number
  branchId: string
  expiryDate: string
  included: boolean
}

export type BillScanDraft = {
  supplierName: string
  invoiceNumber: string
  invoiceDate: string
  sourceFileName: string
  previewUrl: string | null
  lines: BillScanLineDraft[]
}

export type BillScanCommitLine = {
  variantId: string
  branchId: string
  qty: number
  defaultDisplayUnit: DisplayUnit
  purchaseCost: number
  sellingCost: number
  expiryDate?: string
}