"use client";

export const dynamic = "force-dynamic";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Trash2, Search, X, Loader2, Handshake, Tag } from "lucide-react";
import { Coupon } from "@/types";
import { fetchAllCoupons, createCoupon, deleteCoupon } from "@/lib/api/coupons";
import { fetchAdminCustomers, CustomerStats } from "@/lib/api/analytics";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";

const GENERAL_OWNER_LABEL = "General Store";

export default function AdminCouponsPage() {
  const { settings } = useSettings();
  const COMMISSION_RATE = settings.operations.partnerCommissionRate || 0.04;
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [partners, setPartners] = useState<CustomerStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "partner" | "general">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { addToast } = useToast();

  const [newCoupon, setNewCoupon] = useState({
    couponKind: "partner" as "partner" | "general",
    code: "",
    discountPercentage: "",
    ownerName: "",
    expiryDate: "",
    maxUsage: "100",
    isFreeShipping: false,
  });

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [couponList, customerList] = await Promise.all([
        fetchAllCoupons(),
        fetchAdminCustomers().catch(() => []),
      ]);
      setCoupons(couponList);
      const eligiblePartners = customerList.filter(
        (c) => c.role === "partner" || c.role === "admin"
      );
      setPartners(eligiblePartners);
      if (eligiblePartners.length > 0 && !newCoupon.ownerName) {
        setNewCoupon((prev) => ({ ...prev, ownerName: eligiblePartners[0].name }));
      }
    } catch {
      addToast("Failed to load coupons", "error");
    } finally {
      setLoading(false);
    }
  };

  const isPartnerCoupon = (coupon: Coupon) => {
    const owner = (coupon.ownerName || "").trim().toLowerCase();
    return Boolean(owner && owner !== GENERAL_OWNER_LABEL.toLowerCase() && owner !== "storefront" && owner !== "general");
  };

  const openCreateModal = (defaultKind: "partner" | "general") => {
    setNewCoupon({
      couponKind: defaultKind,
      code: "",
      discountPercentage: "",
      ownerName:
        defaultKind === "partner"
          ? partners[0]?.name || ""
          : GENERAL_OWNER_LABEL,
      expiryDate: "",
      maxUsage: "100",
      isFreeShipping: false,
    });
    setIsModalOpen(true);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedOwner =
      newCoupon.couponKind === "general"
        ? GENERAL_OWNER_LABEL
        : newCoupon.ownerName.trim();

    if (newCoupon.couponKind === "partner" && !resolvedOwner) {
      addToast("Please select a registered Partner to assign this coupon.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createCoupon({
        code: newCoupon.code,
        discountPercentage: newCoupon.isFreeShipping
          ? 0
          : parseFloat(newCoupon.discountPercentage || "0"),
        ownerName: resolvedOwner,
        expiryDate: new Date(newCoupon.expiryDate).toISOString(),
        maxUsage: parseInt(newCoupon.maxUsage, 10),
        isFreeShipping: newCoupon.isFreeShipping,
      });
      setCoupons([created, ...coupons]);
      addToast(
        newCoupon.couponKind === "partner"
          ? `Partner coupon ${created.code} assigned to ${created.ownerName}!`
          : `General promo ${created.code} created!`,
        "success"
      );
      setIsModalOpen(false);
    } catch {
      addToast("Failed to create coupon", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!confirm(`Delete code ${coupon.code}? This cannot be undone.`)) return;
    setDeletingId(coupon.id);
    try {
      await deleteCoupon(coupon.id);
      setCoupons(coupons.filter((c) => c.id !== coupon.id));
      addToast(`Code ${coupon.code} deleted`, "success");
    } catch {
      addToast("Failed to delete code", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const isExpired = (expiryDate: string) => new Date(expiryDate) < new Date();
  const usagePercent = (coupon: Coupon) =>
    Math.min(100, Math.round((coupon.usedCount / coupon.maxUsage) * 100));

  const filtered = coupons.filter((c) => {
    const matchesSearch =
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.ownerName.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (filterTab === "partner") return isPartnerCoupon(c);
    if (filterTab === "general") return !isPartnerCoupon(c);
    return true;
  });

  const partnerCouponsCount = coupons.filter(isPartnerCoupon).length;
  const generalCouponsCount = coupons.length - partnerCouponsCount;

  return (
    <>
      <div className="space-y-8 w-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">
              Coupons &amp; Partner Referral Codes
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Assign referral codes directly to approved Partners ({(COMMISSION_RATE * 100).toFixed(0)}% commission) or create general store promo coupons.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => openCreateModal("partner")}
              className="bg-navy text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-gold transition-colors flex items-center gap-2 text-sm shadow-xs"
            >
              <Handshake className="w-4 h-4" />
              Create Partner Coupon
            </button>
            <button
              onClick={() => openCreateModal("general")}
              className="bg-white border border-secondary text-foreground px-4 py-2.5 rounded-lg font-semibold hover:bg-secondary/40 transition-colors flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              General Store Promo
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-secondary p-4 shadow-sm">
            <p className="text-xs text-foreground/50 uppercase tracking-wider mb-1">Total Coupons</p>
            <p className="text-2xl font-serif font-bold">{coupons.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-secondary p-4 shadow-sm">
            <p className="text-xs text-foreground/50 uppercase tracking-wider mb-1">Partner Codes</p>
            <p className="text-2xl font-serif font-bold text-emerald-700">{partnerCouponsCount}</p>
          </div>
          <div className="bg-white rounded-xl border border-secondary p-4 shadow-sm">
            <p className="text-xs text-foreground/50 uppercase tracking-wider mb-1">General Promos</p>
            <p className="text-2xl font-serif font-bold text-navy">{generalCouponsCount}</p>
          </div>
          <div className="bg-white rounded-xl border border-secondary p-4 shadow-sm">
            <p className="text-xs text-foreground/50 uppercase tracking-wider mb-1">Registered Partners</p>
            <p className="text-2xl font-serif font-bold">{partners.length}</p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden w-full">
          <div className="p-4 border-b border-secondary flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {([
                { key: "all", label: `All (${coupons.length})` },
                { key: "partner", label: `Partner Coupons (${partnerCouponsCount})` },
                { key: "general", label: `General Promos (${generalCouponsCount})` },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterTab(tab.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    filterTab === tab.key
                      ? "bg-navy text-white"
                      : "bg-secondary/40 text-foreground/70 hover:bg-secondary/70"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
              <input
                type="text"
                placeholder="Search code or partner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-secondary rounded-md text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap min-w-[920px]">
              <thead className="bg-secondary/30 uppercase text-xs font-semibold text-foreground/60">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Type &amp; Assigned To</th>
                  <th className="px-6 py-4">Discount</th>
                  <th className="px-6 py-4">Usage</th>
                  <th className="px-6 py-4">Expires</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-foreground/40" />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-foreground/50">
                      No coupons found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((coupon) => {
                    const expired = isExpired(coupon.expiryDate);
                    const exhausted = coupon.usedCount >= coupon.maxUsage;
                    const pct = usagePercent(coupon);
                    const partnerType = isPartnerCoupon(coupon);

                    return (
                      <tr key={coupon.id} className="hover:bg-secondary/10 transition-colors">
                        <td className="px-6 py-4 font-mono font-semibold text-foreground tracking-wider">
                          {coupon.code}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">{coupon.ownerName}</span>
                            {partnerType ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                <Handshake className="w-3 h-3" />
                                Partner Code • {(COMMISSION_RATE * 100).toFixed(0)}% commission
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                <Tag className="w-3 h-3" />
                                General Store Promo (No commission)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {coupon.isFreeShipping ? (
                            <span className="bg-sage/20 text-sage px-2 py-1 rounded text-xs font-semibold">
                              FREE SHIPPING
                            </span>
                          ) : (
                            <span className="bg-primary/20 text-foreground px-2 py-1 rounded text-xs font-semibold">
                              {coupon.discountPercentage}% OFF
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1 min-w-[120px]">
                            <div className="flex justify-between text-xs">
                              <span>{coupon.usedCount} / {coupon.maxUsage}</span>
                              <span className="text-foreground/50">{pct}%</span>
                            </div>
                            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  pct >= 100 ? "bg-rose" : pct > 70 ? "bg-amber-400" : "bg-sage"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-foreground/70">
                          {new Date(coupon.expiryDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          {expired ? (
                            <span className="bg-foreground/10 text-foreground/50 text-xs px-2 py-1 rounded uppercase tracking-wider font-medium">
                              Expired
                            </span>
                          ) : exhausted ? (
                            <span className="bg-rose/10 text-rose text-xs px-2 py-1 rounded uppercase tracking-wider font-medium">
                              Limit Reached
                            </span>
                          ) : (
                            <span className="bg-sage/10 text-sage text-xs px-2 py-1 rounded uppercase tracking-wider font-medium">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDelete(coupon)}
                            disabled={deletingId === coupon.id}
                            className="p-2 hover:text-rose hover:bg-rose/10 rounded transition-colors text-foreground/40 disabled:opacity-40"
                          >
                            {deletingId === coupon.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Coupon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/20 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md border border-secondary overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-secondary flex justify-between items-center">
              <h2 className="font-serif font-semibold text-xl">
                {newCoupon.couponKind === "partner"
                  ? "Create Partner Referral Coupon"
                  : "Create General Store Promo"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 hover:bg-secondary/50 rounded-full text-foreground/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="p-6 overflow-y-auto space-y-4">
              {/* Coupon Type Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-secondary/40">
                <button
                  type="button"
                  onClick={() =>
                    setNewCoupon((prev) => ({
                      ...prev,
                      couponKind: "partner",
                      ownerName: partners[0]?.name || "",
                    }))
                  }
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                    newCoupon.couponKind === "partner"
                      ? "bg-navy text-white shadow-xs"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  Partner Referral Code
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setNewCoupon((prev) => ({
                      ...prev,
                      couponKind: "general",
                      ownerName: GENERAL_OWNER_LABEL,
                    }))
                  }
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                    newCoupon.couponKind === "general"
                      ? "bg-navy text-white shadow-xs"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  General Store Promo
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground/80 mb-1">
                  Coupon Code *
                </label>
                <input
                  required
                  type="text"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  className="w-full border border-secondary rounded-md px-4 py-2 font-mono uppercase focus:ring-1 focus:ring-gold focus:border-gold outline-none"
                  placeholder={newCoupon.couponKind === "partner" ? "e.g. ANKIT5" : "e.g. FESTIVE10"}
                />
              </div>

              {newCoupon.couponKind === "partner" ? (
                <div>
                  <label className="block text-sm font-medium text-foreground/80 mb-1">
                    Assign to Partner *
                  </label>
                  {partners.length > 0 ? (
                    <select
                      required
                      value={newCoupon.ownerName}
                      onChange={(e) => setNewCoupon({ ...newCoupon, ownerName: e.target.value })}
                      className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm focus:ring-1 focus:ring-gold focus:border-gold outline-none"
                    >
                      {partners.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} ({p.email}) {p.role === "admin" ? "[Admin]" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-2">
                      <input
                        required
                        type="text"
                        value={newCoupon.ownerName}
                        onChange={(e) => setNewCoupon({ ...newCoupon, ownerName: e.target.value })}
                        className="w-full border border-secondary rounded-md px-4 py-2 text-sm focus:ring-1 focus:ring-gold focus:border-gold outline-none"
                        placeholder="Enter exact Partner Name"
                      />
                      <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                        No users are marked as Partner yet.{" "}
                        <Link href="/admin/customers" className="underline font-semibold">
                          Go to Customers → Make Partner
                        </Link>{" "}
                        first, or type their exact profile name.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground bg-muted/60 p-3 rounded-lg">
                  General store promo codes give buyers a discount without attributing commission to any Partner.
                </div>
              )}

              <div className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg">
                <input
                  type="checkbox"
                  id="isFreeShipping"
                  checked={newCoupon.isFreeShipping}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setNewCoupon({
                      ...newCoupon,
                      isFreeShipping: checked,
                      discountPercentage: checked ? "0" : newCoupon.discountPercentage,
                    });
                  }}
                  className="w-4 h-4 rounded border-secondary text-navy focus:ring-gold"
                />
                <label htmlFor="isFreeShipping" className="text-sm font-medium text-foreground cursor-pointer">
                  This coupon waives slab shipping (**Free Shipping**)
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground/80 mb-1">
                    Discount % *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    disabled={newCoupon.isFreeShipping}
                    value={newCoupon.discountPercentage}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, discountPercentage: e.target.value })
                    }
                    className="w-full border border-secondary rounded-md px-4 py-2 focus:ring-1 focus:ring-gold focus:border-gold outline-none disabled:bg-secondary/30 disabled:text-foreground/40"
                    placeholder="e.g. 5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground/80 mb-1">
                    Max Uses *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newCoupon.maxUsage}
                    onChange={(e) => setNewCoupon({ ...newCoupon, maxUsage: e.target.value })}
                    className="w-full border border-secondary rounded-md px-4 py-2 focus:ring-1 focus:ring-gold focus:border-gold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground/80 mb-1">
                  Expiry Date *
                </label>
                <input
                  required
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={newCoupon.expiryDate}
                  onChange={(e) => setNewCoupon({ ...newCoupon, expiryDate: e.target.value })}
                  className="w-full border border-secondary rounded-md px-4 py-2 focus:ring-1 focus:ring-gold focus:border-gold outline-none"
                />
              </div>

              <div className="pt-4 border-t border-secondary flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-foreground/70 hover:bg-secondary/50 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-navy text-white px-6 py-2 rounded-md font-medium hover:bg-gold transition-colors flex items-center justify-center gap-2 min-w-[140px]"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
