import { useEffect, useState } from 'react'
import { Download, Plus, Search, Trash2, Upload, Pencil } from 'lucide-react'
import { exportProducts, importProducts, listProducts, softDeleteProduct } from '../db/products'
import type { Product } from '../db/schema'
import ProductForm from './ProductForm'
import { formatINR } from '../lib/units'

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null | 'new'>(null)
  const [notice, setNotice] = useState('')
  async function refresh() { setProducts(await listProducts()) }
  useEffect(() => { void refresh() }, [])
  const visible = products.filter(p => `${p.name} ${p.aliases.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  async function backup() {
    const blob = new Blob([await exportProducts()], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = `shop-inventory-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url)
  }
  async function restore(file?: File) {
    if (!file) return
    try { const count = await importProducts(await file.text()); setNotice(`Imported ${count} products.`); await refresh() }
    catch { setNotice('Import failed: invalid backup file.') }
  }
  if (editing) return <section className="panel"><div className="section-heading"><div><p className="eyebrow">PRODUCT DETAILS</p><h2>{editing === 'new' ? 'Add product' : 'Edit product'}</h2></div></div><ProductForm product={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); void refresh() }} /></section>
  return <section className="panel">
    <div className="section-heading"><div><p className="eyebrow">INVENTORY</p><h2>Products</h2><p className="muted">{products.length} active products</p></div><button onClick={() => setEditing('new')}><Plus size={17}/> Add product</button></div>
    <div className="search-box"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products or aliases"/></div>
    {notice && <p className="notice">{notice}</p>}
    <div className="product-list">{visible.map(p => <article className="product-row" key={p.id}><div className="product-info"><strong>{p.name}</strong><span>{formatINR(p.sellingPrice)} / {p.unit} · Cost {formatINR(p.costPrice)}</span>{p.aliases.length > 0 && <small>{p.aliases.join(', ')}</small>}</div><div className="icon-actions"><button className="icon-button" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil size={17}/></button><button className="icon-button danger" aria-label={`Delete ${p.name}`} onClick={async () => { if (confirm(`Delete ${p.name}?`)) { await softDeleteProduct(p.id); await refresh() } }}><Trash2 size={17}/></button></div></article>)}
    {visible.length === 0 && <p className="empty">No products found. Add your first product.</p>}</div>
    <div className="backup-actions"><button className="secondary" onClick={() => void backup()}><Download size={16}/> Export backup</button><label className="button secondary"><Upload size={16}/> Import backup<input hidden type="file" accept="application/json,.json" onChange={e => void restore(e.target.files?.[0])}/></label></div>
  </section>
}