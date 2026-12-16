export const CHECKOUT_PRODUCTS = ['pro', 'coach'] as const
export type CheckoutProduct = (typeof CHECKOUT_PRODUCTS)[number]
