import { Product } from "@/types";

/**
 * Determines whether a cart line qualifies for wholesale tier pricing.
 */
export function isWholesaleQualified(product: Product, quantity: number): boolean {
  return Boolean(
    product.wholesalePrice &&
      product.wholesalePrice > 0 &&
      product.moq &&
      product.moq > 1 &&
      quantity >= product.moq
  );
}

/**
 * Returns the effective unit price for a given product and quantity,
 * automatically applying wholesale pricing once MOQ is met.
 */
export function getEffectiveUnitPrice(product: Product, quantity: number): number {
  if (isWholesaleQualified(product, quantity) && product.wholesalePrice) {
    return product.wholesalePrice;
  }
  return product.price;
}
