"use client";

import React, { useState, useEffect } from "react";
import {
  Building2,
  ReceiptIndianRupee,
  Truck,
  CreditCard,
  SlidersHorizontal,
  Save,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";
import { Loader } from "@/components/ui/Loader";
import { StoreSettings } from "@/types/settings";

export default function AdminSettingsPage() {
  const { addToast } = useToast();
  const { settings, updateSettings, isLoading } = useSettings();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [localCitiesText, setLocalCitiesText] = useState(
    settings.shipping.localDeliveryCities.join(", ")
  );
  const [codCitiesText, setCodCitiesText] = useState(
    settings.payments.codAllowedCities.join(", ")
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
    setLocalCitiesText(settings.shipping.localDeliveryCities.join(", "));
    setCodCitiesText(settings.payments.codAllowedCities.join(", "));
  }, [settings]);

  const parseCityList = (raw: string) =>
    raw
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: StoreSettings = {
        ...form,
        shipping: {
          ...form.shipping,
          localDeliveryCities: parseCityList(localCitiesText),
        },
        payments: {
          ...form.payments,
          codAllowedCities: parseCityList(codCitiesText),
        },
      };
      await updateSettings(payload);
      addToast("Enterprise settings saved and applied across storefront!", "success");
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Failed to save settings", "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-6xl pb-16">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">
            Enterprise Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure business identity, WhatsApp Channel link, Dynamic UPI QR payee details, shipping SLA text, and partner commission rate without touching code.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="bg-navy text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-gold transition-colors flex items-center justify-center gap-2 text-sm min-w-[160px] disabled:opacity-70 shadow-sm"
        >
          {isSaving ? (
            <Loader size="sm" />
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Configuration
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 1. Business & Contact Info */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="border-b border-secondary p-4 flex items-center gap-2.5 bg-primary">
            <Building2 className="w-5 h-5 text-gold" />
            <h2 className="font-serif font-bold text-lg">Business &amp; Contact Identity</h2>
          </div>
          <div className="p-6 space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={form.business.companyName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, companyName: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Corporate Tagline
                </label>
                <input
                  type="text"
                  value={form.business.tagline}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, tagline: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Business Bio / Overview
                </label>
                <textarea
                  rows={2}
                  value={form.business.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, description: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={form.business.supportEmail}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, supportEmail: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Admin Notification Email
                </label>
                <input
                  type="email"
                  value={form.business.adminEmail}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, adminEmail: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={form.business.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, phone: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  WhatsApp Number (digits w/ country code)
                </label>
                <input
                  type="text"
                  value={form.business.whatsappNumber}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, whatsappNumber: e.target.value },
                    })
                  }
                  placeholder="919896832066"
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  WhatsApp Channel URL (for Homepage QR Code)
                </label>
                <input
                  type="url"
                  value={form.business.whatsappChannelUrl || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, whatsappChannelUrl: e.target.value },
                    })
                  }
                  placeholder="https://chat.whatsapp.com/... or https://whatsapp.com/channel/..."
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Leave empty to fallback to direct WhatsApp chat (wa.me/{form.business.whatsappNumber}). Paste your official Channel URL when ready.
                </p>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Registered Address
                </label>
                <input
                  type="text"
                  value={form.business.address}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, address: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold mb-2"
                />
                <input
                  type="text"
                  value={form.business.cityStatePin}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, cityStatePin: e.target.value },
                    })
                  }
                  placeholder="Vrindavan, Uttar Pradesh - 281121, India"
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Website Domain
                </label>
                <input
                  type="text"
                  value={form.business.website}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business: { ...form.business, website: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Dynamic UPI QR Payment Details */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="border-b border-secondary p-4 flex items-center gap-2.5 bg-primary">
            <CreditCard className="w-5 h-5 text-gold" />
            <h2 className="font-serif font-bold text-lg">Dynamic UPI QR Payee Details</h2>
          </div>
          <div className="p-6 space-y-5 text-sm">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              Checkout uses <strong>Dynamic UPI QR only</strong> (pre-filled with exact payable order total). Customers scan &amp; pay and submit their UTR/Transaction ID for admin verification.
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Banking Payee Name (Shown in UPI App)
                  </label>
                  <input
                    type="text"
                    value={form.payments.bankDetails.accountName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          bankDetails: {
                            ...form.payments.bankDetails,
                            accountName: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full border border-secondary rounded-lg px-3 py-2 outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={form.payments.bankDetails.upiId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          bankDetails: {
                            ...form.payments.bankDetails,
                            upiId: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full border border-secondary rounded-lg px-3 py-2 outline-none focus:border-gold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    UPI Mobile Number
                  </label>
                  <input
                    type="text"
                    value={form.payments.bankDetails.upiNumber || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          bankDetails: {
                            ...form.payments.bankDetails,
                            upiNumber: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder="9896832066"
                    className="w-full border border-secondary rounded-lg px-3 py-2 outline-none focus:border-gold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Bank Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.payments.bankDetails.bankName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          bankDetails: {
                            ...form.payments.bankDetails,
                            bankName: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full border border-secondary rounded-lg px-3 py-2 outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Account / IFSC (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.payments.bankDetails.accountNumber}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        payments: {
                          ...form.payments,
                          bankDetails: {
                            ...form.payments.bankDetails,
                            accountNumber: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full border border-secondary rounded-lg px-3 py-2 outline-none focus:border-gold font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Commercial Billing & Currency */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="border-b border-secondary p-4 flex items-center gap-2.5 bg-primary">
            <ReceiptIndianRupee className="w-5 h-5 text-gold" />
            <h2 className="font-serif font-bold text-lg">Commercial Billing &amp; Currency</h2>
          </div>
          <div className="p-6 space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
              <strong>Non-GST Commercial Mode Active:</strong> Storefront operates without GST calculation or GSTIN collection and issues clean Commercial Bills / Receipts.
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Currency Code
              </label>
              <select
                value={form.tax.currencyCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tax: { ...form.tax, currencyCode: e.target.value, gstEnabled: false, defaultGstRate: 0 },
                  })
                }
                className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
              >
                <option value="INR">INR (₹)</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. Shipping & Freight Slabs */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="border-b border-secondary p-4 flex items-center gap-2.5 bg-primary">
            <Truck className="w-5 h-5 text-gold" />
            <h2 className="font-serif font-bold text-lg">Tiered Slab Shipping Schedule</h2>
          </div>
          <div className="p-6 space-y-4 text-sm">
            <div className="bg-primary border border-secondary rounded-xl p-4 space-y-2 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Active Checkout Shipping Slabs (Higher of Amount or Pieces):</p>
              <ul className="space-y-1 list-disc pl-4">
                <li>Up to ₹1,000 or 1–10 pcs: <strong className="text-foreground">₹80</strong></li>
                <li>₹1,001 – ₹2,000 or 11–20 pcs: <strong className="text-foreground">₹120</strong></li>
                <li>₹2,001 – ₹3,000 or 21–30 pcs: <strong className="text-foreground">₹140</strong></li>
                <li>Above ₹3,000 / 30 pcs: <strong className="text-foreground">+₹20 per next ₹1,000 or 10 pcs</strong> (uncapped)</li>
              </ul>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Processing Dispatch Text
                </label>
                <input
                  type="text"
                  value={form.shipping.processingDaysText}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      shipping: { ...form.shipping, processingDaysText: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Delivery Window Text
                </label>
                <input
                  type="text"
                  value={form.shipping.deliveryDaysText}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      shipping: { ...form.shipping, deliveryDaysText: e.target.value },
                    })
                  }
                  className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 5. Operational Controls */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="border-b border-secondary p-4 flex items-center gap-2.5 bg-primary">
            <SlidersHorizontal className="w-5 h-5 text-gold" />
            <h2 className="font-serif font-bold text-lg">Operations, Portals & Feature Toggles</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Order ID Prefix
              </label>
              <input
                type="text"
                value={form.operations.orderPrefix}
                onChange={(e) =>
                  setForm({
                    ...form,
                    operations: { ...form.operations, orderPrefix: e.target.value },
                  })
                }
                className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Cancellation Window (Hours)
              </label>
              <input
                type="number"
                min={1}
                value={form.operations.cancellationWindowHours}
                onChange={(e) =>
                  setForm({
                    ...form,
                    operations: {
                      ...form.operations,
                      cancellationWindowHours: Number(e.target.value) || 24,
                    },
                  })
                }
                className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Partner Commission (%)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                step="0.5"
                value={Number((form.operations.partnerCommissionRate * 100).toFixed(1))}
                onChange={(e) =>
                  setForm({
                    ...form,
                    operations: {
                      ...form.operations,
                      partnerCommissionRate: (Number(e.target.value) || 0) / 100,
                    },
                  })
                }
                className="w-full border border-secondary rounded-lg px-3.5 py-2 outline-none focus:border-gold"
              />
            </div>

            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {([
                { key: "enableBulkQuotes", label: "Bulk Quotation Portal (RFQ)" },
                { key: "enablePartnerPortal", label: "Reseller / Partner Portal" },
                { key: "enableCustomerReviews", label: "Product Reviews" },
                { key: "maintenanceMode", label: "Maintenance Mode Banner" },
              ] as const).map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex items-center gap-2.5 p-3 border border-secondary rounded-lg cursor-pointer bg-primary/50"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.operations[toggle.key])}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        operations: {
                          ...form.operations,
                          [toggle.key]: e.target.checked,
                        },
                      })
                    }
                    className="accent-navy w-4 h-4"
                  />
                  <span className="text-xs font-semibold">{toggle.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
