import { useCallback, useEffect, useState } from 'react'
import type { InferResponseType } from 'hono'
import { client, readErrorMessage } from '../lib/api'
import { getCartToken } from '../lib/cart'

type StorefrontClient = typeof client.api.storefront
export type Cart = InferResponseType<StorefrontClient[':slug']['cart']['$get'], 200>
export type CartSelection = { optionId: number; valueId: number }

const cartRequestOptions = () => ({
  headers: { 'X-Cart-Token': getCartToken() },
})

export function useCart(slug: string) {
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [addingId, setAddingId] = useState<number | null>(null)
  const [pendingItemId, setPendingItemId] = useState<number | null>(null)

  const loadCart = useCallback(async () => {
    try {
      const res = await client.api.storefront[':slug'].cart.$get(
        { param: { slug } },
        cartRequestOptions(),
      )
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to load cart'))
        return
      }
      setCart(await res.json())
    } catch {
      setError('Could not load cart')
    }
  }, [slug])

  useEffect(() => {
    void loadCart()
  }, [loadCart])

  const addToCart = async (productId: number, quantity = 1, selections: CartSelection[] = []) => {
    setError(null)
    setAddingId(productId)
    try {
      const res = await client.api.storefront[':slug'].cart.items.$post(
        { param: { slug }, json: { productId, quantity, selections } },
        cartRequestOptions(),
      )
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Could not add to cart'))
        return false
      }
      setCart(await res.json())
      return true
    } catch {
      setError('Could not connect to server')
      return false
    } finally {
      setAddingId(null)
    }
  }

  const updateQuantity = async (itemId: number, quantity: number) => {
    setError(null)
    setPendingItemId(itemId)
    try {
      const res = await client.api.storefront[':slug'].cart.items[':itemId'].$patch(
        { param: { slug, itemId: String(itemId) }, json: { quantity } },
        cartRequestOptions(),
      )
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Could not update cart'))
        return
      }
      setCart(await res.json())
    } catch {
      setError('Could not connect to server')
    } finally {
      setPendingItemId(null)
    }
  }

  const removeItem = async (itemId: number) => {
    setError(null)
    setPendingItemId(itemId)
    try {
      const res = await client.api.storefront[':slug'].cart.items[':itemId'].$delete(
        { param: { slug, itemId: String(itemId) } },
        cartRequestOptions(),
      )
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Could not update cart'))
        return
      }
      setCart(await res.json())
    } catch {
      setError('Could not connect to server')
    } finally {
      setPendingItemId(null)
    }
  }

  return { cart, error, addingId, pendingItemId, addToCart, updateQuantity, removeItem }
}
