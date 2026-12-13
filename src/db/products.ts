
import { db, type Product } from './schema'

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>

function validateProduct(input: ProductInput): ProductInput {
  const name = input.name.trim()

  if (!name) throw new Error('Product name is required.')
  if (!['g', 'kg', 'ml', 'l', 'piece'].includes(input.unit)) {
    throw new Error('Choose a valid unit.')
  }
  if (!Number.isFinite(input.costPrice) || input.costPrice < 0) {
    throw new Error('Cost price must be zero or more.')
  }
  if (!Number.isFinite(input.sellingPrice) || input.sellingPrice < 0) {
    throw new Error('Selling price must be zero or more.')
  }
  if (
    input.quantityOnHand !== undefined &&
    (!Number.isFinite(input.quantityOnHand) || input.quantityOnHand < 0)
  ) {
    throw new Error('Stock quantity must be zero or more.')
  }
  if (
    input.expiryDate &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate) ||
      Number.isNaN(Date.parse(input.expiryDate)))
  ) {
    throw new Error('Expiry date must be a valid ISO date.')
  }

  const aliases = [...new Set(input.aliases.map(a => a.trim()).filter(Boolean))]

  return {
    ...input,
    name,
    aliases,
    notes: input.notes.trim()
  }
}

export async function listProducts(includeDeleted = false): Promise<Product[]> {
  const rows = await db.products.orderBy('name').toArray()
  return includeDeleted ? rows : rows.filter(p => !p.deletedAt)
}

export async function saveProduct(input: ProductInput, id?: string): Promise<void> {
  const clean = validateProduct(input)
  const now = new Date().toISOString()

  if (id) {
    const existing = await db.products.get(id)

    if (!existing || existing.deletedAt) {
      throw new Error('Product no longer exists.')
    }

    await db.products.put({ ...existing, ...clean, updatedAt: now })
  } else {
    await db.products.add({
      ...clean,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    })
  }
}

export async function softDeleteProduct(id: string): Promise<void> {
  const now = new Date().toISOString()
  await db.products.update(id, { deletedAt: now, updatedAt: now })
}

export function normalize(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function findProductMatches(query: string): Promise<Product[]> {
  const normalized = normalize(query)

  if (!normalized) return []

  const products = await listProducts()

  const exactNames = products.filter(
    product => normalize(product.name) === normalized
  )

  // An exact product name takes priority over all other matches.
  if (exactNames.length > 0) return exactNames

  const exactAliases = products.filter(
    product => product.aliases.some(alias => normalize(alias) === normalized)
  )

  // An exact alias also takes priority over partial matches.
  if (exactAliases.length > 0) return exactAliases

  // Prefer names or aliases that begin with the search query.
  const prefixMatches = products.filter(product => {
    const terms = [product.name, ...product.aliases].map(normalize)
    return terms.some(term => term.startsWith(normalized))
  })

  if (prefixMatches.length > 0) return prefixMatches

  // Finally, search for the query anywhere in a product name or alias.
  return products.filter(product => {
    const terms = [product.name, ...product.aliases].map(normalize)
    return terms.some(term => term.includes(normalized))
  })
}

export async function exportProducts(): Promise<string> {
  return JSON.stringify({
    version: 1,
    exportedAt: new Date().toISOString(),
    products: await listProducts(true)
  }, null, 2)
}

export async function importProducts(json: string): Promise<number> {
  const parsed: unknown = JSON.parse(json)

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('products' in parsed) ||
    !Array.isArray(parsed.products)
  ) {
    throw new Error('Invalid backup file.')
  }

  const rows = parsed.products as Product[]
  const ids = new Set<string>()

  const validated = rows.map((p) => {
    if (
      !p ||
      typeof p !== 'object' ||
      typeof p.id !== 'string' ||
      !p.id ||
      typeof p.createdAt !== 'string' ||
      typeof p.updatedAt !== 'string' ||
      typeof p.name !== 'string' ||
      !Array.isArray(p.aliases) ||
      !p.aliases.every((a: unknown) => typeof a === 'string') ||
      typeof p.notes !== 'string' ||
      (p.expiryDate !== null && typeof p.expiryDate !== 'string') ||
      (p.deletedAt !== null && typeof p.deletedAt !== 'string')
    ) {
      throw new Error('Backup contains an invalid product.')
    }

    if (ids.has(p.id)) {
      throw new Error('Backup contains duplicate product IDs.')
    }

    ids.add(p.id)

    const clean = validateProduct({
      name: p.name,
      aliases: p.aliases,
      unit: p.unit,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      quantityOnHand: p.quantityOnHand,
      expiryDate: p.expiryDate,
      notes: p.notes
    })

    return { ...p, ...clean }
  })

  await db.transaction('rw', db.products, async () => {
    await db.products.bulkPut(validated)
  })

  return validated.length
}
