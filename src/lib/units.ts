
import type { Product, ProductUnit } from '../db/schema'

const baseFactor: Record<ProductUnit, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  piece: 1
}

type UnitDimension = 'mass' | 'volume' | 'count'

const dimension: Record<ProductUnit, UnitDimension> = {
  g: 'mass',
  kg: 'mass',
  ml: 'volume',
  l: 'volume',
  piece: 'count'
}

export function baseQuantity(quantity: number, unit: ProductUnit): number {
  return quantity * baseFactor[unit]
}

export function quantityForMoney(
  product: Product,
  rupees: number
): { quantity: number; unit: ProductUnit } {
  if (
    !(product.sellingPrice > 0) ||
    !(rupees >= 0) ||
    !Number.isFinite(rupees)
  ) {
    throw new Error('A valid selling price and rupee amount are required.')
  }

  const quantity =
    (rupees * baseQuantity(1, product.unit)) / product.sellingPrice

  return {
    quantity: quantity / baseFactor[product.unit],
    unit: product.unit
  }
}

export function moneyForQuantity(
  product: Product,
  quantity: number,
  unit: ProductUnit = product.unit
): number {
  if (dimension[unit] !== dimension[product.unit]) {
    throw new Error(
      `Cannot convert ${unit} to ${product.unit}. Use a matching mass, volume, or count unit.`
    )
  }

  if (
    !(product.sellingPrice >= 0) ||
    !(quantity >= 0) ||
    !Number.isFinite(quantity)
  ) {
    throw new Error('Enter a valid quantity and price.')
  }

  const requestedBase = baseQuantity(quantity, unit)
  const pricePerBase =
    product.sellingPrice / baseQuantity(1, product.unit)

  return requestedBase * pricePerBase
}

export function formatQuantity(quantity: number, unit: ProductUnit): string {
  const rounded = roundResult(quantity)
  return `${rounded.toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })} ${unit}`
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(roundResult(value))
}

export function roundResult(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}