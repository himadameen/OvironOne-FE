import type { DisplayUnit } from '@/inventory/types'

export type BuyerCategory = 'customer' | 'painter' | 'shop_staff'

export const BUYER_CATEGORY_LABEL: Record<BuyerCategory, string> = {
  customer: 'Customer',
  painter: 'Painter',
  shop_staff: 'Shop staff',
}

export interface CategoryDiscountRule {
  category: BuyerCategory
  discountPercent: number
}

export interface SalesContact {
  id: string
  shopId: string
  category: BuyerCategory
  name: string
  phone?: string
  pointsBalance: number
  notes?: string
  active: boolean
}

export interface LoyaltySettings {
  /** Points earned per ₹100 invoice total */
  pointsPer100Inr: number
  /** Optional % of sale as redeemable cashback (display / future use) */
  cashbackPercent: number
  welcomeBonusPoints: number
}

export interface PosCartLine {
  lineId: string
  variantId: string
  qty: number
  unit: DisplayUnit
  listRatePerDisplay: number
  sellRatePerDisplay: number
  discountPercent: number
}

export interface CompletedSale {
  id: string
  shopId: string
  at: string
  reference: string
  buyerCategory: BuyerCategory
  contactId?: string
  contactName?: string
  lines: PosCartLine[]
  subtotalList: number
  subtotalSell: number
  pointsEarned: number
}