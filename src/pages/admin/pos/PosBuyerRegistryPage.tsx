import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock'
import { PosSubnav } from '@/components/pos/PosSubnav'
import {
  BUYER_CATEGORY_HINT,
  BUYER_CATEGORY_LABEL,
  REGISTRY_MENU,
  type SalesContact,
  type TradeBuyerCategory,
} from '@/sales/types'
import { categoryDiscountFromRules } from '@/sales/pos-pricing'
import { useAuthStore } from '@/stores/auth-store'
import { useSalesStore } from '@/stores/sales-store'

const emptyContact = (category: TradeBuyerCategory): Omit<SalesContact, 'id' | 'shopId'> => ({
  category,
  name: '',
  phone: '',
  pointsBalance: 0,
  notes: '',
  active: true,
})

export function PosBuyerRegistryPage({ category }: { category: TradeBuyerCategory }) {
  const menu = REGISTRY_MENU[category]
  const shopId = useAuthStore((s) => s.shopId) ?? 'shop-ambur'
  const discounts = useSalesStore((s) => s.discounts)
  const contacts = useSalesStore((s) => s.contacts)
  const sales = useSalesStore((s) => s.sales)
  const setCategoryDiscount = useSalesStore((s) => s.setCategoryDiscount)
  const upsertContact = useSalesStore((s) => s.upsertContact)
  const deleteContact = useSalesStore((s) => s.deleteContact)
  const ensureShopContacts = useSalesStore((s) => s.ensureShopContacts)

  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<Omit<SalesContact, 'id' | 'shopId'> & { id?: string }>(
    emptyContact(category)
  )

  useBodyScrollLock(modalOpen)

  useEffect(() => {
    ensureShopContacts(shopId)
  }, [shopId, ensureShopContacts])

  const shopContacts = useMemo(
    () =>
      contacts
        .filter((c) => c.shopId === shopId && c.category === category)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [contacts, shopId, category]
  )

  const discountPct = categoryDiscountFromRules(discounts, category)

  const salesByContact = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of sales) {
      if (s.shopId !== shopId || s.buyerCategory !== category || !s.contactId) continue
      map.set(s.contactId, (map.get(s.contactId) ?? 0) + 1)
    }
    return map
  }, [sales, shopId, category])

  const openNew = () => {
    setDraft(emptyContact(category))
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
    upsertContact(shopId, { ...draft, category })
    setModalOpen(false)
  }

  return (
    <div className="page-wrap pos-page">
      <div className="stocks-catalog-subnav">
        <PosSubnav />
      </div>
      <div className="pos-page-body">
        <header className="stocks-hero card-widget stocks-hero--compact">
          <div className="stocks-hero-top">
            <div className="stocks-hero-copy">
              <h1 className="stocks-hero-title">{menu.registryTitle}</h1>
              <p className="stocks-hero-desc">{BUYER_CATEGORY_HINT[category]}</p>
            </div>
            <div className="stocks-hero-aside">
              <Link to="/admin/pos" className="btn-secondary stocks-hero-btn text-sm">
                New sale
              </Link>
            </div>
          </div>
        </header>

        <section className="pos-panel card-widget pos-discount-banner">
          <div className="pos-discount-banner-text">
            <p className="pos-panel-label !mb-1">{BUYER_CATEGORY_LABEL[category]} pricing</p>
            <p className="text-sm text-muted">
              Bills on POS use this discount off list (still capped per SKU).{' '}
              <Link to="/admin/pos/discounts" className="font-semibold text-brand-primary">
                All tiers
              </Link>
            </p>
          </div>
          <label className="pos-discount-banner-input">
            <span className="sr-only">Discount percent</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="stock-form-input tabular-nums !text-center !text-lg !font-semibold"
              value={discountPct}
              onChange={(e) => setCategoryDiscount(category, Number(e.target.value))}
            />
            <span className="text-sm font-semibold text-muted">% off</span>
          </label>
        </section>

        <section className="pos-panel card-widget">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="pos-section-title !mb-0">Names &amp; records</h2>
              <p className="text-sm text-muted">{shopContacts.length} on file</p>
            </div>
            <button type="button" className="btn-primary !h-10 text-sm" onClick={openNew}>
              <Plus className="mr-1 inline h-4 w-4" />
              Add {BUYER_CATEGORY_LABEL[category].toLowerCase()}
            </button>
          </div>

          <ul className="pos-people-list mt-3">
            {shopContacts.length === 0 ? (
              <li className="text-sm text-muted">No accounts yet — add names used at billing.</li>
            ) : (
              shopContacts.map((c) => (
                <li key={c.id} className="pos-people-row card-widget">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-charcoal">{c.name}</p>
                    <p className="text-sm text-muted">
                      {c.phone || 'No phone'}
                      {c.notes ? ` · ${c.notes}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {salesByContact.get(c.id) ?? 0} POS bill(s) · {c.active ? 'Active' : 'Hidden on POS'}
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
                {draft.id ? 'Edit record' : `Add ${BUYER_CATEGORY_LABEL[category].toLowerCase()}`}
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
                <span className="pos-field-label">Name / business</span>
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
                  placeholder="GSTIN, credit terms, site name…"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Show on POS when this buyer type is selected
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