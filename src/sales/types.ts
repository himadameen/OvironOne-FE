import type { DisplayUnit } from '@/inventory/types'

/** Trade partners with their own registry & discount tier */
export type TradeBuyerCategory = 'painter' | 'shop_wholesaler' | 'contractor'

export type BuyerCategory = 'customer' | TradeBuyerCategory

export const TRADE_BUYER_CATEGORIES: TradeBuyerCategory[] = [
  'painter',
  'shop_wholesaler',
  'contractor',
]

export const ALL_BUYER_CATEGORIES: BuyerCategory[] = ['customer', ...TRADE_BUYER_CATEGORIES]

export const BUYER_CATEGORY_LABEL: Record<BuyerCategory, string> = {
  customer: 'Walk-in customer',
  painter: 'Painter',
  shop_wholesaler: 'Shop wholesaler',
  contractor: 'Contractor',
}

export const BUYER_CATEGORY_HINT: Record<BuyerCategory, string> = {
  customer: 'Retail counter — standard list less walk-in discount.',
  painter: 'Painting contractors & applicators — own roster & discount.',
  shop_wholesaler: 'Other shops buying wholesale from you.',
  contractor: 'Civil / project contractors — site billing & credit.',
}

export const REGISTRY_MENU: Record<
  TradeBuyerCategory,
  { path: string; navLabel: string; registryTitle: string }
> = {
  painter: {
    path: '/admin/pos/painters',
    navLabel: 'Painters',
    registryTitle: 'Painter roster',
  },
  shop_wholesaler: {
    path: '/admin/pos/wholesalers',
    navLabel: 'Shop wholesalers',
    registryTitle: 'Wholesale shop accounts',
  },
  contractor: {
    path: '/admin/pos/contractors',
    navLabel: 'Contractors',
    registryTitle: 'Contractor accounts',
  },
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
  pointsPer100Inr: number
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

export type SalePaymentMethod = 'cash' | 'upi'

export const SALE_PAYMENT_LABEL: Record<SalePaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
}

export interface CompletedSale {
  id: string
  shopId: string
  at: string
  reference: string
  buyerCategory: BuyerCategory
  contactId?: string
  contactName?: string
  paymentMethod: SalePaymentMethod
  lines: PosCartLine[]
  subtotalList: number
  subtotalSell: number
  savingsAmount: number
  categoryDiscountPercent: number
  pointsEarned: number
}

export interface PosSaleStockLine {
  variantId: string
  qty: number
  unit: DisplayUnit
}