import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  BuyerCategory,
  CategoryDiscountRule,
  CompletedSale,
  LoyaltySettings,
  PosCartLine,
  SalesContact,
} from '@/sales/types'
import { BUYER_CATEGORY_LABEL } from '@/sales/types'

const DEFAULT_DISCOUNTS: CategoryDiscountRule[] = [
  { category: 'customer', discountPercent: 5 },
  { category: 'painter', discountPercent: 18 },
  { category: 'shop_staff', discountPercent: 12 },
]

const DEFAULT_LOYALTY: LoyaltySettings = {
  pointsPer100Inr: 1,
  cashbackPercent: 2,
  welcomeBonusPoints: 50,
}

function seedContacts(shopId: string): SalesContact[] {
  const base = (category: BuyerCategory, name: string, phone: string, points: number): SalesContact => ({
    id: `sc-${category}-${name.replace(/\s/g, '-').toLowerCase()}`,
    shopId,
    category,
    name,
    phone,
    pointsBalance: points,
    active: true,
  })
  if (shopId !== 'shop-ambur') {
    return [base('customer', 'Walk-in guest', '', 0)]
  }
  return [
    base('customer', 'Ravi Kumar', '9840012345', 120),
    base('customer', 'Meena Traders', '9444056789', 340),
    base('painter', 'Ahmed Paint Works', '9876543210', 890),
    base('painter', 'Vijay Contractor', '9123456780', 460),
    base('shop_staff', 'Counter — Priya', '9988776655', 210),
    base('shop_staff', 'Yard — Suresh', '9900112233', 95),
  ]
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
    }
  ) => CompletedSale
  ensureShopContacts: (shopId: string) => void
}

function saleRef(seq: number) {
  return `POS-${String(seq).padStart(5, '0')}`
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
          reference: saleRef(sales.filter((s) => s.shopId === shopId).length + 1),
          buyerCategory: input.buyerCategory,
          contactId: contact?.id,
          contactName: contact?.name,
          lines: input.lines,
          subtotalList: input.subtotalList,
          subtotalSell: input.subtotalSell,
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
    { name: 'oviron-sales-v1' }
  )
)

export function discountLabel(category: BuyerCategory): string {
  return `${BUYER_CATEGORY_LABEL[category]} discount`
}