
export const SHIPPING_FEE = 300
export const FREE_SHIPPING_THRESHOLD = 5000

export function getShippingCost(amountAfterDiscount: number) {
  return amountAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE
}