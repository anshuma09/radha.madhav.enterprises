"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";
import { formatPrice } from "@/lib/utils";
import { getEffectiveUnitPrice } from "@/lib/pricing";
import { Loader } from "@/components/ui/Loader";
import { QrCodeDisplay } from "@/components/ui/QrCodeDisplay";
import type { Coupon } from "@/types";
import { validateCoupon } from "@/lib/api/coupons";
import { placeOrder } from "@/lib/api/orders";
import { IS_DEMO_MODE } from "@/lib/demo";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { DEFAULT_STORE_SETTINGS } from "@/lib/config";
import { calculateShippingCost } from "@/lib/delivery";
import {
  Tag,
  User,
  Info,
  Mail,
  Phone,
  MapPin,
  Package,
  Building2,
  ShieldCheck,
  QrCode,
  Copy,
  Check,
  AlertTriangle,
  Upload,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

export default function CheckoutPage() {
  const { items, total, itemCount, clearCart } = useCart();
  const { addToast } = useToast();
  const router = useRouter();
  const { user } = useAuth();
  const { settings } = useSettings();

  const [isProcessing, setIsProcessing] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [copiedField, setCopiedField] = useState<"upiId" | "upiNumber" | null>(null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({
    orderType: "retail" as "retail" | "wholesale",
    companyName: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "IN",
    isCorporatePackaging: false,
    dispatchNotes: "",
    utrNumber: "",
  });

  React.useEffect(() => {
    if (!user) {
      setShowAuthModal(true);
    } else {
      const names = user.name ? user.name.split(" ") : ["", ""];
      setFormData((prev) => ({
        ...prev,
        firstName: prev.firstName || names[0] || "",
        lastName: prev.lastName || names.slice(1).join(" ") || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
        companyName: prev.companyName || user.companyName || "",
      }));
    }
  }, [user]);

  const handleLoginRedirect = () => {
    router.push(`/auth/login?redirect=/checkout`);
  };

  // Tiered shipping (higher of amount slab or piece slab, uncapped) + zero GST
  const deliveryCharge = calculateShippingCost(
    total,
    itemCount,
    Boolean(activeCoupon?.isFreeShipping)
  );

  const discount = activeCoupon
    ? total * (activeCoupon.discountPercentage / 100)
    : 0;
  const discountedSubtotal = Math.max(0, total - discount);

  const packagingCharge =
    formData.isCorporatePackaging && settings.operations.enableCorporatePackaging
      ? settings.operations.corporatePackagingFee || 0
      : 0;

  const grandTotal = discountedSubtotal + deliveryCharge + packagingCharge;

  // Dynamic exact-amount UPI QR using Aunty's details
  const upiId = settings.payments.bankDetails.upiId || DEFAULT_STORE_SETTINGS.payments.bankDetails.upiId;
  const upiNumber =
    settings.payments.bankDetails.upiNumber || DEFAULT_STORE_SETTINGS.payments.bankDetails.upiNumber || "9896832066";
  const payeeName =
    settings.payments.bankDetails.accountName || DEFAULT_STORE_SETTINGS.payments.bankDetails.accountName;
  const dynamicUpiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    payeeName
  )}&am=${grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Radha Madhav Order Payment")}`;

  const copyText = async (value: string, field: "upiId" | "upiNumber") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
      addToast("Copied to clipboard!", "success");
    } catch {
      addToast("Unable to copy automatically. Please copy manually.", "info");
    }
  };

  const fetchPostalData = async (pincode: string) => {
    if (pincode.length !== 6) return;
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const data = await res.json();
      if (data[0]?.Status === "Success") {
        const postOffice = data[0].PostOffice[0];
        setFormData((prev) => ({
          ...prev,
          city: postOffice.District,
          state: postOffice.State,
        }));
      }
    } catch (err) {
      console.error("Postal API failed:", err);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    setIsValidatingCoupon(true);
    setCouponError("");

    try {
      const res = await validateCoupon(couponCode);
      if (res.isValid && res.coupon) {
        setActiveCoupon(res.coupon);
        setCouponCode("");
        addToast(`Promo code applied! ${res.coupon.discountPercentage}% off.`, "success");
      } else {
        setCouponError(res.message || "Invalid promo code");
        setActiveCoupon(null);
      }
    } catch {
      setCouponError("Failed to validate promo code");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setActiveCoupon(null);
    setCouponError("");
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const buildOrderPayload = (uploadedScreenshotUrl?: string) => ({
    userId: user?.id,
    items,
    paymentMethod: "upi" as const,
    shippingDetails: {
      name: `${formData.firstName} ${formData.lastName}`.trim(),
      companyName:
        formData.orderType === "wholesale" ? formData.companyName.trim() : undefined,
      email: formData.email,
      phone: formData.phone,
      street: formData.address,
      city: formData.city,
      state: formData.state,
      zipCode: formData.zipCode,
      country: formData.country,
    },
    total,
    options: {
      orderPrefix: settings.operations.orderPrefix,
      orderType: formData.orderType,
      deliveryCharge,
      gstAmount: 0,
      isFreeShipping: Boolean(activeCoupon?.isFreeShipping),
      gift_wrap_charge: packagingCharge,
      isGift: formData.isCorporatePackaging,
      giftMessage: formData.dispatchNotes || undefined,
      utrNumber: formData.utrNumber.trim(),
      upiScreenshotUrl: uploadedScreenshotUrl || undefined,
      couponDetails: activeCoupon
        ? {
            code: activeCoupon.code,
            discountAmount: discount,
            finalAmount: grandTotal,
            ownerName: activeCoupon.ownerName,
          }
        : undefined,
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      addToast("Your cart is empty", "error");
      return;
    }

    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!formData.utrNumber.trim()) {
      addToast("Please enter the UPI Transaction ID / UTR number after paying.", "error");
      return;
    }

    setIsProcessing(true);

    let uploadedScreenshotUrl = "";
    if (screenshotFile && !IS_DEMO_MODE) {
      try {
        const { uploadFile } = await import("@/lib/api/storage");
        uploadedScreenshotUrl = await uploadFile(screenshotFile, "upi-screenshots");
      } catch {
        addToast("Screenshot upload skipped; UTR reference will still be submitted.", "info");
      }
    }

    if (IS_DEMO_MODE) {
      try {
        const payload = buildOrderPayload(uploadedScreenshotUrl);
        await placeOrder(user.id, payload.items, payload.shippingDetails, payload.total, {
          ...payload.options,
          paymentMethod: "upi",
        });
        clearCart();
        addToast("Demo UPI order submitted! View it in Orders & Admin Console.", "success");
        router.push("/checkout/success");
      } catch (err: unknown) {
        addToast(err instanceof Error ? err.message : "Demo checkout failed", "error");
        setIsProcessing(false);
      }
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setShowAuthModal(true);
        setIsProcessing(false);
        return;
      }

      const response = await fetch("/api/orders/bank-transfer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(buildOrderPayload(uploadedScreenshotUrl)),
      });

      const data = await response.json();
      if (data.success) {
        clearCart();
        addToast("Order submitted! Pending UPI transaction verification.", "success");
        router.push("/checkout/success");
      } else {
        throw new Error(data.error || "Checkout failed");
      }
    } catch (error: unknown) {
      addToast(error instanceof Error ? error.message : "Checkout failed", "error");
      setIsProcessing(false);
    }
  };

  React.useEffect(() => {
    if (items.length === 0 && !isProcessing) {
      router.push("/cart");
    }
  }, [items.length, isProcessing, router]);

  const renderOrderSummary = (isMobile = false) => (
    <div
      className={`bg-white border border-secondary rounded-xl p-4 sm:p-6 shadow-sm ${
        !isMobile ? "sticky top-24" : ""
      }`}
    >
      <h2 className="text-lg sm:text-xl font-serif font-bold mb-4 sm:mb-6 flex items-center gap-2">
        <Package className="w-4 h-4 sm:w-5 sm:h-5 text-gold" />
        {isMobile ? "Review Your Order" : "Order Summary"}
      </h2>

      <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-6 max-h-56 sm:max-h-80 overflow-y-auto pr-1 sm:pr-2">
        {items.map((item) => {
          const unitPrice = getEffectiveUnitPrice(item.product, item.quantity);
          return (
            <div key={item.id} className="flex gap-3 sm:gap-4">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-muted rounded-md flex-shrink-0 overflow-hidden border border-secondary">
                {item.product.images?.[0] && (
                  <img
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex flex-col justify-center flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium line-clamp-1">{item.product.name}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground">
                  Qty: {item.quantity} × {formatPrice(unitPrice)}
                </p>
                <p className="text-xs sm:text-sm font-semibold">
                  {formatPrice(unitPrice * item.quantity)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Partner / Promo Code */}
      <div className="mb-4 sm:mb-6 pt-4 sm:pt-5 border-t border-secondary">
        {!activeCoupon ? (
          <div className="space-y-2">
            <p className="text-[11px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 sm:mb-2">
              Partner / Promo Code
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="ENTER CODE"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full pl-9 pr-3 py-2 border border-secondary rounded-md text-xs sm:text-sm focus:outline-none focus:border-gold uppercase"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={isValidatingCoupon || !couponCode}
                className="bg-navy text-white px-3.5 sm:px-4 rounded-md text-xs sm:text-sm font-semibold hover:bg-gold transition-colors disabled:opacity-50 shrink-0"
              >
                {isValidatingCoupon ? <Loader size="sm" /> : "Apply"}
              </button>
            </div>
            {couponError && <p className="text-xs text-red-600">{couponError}</p>}
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Tag className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-xs sm:text-sm font-bold text-emerald-800 truncate">{activeCoupon.code}</span>
                <span className="text-[11px] text-emerald-700">
                  {activeCoupon.discountPercentage}% discount applied
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="text-xs font-semibold text-red-600 hover:underline px-2 shrink-0"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-secondary pt-3.5 sm:pt-4 space-y-2 sm:space-y-2.5 text-xs sm:text-sm">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Subtotal ({itemCount} {itemCount === 1 ? "pc" : "pcs"})</span>
          <span className="font-medium tabular-nums">{formatPrice(total)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Shipping (Slab-based)</span>
          <span className="font-semibold text-emerald-700 tabular-nums">
            {deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
          </span>
        </div>
        {activeCoupon && (
          <div className="flex justify-between gap-2 text-emerald-700 font-semibold">
            <span>Discount ({activeCoupon.code})</span>
            <span className="tabular-nums">-{formatPrice(discount)}</span>
          </div>
        )}
        {packagingCharge > 0 && (
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Corporate Packaging</span>
            <span className="tabular-nums">{formatPrice(packagingCharge)}</span>
          </div>
        )}
        <div className="flex justify-between items-baseline text-base sm:text-lg font-serif font-bold pt-3 sm:pt-4 border-t border-secondary">
          <span>Total Payable</span>
          <span className="text-navy tabular-nums">{formatPrice(grandTotal)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-6 sm:py-10 md:py-12">
      <div className="border-b border-secondary pb-4 sm:pb-6 mb-6 sm:mb-10">
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-gold">
          {settings.business.companyName}
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground mt-1">
          Wholesale &amp; Retail Checkout
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-12">
        <div className="w-full lg:w-2/3">
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-8">
            <div className="lg:hidden mb-5">{renderOrderSummary(true)}</div>

            {/* Order Type Selector: Retail vs Wholesale B2B */}
            <div className="bg-primary p-4 sm:p-6 rounded-xl border border-secondary space-y-3.5 sm:space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Building2 className="w-4 h-4 text-gold" />
                Order Account Type
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, orderType: "retail" }))}
                  className={`p-3 sm:p-4 rounded-lg border text-left transition-all ${
                    formData.orderType === "retail"
                      ? "border-navy bg-white ring-1 ring-navy shadow-sm"
                      : "border-secondary bg-white/60 hover:bg-white"
                  }`}
                >
                  <p className="font-semibold text-xs sm:text-sm text-foreground">Retail / Individual</p>
                  <p className="text-[10.5px] sm:text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    Personal order &amp; doorstep delivery
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, orderType: "wholesale" }))}
                  className={`p-3 sm:p-4 rounded-lg border text-left transition-all ${
                    formData.orderType === "wholesale"
                      ? "border-navy bg-white ring-1 ring-navy shadow-sm"
                      : "border-secondary bg-white/60 hover:bg-white"
                  }`}
                >
                  <p className="font-semibold text-xs sm:text-sm text-foreground">Wholesale / Shop</p>
                  <p className="text-[10.5px] sm:text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    Include Shop / Business Name on Order
                  </p>
                </button>
              </div>

              {formData.orderType === "wholesale" && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Shop / Business Name *
                  </label>
                  <input
                    required
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleInputChange}
                    placeholder="e.g. Shree Radhe Gift & Variety Store"
                    className="w-full border border-secondary rounded-lg px-3.5 py-2.5 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
              )}
            </div>

            {/* Step 1: Contact & Dispatch Address */}
            <div className="bg-primary p-4 sm:p-6 rounded-xl border border-secondary space-y-5 sm:space-y-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <User className="w-4 h-4 text-gold" />
                Contact &amp; Delivery Information
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    First Name *
                  </label>
                  <input
                    required
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Last Name *
                  </label>
                  <input
                    required
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      required
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full border border-secondary rounded-lg pl-10 pr-3.5 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    />
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      required
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full border border-secondary rounded-lg pl-10 pr-3.5 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-secondary space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="w-4 h-4 text-gold" />
                  Shipping / Dispatch Address
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                      Street / Shop / House Address *
                    </label>
                    <input
                      required
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="House / Shop No., Building, Street, Locality"
                      className="w-full border border-secondary rounded-lg px-3.5 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                      Pincode *
                    </label>
                    <input
                      required
                      type="text"
                      name="zipCode"
                      value={formData.zipCode}
                      onChange={(e) => {
                        handleInputChange(e);
                        if (e.target.value.length === 6) fetchPostalData(e.target.value);
                      }}
                      placeholder="281121"
                      className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm font-mono outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                      City *
                    </label>
                    <input
                      required
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                      State *
                    </label>
                    <input
                      required
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1">
                      Country
                    </label>
                    <select
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full border border-secondary rounded-lg px-3 py-2.5 bg-white text-sm outline-none focus:border-gold"
                    >
                      <option value="IN">India</option>
                    </select>
                  </div>
                </div>
              </div>

              {settings.operations.enableCorporatePackaging && (
                <div className="pt-2 border-t border-secondary space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isCorporatePackaging}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          isCorporatePackaging: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-navy"
                    />
                    <span className="text-sm font-medium text-foreground">
                      Add Order / Dispatch Note
                      {settings.operations.corporatePackagingFee > 0 &&
                        ` (+${formatPrice(settings.operations.corporatePackagingFee)})`}
                    </span>
                  </label>
                  {formData.isCorporatePackaging && (
                    <textarea
                      name="dispatchNotes"
                      value={formData.dispatchNotes}
                      onChange={handleInputChange}
                      placeholder="Add preferred transport, gift note, or packing instructions..."
                      className="w-full border border-secondary rounded-lg px-3.5 py-2.5 bg-white text-sm outline-none focus:border-gold h-20 resize-none"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Dynamic UPI QR Payment ONLY */}
            <div className="bg-primary p-4 sm:p-6 rounded-xl border border-secondary space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
                  Step 2 — Scan Dynamic UPI QR &amp; Enter UTR
                </div>
                <span className="text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  UPI Only • Exact Amount Pre-Filled
                </span>
              </div>

              <div className="bg-white rounded-xl sm:rounded-2xl border border-secondary p-3.5 sm:p-5 md:p-6 shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center">
                  {/* Dynamic QR Column */}
                  <div className="md:col-span-5 flex flex-col items-center text-center bg-muted/40 rounded-xl p-3.5 sm:p-4 border border-secondary/70">
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-navy mb-2">
                      <QrCode className="w-4 h-4 text-gold shrink-0" />
                      <span>Scan via GPay / PhonePe / Paytm</span>
                    </div>
                    <QrCodeDisplay
                      value={dynamicUpiUri}
                      size={168}
                      className="w-[160px] h-[160px] sm:w-[188px] sm:h-[188px]"
                      alt={`UPI QR Code for ${formatPrice(grandTotal)}`}
                    />
                    <div className="mt-2.5 sm:mt-3">
                      <p className="text-[11px] sm:text-xs text-muted-foreground">Exact Payable Amount</p>
                      <p className="text-xl sm:text-2xl font-serif font-bold text-navy tabular-nums">
                        {formatPrice(grandTotal)}
                      </p>
                    </div>
                    <a
                      href={dynamicUpiUri}
                      className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-slate-ink transition-colors md:hidden"
                    >
                      Open UPI App Directly
                    </a>
                  </div>

                  {/* Payee Details + UTR Input */}
                  <div className="md:col-span-7 space-y-3.5 sm:space-y-4">
                    <div className="bg-muted/60 border border-secondary rounded-xl p-3 sm:p-4 space-y-2.5 text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] sm:text-[11px] uppercase tracking-wider">
                          Banking Payee Name
                        </span>
                        <span className="font-bold text-xs sm:text-sm text-foreground break-words">{payeeName}</span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-secondary/70">
                        <div className="min-w-0">
                          <span className="text-muted-foreground block text-[10px] sm:text-[11px] uppercase tracking-wider">
                            UPI ID
                          </span>
                          <span className="font-mono font-semibold text-xs sm:text-sm text-navy break-all">
                            {upiId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(upiId, "upiId")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-secondary text-xs font-medium hover:bg-secondary/40 flex-shrink-0"
                        >
                          {copiedField === "upiId" ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-secondary/70">
                        <div className="min-w-0">
                          <span className="text-muted-foreground block text-[10px] sm:text-[11px] uppercase tracking-wider">
                            UPI Mobile Number
                          </span>
                          <span className="font-mono font-semibold text-xs sm:text-sm text-navy break-all">
                            {upiNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(upiNumber, "upiNumber")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-secondary text-xs font-medium hover:bg-secondary/40 flex-shrink-0"
                        >
                          {copiedField === "upiNumber" ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-foreground mb-1.5">
                        UPI Transaction ID / UTR Number *
                      </label>
                      <input
                        required
                        type="text"
                        name="utrNumber"
                        value={formData.utrNumber}
                        onChange={handleInputChange}
                        placeholder="e.g. 432198765432 or T2412121034..."
                        className="w-full border border-secondary rounded-lg px-3 sm:px-3.5 py-2 sm:py-2.5 bg-white text-xs sm:text-sm font-mono outline-none focus:border-gold"
                      />
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        After scanning &amp; paying <strong>{formatPrice(grandTotal)}</strong>, paste your 12-digit UTR / UPI Ref ID above. Your order stays Pending until our team verifies payment and marks it Confirmed.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Payment Screenshot (Optional)
                      </label>
                      <label className="flex items-center gap-2.5 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-lg border border-dashed border-secondary bg-muted/30 hover:bg-muted/60 cursor-pointer text-xs text-muted-foreground transition-colors">
                        <Upload className="w-4 h-4 text-gold flex-shrink-0" />
                        <span className="truncate">
                          {screenshotFile ? screenshotFile.name : "Attach UPI payment screenshot (optional)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Strict No Return Notice */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1 leading-relaxed">
                  <p className="font-semibold">No Return Policy Notice</p>
                  <p>
                    All orders follow a strict <strong>No Return Policy</strong>. If you receive a damaged or wrong item, share a continuous parcel <strong>unboxing video</strong> within <strong>2 hours of delivery</strong> on WhatsApp ({settings.business.phone || "+91 98968 32066"}).
                  </p>
                </div>
              </div>

              <div className="pt-1 sm:pt-2">
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full bg-navy text-white py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm md:text-base leading-snug text-center hover:bg-gold transition-all flex justify-center items-center min-h-12 disabled:opacity-60 shadow-md"
                >
                  {isProcessing ? (
                    <Loader size="sm" />
                  ) : (
                    `Place Order for Verification • ${formatPrice(grandTotal)}`
                  )}
                </button>
                <p className="mt-2.5 sm:mt-3 text-[11px] text-muted-foreground text-center flex items-center justify-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>Order status begins as Pending Verification &amp; updates to Confirmed once UTR is verified</span>
                </p>
              </div>
            </div>
          </form>
        </div>

        <div className="hidden lg:block lg:w-1/3">{renderOrderSummary()}</div>
      </div>

      <Modal
        isOpen={showAuthModal}
        onClose={() => {
          if (!user) router.push("/cart");
          else setShowAuthModal(false);
        }}
        title="Sign In Required"
        className="max-w-md"
      >
        <div className="text-center py-3 sm:py-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-primary border border-secondary rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-5 text-navy">
            <User className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <h3 className="text-lg sm:text-xl font-serif font-bold mb-2">
            Sign in to Complete Checkout
          </h3>
          <p className="text-muted-foreground mb-5 sm:mb-6 text-xs sm:text-sm px-2 sm:px-4">
            Sign in to your {settings.business.companyName} account to track dispatches, check order updates, and manage wholesale orders.
          </p>
          <div className="flex flex-col gap-2.5 sm:gap-3">
            <button
              onClick={handleLoginRedirect}
              className="w-full bg-navy text-white py-3 sm:py-3.5 rounded-lg text-sm font-semibold hover:bg-gold transition-colors"
            >
              Sign In to Continue
            </button>
            <button
              onClick={() => router.push("/cart")}
              className="w-full text-muted-foreground text-xs sm:text-sm hover:underline font-medium py-1"
            >
              Return to Cart
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
