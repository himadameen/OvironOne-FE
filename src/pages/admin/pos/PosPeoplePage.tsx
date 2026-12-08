import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PosSubnav } from '@/components/pos/PosSubnav'
import {
  BUYER_CATEGORY_LABEL,
  type BuyerCategory,
  type SalesContact,
} from '@/sales/types'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useSalesStore } from '@/stores/sales-store'

const CATEGORIES: BuyerCategory[] = ['customer', 'painter', 'shop_staff']

const emptyContact = (category: BuyerCategory): Omit<SalesContact, 'id' | 'shopId'> => ({
  category,
  name: '',
  phone: '',
  pointsBalance: 0,
  notes: '',
  active: true,
})

export function PosPeoplePage() {
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const discounts = useSalesStore((s) => s.discounts)
  const loyalty = useSalesStore((s) => s.loyalty)
  const contacts = useSalesStore((s) => s.contacts)
  const setCategoryDiscount = useSalesStore((s) => s.setCategoryDiscount)
  const setLoyalty = useSalesStore((s) => s.setLoyalty)
  const upsertContact = useSalesStore((s) => s.upsertContact)
  const deleteContact = useSalesStore((s) => s.deleteContact)
  const ensureShopContacts = useSalesStore((s) => s.ensureShopContacts)

  const [tab, setTab] = useState<BuyerCategory>('painter')
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<Omit<SalesContact, 'id' | 'shopId'> & { id?: string }>(
    emptyContact('painter')
  )

  useEffect(() => {
    ensureShopContacts(shopId)
  }, [shopId, ensureShopContacts])

  const shopContacts = useMemo(
    () => contacts.filter((c) => c.shopId === shopId && c.category === tab),
    [contacts, shopId, tab]
  )

  const discountRow = discounts.find((d) => d.category === tab)

  const openNew = () => {
    setDraft(emptyContact(tab))
    setModalOpen(true)
  }

  const openEdit = (c: SalesContact) => {
    setDraft({
      id: c.id,
      category: c.category,
      name: c.name,
      phone: c.phone ?? '',
      pointsBalance: c.pointsBalance,
      notes: c.notes ?? '',
      active: c.active,
    })
    setModalOpen(true)
  }

  const saveContact = () => {
    if (!draft.name.trim()) return
    upsertContact(shopId, draft)
    setModalOpen(false)
  }

  return (
    <div className="page-wrap pos-page">
      <div className="stocks-catalog-subnav">
        <PosSubnav />
      </div>
      <div className="pos-page-body">
        <header className="stocks-hero card-widget stocks-hero--compact">
          <div className="stocks-hero-copy">
            <h1 className="stocks-hero-title">People &amp; rewards</h1>
            <p className="stocks-hero-desc">
              Set discount % per buyer type, manage contacts, and configure loyalty points /
              cashback rules.
            </p>
          </div>
        </header>

        <section className="pos-panel card-widget">
          <h2 className="pos-section-title">Loyalty program</h2>
          <div className="pos-field-grid">
            <label className="pos-field">
              <span className="pos-field-label">Points per ₹100 sale</span>
              <input
                type="number"
                min={0}
                step={0.5}
                className="stock-form-input tabular-nums"
                value={loyalty.pointsPer100Inr}
                onChange={(e) => setLoyalty({ pointsPer100Inr: Number(e.target.value) })}
              />
            </label>
            <label className="pos-field">
              <span className="pos-field-label">Cashback % (display / future redeem)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                className="stock-form-input tabular-nums"
                value={loyalty.cashbackPercent}
                onChange={(e) => setLoyalty({ cashbackPercent: Number(e.target.value) })}
              />
            </label>
            <label className="pos-field">
              <span className="pos-field-label">Welcome bonus points</span>
              <input
                type="number"
                min={0}
                step={1}
                className="stock-form-input tabular-nums"
                value={loyalty.welcomeBonusPoints}
                onChange={(e) => setLoyalty({ welcomeBonusPoints: Number(e.target.value) })}
              />
            </label>
          </div>
        </section>

        <section className="pos-panel card-widget">
          <div className="pos-people-tabs" role="tablist">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={tab === cat}
                className={cn('pos-people-tab', tab === cat && 'pos-people-tab--on')}
                onClick={() => setTab(cat)}
              >
                {BUYER_CATEGORY_LABEL[cat]}
              </button>
            ))}
          </div>

          <label className="pos-field mt-4">
            <span className="pos-field-label">
              Default discount for {BUYER_CATEGORY_LABEL[tab].toLowerCase()}s
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                className="stock-form-input tabular-nums max-w-[8rem]"
                value={discountRow?.discountPercent ?? 0}
                onChange={(e) => setCategoryDiscount(tab, Number(e.target.value))}
              />
              <span className="text-sm text-muted">% off list price (capped per SKU)</span>
            </div>
          </label>

          <div className="mt-4 flex items-center justify-between gap-2">
            <h2 className="pos-section-title !mb-0">Contacts</h2>
            <button type="button" className="btn-primary !h-9 text-sm" onClick={openNew}>
              <Plus className="mr-1 inline h-4 w-4" />
              Add
            </button>
          </div>

          <ul className="pos-people-list mt-3">
            {shopContacts.length === 0 ? (
              <li className="text-sm text-muted">No contacts yet — add painters, customers, or staff.</li>
            ) : (
              shopContacts.map((c) => (
                <li key={c.id} className="pos-people-row card-widget">
                  <div className="min-w-0">
                    <p className="font-semibold text-charcoal">{c.name}</p>
                    <p className="text-sm text-muted">
                      {c.phone || 'No phone'}
                      {c.notes ? ` · ${c.notes}` : ''}
                    </p>
                  </div>
                  <p className="pos-people-points tabular-nums">{c.pointsBalance} pts</p>
                  <div className="pos-people-actions">
                    <button
                      type="button"
                      className="stocks-icon-btn"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => openEdit(c)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="stocks-icon-btn stocks-icon-btn--danger"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => deleteContact(c.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {modalOpen ? (
        <div className="confirm-backdrop" role="presentation">
          <div
            className="support-dialog stock-form-dialog max-w-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pos-contact-title"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="stock-form-dialog-head">
              <h2 id="pos-contact-title" className="stock-form-dialog-title">
                {draft.id ? 'Edit contact' : 'Add contact'}
              </h2>
            </header>
            <form
              className="stock-form-scroll space-y-3 !mt-2"
              onSubmit={(e) => {
                e.preventDefault()
                saveContact()
              }}
            >
              <label className="pos-field">
                <span className="pos-field-label">Name</span>
                <input
                  className="stock-form-input"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  required
                />
              </label>
              <label className="pos-field">
                <span className="pos-field-label">Phone</span>
                <input
                  className="stock-form-input"
                  value={draft.phone ?? ''}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                />
              </label>
              <label className="pos-field">
                <span className="pos-field-label">Points balance</span>
                <input
                  type="number"
                  min={0}
                  className="stock-form-input tabular-nums"
                  value={draft.pointsBalance}
                  onChange={(e) => setDraft({ ...draft, pointsBalance: Number(e.target.value) })}
                />
              </label>
              <label className="pos-field">
                <span className="pos-field-label">Notes</span>
                <textarea
                  className="stock-form-input stock-form-input--area"
                  rows={2}
                  value={draft.notes ?? ''}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                />
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Active on POS
              </label>
              <footer className="stock-form-foot !mt-2">
                <div className="stock-form-foot-actions ml-auto">
                  <button type="button" className="btn-secondary !h-10" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary !h-10">
                    Save
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}