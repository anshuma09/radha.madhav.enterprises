import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number, currencyCode = "INR") {
  const safePrice = Number.isFinite(price) ? price : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: safePrice % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safePrice);
}
