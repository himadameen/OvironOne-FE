import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  BuyerCategory,
  CategoryDiscountRule,
  CompletedSale,
  LoyaltySettings,
  PosCartLine,
  SalePaymentMethod,
  SalesContact,
} from '@/sales/types'
import { ALL_BUYER_CATEGORIES, BUYER_CATEGORY_LABEL } from '@/sales/types'

const DEFAULT_DISCOUNTS: CategoryDiscountRule[] = [
  { category: 'customer', discountPercent: 5 },
  { category: 'painter', discountPercent: 18 },
  { category: 'shop_wholesaler', discountPercent: 15 },
  { category: 'contractor', discountPercent: 12 },
]

const DEFAULT_LOYALTY: LoyaltySettings = {
  pointsPer100Inr: 1,
  cashbackPercent: 2,
  welcomeBonusPoints: 50,
}

function seedContacts(shopId: string): SalesContact[] {
  const base = (
    category: BuyerCategory,
    name: string,
    phone: string,
    points: number,
    notes?: string
  ): SalesContact => ({
    id: `sc-${category}-${name.replace(/\s/g, '-').toLowerCase()}`,
    shopId,
    category,
    name,
    phone,
    pointsBalance: points,
    notes,
    active: true,
  })
  if (shopId !== 'shop-ambur') {
    return [base('customer', 'Walk-in guest', '', 0)]
  }
  return [
    base('customer', 'Ravi Kumar', '9840012345', 120),
    base('painter', 'Ahmed Paint Works', '9876543210', 890, 'Regular dealer painter'),
    base('painter', 'Kumar Painting Co.', '9123409876', 220),
    base('shop_wholesaler', 'Meena Traders', '9444056789', 340, 'Vellore wholesale'),
    base('shop_wholesaler', 'Salem Hardware Mart', '9443011223', 510),
    base('contractor', 'Vijay Construction', '9123456780', 460, 'Site projects'),
    base('contractor', 'Greenfield Builders', '9876012345', 180),
  ]
}

function normalizeCategory(raw: string): BuyerCategory {
  if (raw === 'shop_staff') return 'shop_wholesaler'
  if (ALL_BUYER_CATEGORIES.includes(raw as BuyerCategory)) return raw as BuyerCategory
  return 'customer'
}

function mergeDiscounts(rules: CategoryDiscountRule[] | undefined): CategoryDiscountRule[] {
  const map = new Map<BuyerCategory, number>()
  for (const d of DEFAULT_DISCOUNTS) map.set(d.category, d.discountPercent)
  for (const d of rules ?? []) {
    const cat = normalizeCategory(d.category as string)
    map.set(cat, d.discountPercent)
  }
  return ALL_BUYER_CATEGORIES.map((category) => ({
    category,
    discountPercent: map.get(category) ?? 0,
  }))
}

interface SalesState {
  discounts: CategoryDiscountRule[]
  loyalty: LoyaltySettings
  contacts: SalesContact[]
  sales: CompletedSale[]
  setCategoryDiscount: (category: BuyerCategory, discountPercent: number) => void
  setLoyalty: (patch: Partial<LoyaltySettings>) => void
  upsertContact: (shopId: string, input: Omit<SalesContact, 'id' | 'shopId'> & { id?: string }) => string
  deleteContact: (id: string) => void
  completeSale: (
    shopId: string,
    input: {
      buyerCategory: BuyerCategory
      contactId?: string
      lines: PosCartLine[]
      subtotalList: number
      subtotalSell: number
      savingsAmount: number
      categoryDiscountPercent: number
      reference: string
      paymentMethod: SalePaymentMethod
    }
  ) => CompletedSale
  ensureShopContacts: (shopId: string) => void
}

type PersistedSales = {
  discounts?: CategoryDiscountRule[]
  loyalty?: LoyaltySettings
  contacts?: SalesContact[]
  sales?: CompletedSale[]
}

export const useSalesStore = create<SalesState>()(
  persist(
    (set, get) => ({
      discounts: DEFAULT_DISCOUNTS,
      loyalty: DEFAULT_LOYALTY,
      contacts: seedContacts('shop-ambur'),
      sales: [],

      setCategoryDiscount: (category, discountPercent) => {
        set({
          discounts: get().discounts.map((d) =>
            d.category === category ? { ...d, discountPercent: Math.min(100, Math.max(0, discountPercent)) } : d
          ),
        })
      },

      setLoyalty: (patch) => set({ loyalty: { ...get().loyalty, ...patch } }),

      ensureShopContacts: (shopId) => {
        if (get().contacts.some((c) => c.shopId === shopId)) return
        set({ contacts: [...get().contacts, ...seedContacts(shopId)] })
      },

      upsertContact: (shopId, input) => {
        const id = input.id ?? `sc-${Date.now()}`
        const row: SalesContact = {
          id,
          shopId,
          category: input.category,
          name: input.name.trim(),
          phone: input.phone?.trim() || undefined,
          pointsBalance: input.pointsBalance ?? 0,
          notes: input.notes?.trim() || undefined,
          active: input.active,
        }
        const exists = get().contacts.some((c) => c.id === id)
        set({
          contacts: exists
            ? get().contacts.map((c) => (c.id === id ? row : c))
            : [...get().contacts, row],
        })
        return id
      },

      deleteContact: (id) => {
        set({ contacts: get().contacts.filter((c) => c.id !== id) })
      },

      completeSale: (shopId, input) => {
        const { loyalty, contacts, sales } = get()
        const pointsEarned = Math.floor((input.subtotalSell / 100) * loyalty.pointsPer100Inr)
        const contact = input.contactId ? contacts.find((c) => c.id === input.contactId) : undefined

        const sale: CompletedSale = {
          id: `sale-${Date.now()}`,
          shopId,
          at: new Date().toISOString(),
          reference: input.reference,
          buyerCategory: input.buyerCategory,
          contactId: contact?.id,
          contactName: contact?.name,
          paymentMethod: input.paymentMethod,
          lines: input.lines,
          subtotalList: input.subtotalList,
          subtotalSell: input.subtotalSell,
          savingsAmount: input.savingsAmount,
          categoryDiscountPercent: input.categoryDiscountPercent,
          pointsEarned,
        }

        set({
          sales: [sale, ...sales],
          contacts: contact
            ? contacts.map((c) =>
                c.id === contact.id ? { ...c, pointsBalance: c.pointsBalance + pointsEarned } : c
              )
            : contacts,
        })

        return sale
      },
    }),
    {
      name: 'oviron-sales-v1',
      version: 3,
      migrate: (persisted, _version) => {
        const s = persisted as PersistedSales
        return {
          ...s,
          discounts: mergeDiscounts(s.discounts),
          contacts: (s.contacts ?? []).map((c) => ({
            ...c,
            category: normalizeCategory(c.category as string),
          })),
          sales: (s.sales ?? []).map((sale) => ({
            ...sale,
            buyerCategory: normalizeCategory(sale.buyerCategory as string),
            savingsAmount: sale.savingsAmount ?? Math.max(0, sale.subtotalList - sale.subtotalSell),
            categoryDiscountPercent: sale.categoryDiscountPercent ?? 0,
            paymentMethod: sale.paymentMethod ?? ('cash' as SalePaymentMethod),
          })),
        } as SalesState
      },
    }
  )
)

export function discountLabel(category: BuyerCategory): string {
  return `${BUYER_CATEGORY_LABEL[category]} discount`
}