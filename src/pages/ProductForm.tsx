import { useEffect, useState } from 'react'
import type { Product, ProductUnit } from '../db/schema'
import { saveProduct } from '../db/products'

type Props = { product?: Product; onSaved: () => void; onCancel: () => void }

export default function ProductForm({ product, onSaved, onCancel }: Props) {
  const [name, setName] = useState(product?.name ?? '')
  const [aliases, setAliases] = useState(product?.aliases.join(', ') ?? '')
  const [unit, setUnit] = useState<ProductUnit>(product?.unit ?? 'kg')
  const [cost, setCost] = useState(String(product?.costPrice ?? ''))
  const [selling, setSelling] = useState(String(product?.sellingPrice ?? ''))
  const [qty, setQty] = useState(String(product?.quantityOnHand ?? ''))
  const [expiry, setExpiry] = useState(product?.expiryDate ?? '')
  const [notes, setNotes] = useState(product?.notes ?? '')
  const [error, setError] = useState('')

  useEffect(() => { setError('') }, [product])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const costPrice = Number(cost), sellingPrice = Number(selling)
    const stock = qty === '' ? undefined : Number(qty)
    if (!name.trim() || !Number.isFinite(costPrice) || costPrice < 0 ||
        !Number.isFinite(sellingPrice) || sellingPrice < 0 ||
        (stock !== undefined && (!Number.isFinite(stock) || stock < 0))) {
      setError('Enter a product name and valid non-negative prices and stock quantity.'); return
    }
    try {
      await saveProduct({
        name: name.trim(), aliases: aliases.split(',').map(x => x.trim()).filter(Boolean), unit,
        costPrice, sellingPrice, quantityOnHand: stock,
        expiryDate: expiry || null, notes
      }, product?.id)
      onSaved()
    } catch { setError('Could not save this product. Please try again.') }
  }

  return <form className="product-form" onSubmit={submit}>
    <label>Product name<input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Rice" /></label>
    <label>Aliases, comma separated<input value={aliases} onChange={e => setAliases(e.target.value)} placeholder="e.g. chawal, rice" /></label>
    <div className="form-grid">
      <label>Price unit<select value={unit} onChange={e => setUnit(e.target.value as ProductUnit)}>{(['g','kg','ml','l','piece'] as const).map(u => <option key={u}>{u}</option>)}</select></label>
      <label>Cost price (₹ / {unit})<input type="number" min="0" step="0.01" value={cost} onChange={e => setCost(e.target.value)} required /></label>
      <label>Selling price (₹ / {unit})<input type="number" min="0" step="0.01" value={selling} onChange={e => setSelling(e.target.value)} required /></label>
      <label>Quantity on hand<input type="number" min="0" step="any" value={qty} onChange={e => setQty(e.target.value)} /></label>
      <label>Expiry date<input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} /></label>
    </div>
    <label>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
    {error && <p className="error">{error}</p>}
    <div className="actions"><button type="button" className="secondary" onClick={onCancel}>Cancel</button><button type="submit">Save product</button></div>
  </form>
}