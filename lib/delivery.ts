import { StoreSettings } from "@/types/settings";

/**
 * COD is disabled — storefront accepts UPI QR verification payments only.
 */
export function isCODAvailable(
  _city: string,
  _paymentSettings?: StoreSettings["payments"]
): boolean {
  return false;
}

/**
 * Computes tiered shipping cost using the higher of order value slab (per ₹1,000)
 * and total piece-count slab (per 10 pcs), with no upper cap:
 * - Slab 1 (<= ₹1,000 or 1–10 pcs): ₹80
 * - Slab 2 (₹1,001–₹2,000 or 11–20 pcs): ₹120
 * - Slab 3 (₹2,001–₹3,000 or 21–30 pcs): ₹140
 * - Slab 4+ (each +₹1,000 or +10 pcs): +₹20 per slab
 */
export function calculateShippingCost(
  subtotal: number,
  totalPieces: number = 1,
  _shippingSettingsOrUnused?: StoreSettings["shipping"] | boolean,
  isFreeShippingCoupon?: boolean
): number {
  const freeShipping =
    typeof _shippingSettingsOrUnused === "boolean"
      ? _shippingSettingsOrUnused
      : Boolean(isFreeShippingCoupon);

  if (freeShipping || subtotal <= 0) return 0;

  const amountSlab = Math.max(1, Math.ceil(subtotal / 1000));
  const qtySlab = Math.max(1, Math.ceil(Math.max(1, totalPieces) / 10));
  const effectiveSlab = Math.max(amountSlab, qtySlab);

  if (effectiveSlab === 1) return 80;
  if (effectiveSlab === 2) return 120;
  return 140 + (effectiveSlab - 3) * 20;
}
