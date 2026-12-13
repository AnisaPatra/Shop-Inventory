import Dexie, { type EntityTable } from 'dexie'

export type ProductUnit = 'g' | 'kg' | 'ml' | 'l' | 'piece'

export interface Product {
  id: string
  name: string
  aliases: string[]
  unit: ProductUnit
  /** Price in INR for one displayed unit (e.g. ₹60 per kg). */
  costPrice: number
  sellingPrice: number
  quantityOnHand?: number
  expiryDate: string | null
  notes: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

class ShopDatabase extends Dexie {
  products!: EntityTable<Product, 'id'>

  constructor() {
    super('shop-inventory')
    this.version(1).stores({
      products: 'id, name, unit, updatedAt, deletedAt, *aliases'
    })
  }
}

export const db = new ShopDatabase()