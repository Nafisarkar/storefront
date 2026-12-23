export type StoreCategory = {
  id: number
  storeId: number
  name: string
}

export type ProductOptionValue = {
  id: number
  value: string
}

export type ProductOption = {
  id: number
  name: string
  values: ProductOptionValue[]
}

export type StoreProduct = {
  id: number
  storeId: number
  categoryId: number | null
  name: string
  description: string | null
  priceCents: number
  image: string | null
  options: ProductOption[]
}
