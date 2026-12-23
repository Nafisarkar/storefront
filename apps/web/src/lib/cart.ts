const CART_TOKEN_KEY = 'storefront:cart-token'

/** Returns a stable guest cart token for this browser, creating one on first use. */
export function getCartToken() {
  let token = localStorage.getItem(CART_TOKEN_KEY)
  if (!token) {
    token = crypto.randomUUID()
    localStorage.setItem(CART_TOKEN_KEY, token)
  }
  return token
}
