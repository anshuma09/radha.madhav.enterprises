"use client";

import React, { useState, useEffect } from "react";
import { Search, Mail, Phone, MapPin, Handshake, ShieldCheck, UserCheck, Loader2 } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { Loader } from "@/components/ui/Loader";
import { fetchAdminCustomers, CustomerStats } from "@/lib/api/analytics";
import { supabase } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { useToast } from "@/context/ToastContext";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    async function loadCustomers() {
      try {
        const data = await fetchAdminCustomers();
        setCustomers(data);
      } catch (err) {
        console.error("Failed to load customers", err);
      } finally {
        setLoading(false);
      }
    }
    loadCustomers();
  }, []);

  const handleTogglePartnerRole = async (customer: CustomerStats) => {
    if (customer.role === "admin") return;
    const targetRole: "partner" | "user" = customer.role === "partner" ? "user" : "partner";

    setUpdatingId(customer.id);
    try {
      if (IS_DEMO_MODE) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === customer.id ? { ...c, role: targetRole } : c))
        );
        addToast(
          targetRole === "partner"
            ? `${customer.name} promoted to Partner (Demo)`
            : `${customer.name} moved back to standard Customer (Demo)`,
          "success"
        );
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        addToast("Admin session missing. Please sign in again.", "error");
        return;
      }

      const res = await fetch("/api/admin/customers/role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ userId: customer.id, role: targetRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update role");
      }

      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, role: targetRole } : c))
      );
      addToast(
        targetRole === "partner"
          ? `${customer.name} is now a Partner! They can now access /partner.`
          : `${customer.name} partner access removed.`,
        "success"
      );
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Failed to update partner status", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const partnerCount = customers.filter((c) => c.role === "partner").length;

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-foreground">
            Customers &amp; Partner Access
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Click <strong>Make Partner</strong> on any buyer row to grant Partner Portal access and 4% commission eligibility.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shrink-0">
          <Handshake className="w-3.5 h-3.5" />
          <span>{partnerCount} Active {partnerCount === 1 ? "Partner" : "Partners"}</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden flex flex-col w-full">
        {/* Toolbar */}
        <div className="p-3.5 sm:p-4 border-b border-secondary flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-secondary rounded-md text-sm focus:outline-none focus:border-rose focus:ring-1 focus:ring-rose"
            />
          </div>
          <div className="text-xs sm:text-sm text-foreground/60 whitespace-nowrap self-end sm:self-auto">
            Showing {filteredCustomers.length} {filteredCustomers.length === 1 ? "account" : "accounts"}
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="md:hidden divide-y divide-secondary">
          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-sm text-foreground/50">
              No customers found matching your search.
            </div>
          ) : (
            filteredCustomers.map((customer) => (
              <div key={customer.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/40 flex items-center justify-center font-serif text-base text-foreground font-semibold shrink-0">
                      {customer.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{customer.name}</p>
                      <p className="text-xs text-foreground/70 truncate">{customer.email}</p>
                    </div>
                  </div>
                  {customer.role === "admin" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-navy/10 text-navy shrink-0">
                      <ShieldCheck className="w-3 h-3" />
                      Admin
                    </span>
                  ) : customer.role === "partner" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      <Handshake className="w-3 h-3" />
                      Partner
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-secondary text-foreground/70 shrink-0">
                      <UserCheck className="w-3 h-3" />
                      Customer
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/70 bg-muted/40 rounded-lg px-3 py-2">
                  <span>{customer.phone !== "N/A" ? customer.phone : "No phone"}</span>
                  <span>
                    {customer.ordersCount} orders • <strong className="text-foreground">{formatPrice(customer.totalSpent)}</strong>
                  </span>
                </div>

                {customer.role !== "admin" && (
                  <button
                    type="button"
                    disabled={updatingId === customer.id}
                    onClick={() => handleTogglePartnerRole(customer)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                      customer.role === "partner"
                        ? "border border-secondary bg-white text-foreground hover:bg-rose/10 hover:text-rose hover:border-rose/30"
                        : "bg-navy text-white hover:bg-gold"
                    }`}
                  >
                    {updatingId === customer.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Handshake className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {customer.role === "partner" ? "Remove Partner Access" : "Make Partner"}
                    </span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Compact Table (>= md) — fits cleanly without horizontal clipping */}
        <div className="hidden md:block w-full overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary/30 uppercase text-[11px] font-semibold text-foreground/60 tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Orders &amp; Spent</th>
                <th className="px-4 py-3.5 text-right">Partner Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-foreground/50">
                    No customers found matching your search.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-secondary/10 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-primary/40 flex items-center justify-center font-serif text-base text-foreground font-medium shrink-0">
                          {customer.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate max-w-[170px]">{customer.name}</p>
                          <p className="text-[11px] text-foreground/50">
                            Joined {new Date(customer.joinedDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 space-y-0.5 text-xs">
                      <div className="flex items-center gap-1.5 text-foreground/85">
                        <Mail className="w-3 h-3 text-foreground/50 shrink-0" />
                        <span className="truncate max-w-[210px]" title={customer.email}>
                          {customer.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-foreground/65">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-foreground/45 shrink-0" />
                          {customer.phone}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate max-w-[120px]">
                          <MapPin className="w-3 h-3 text-foreground/45 shrink-0" />
                          {customer.location}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {customer.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-navy/10 text-navy">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Admin
                        </span>
                      ) : customer.role === "partner" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Handshake className="w-3.5 h-3.5" />
                          Partner
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-foreground/70">
                          <UserCheck className="w-3.5 h-3.5" />
                          Customer
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-foreground tabular-nums">
                        {formatPrice(customer.totalSpent)}
                      </p>
                      <p className="text-[11px] text-foreground/55">
                        {customer.ordersCount} {customer.ordersCount === 1 ? "order" : "orders"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {customer.role === "admin" ? (
                        <span className="text-xs text-muted-foreground">Full Access</span>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingId === customer.id}
                          onClick={() => handleTogglePartnerRole(customer)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                            customer.role === "partner"
                              ? "border border-secondary bg-white text-foreground hover:bg-rose/10 hover:text-rose hover:border-rose/30"
                              : "bg-navy text-white hover:bg-gold shadow-xs"
                          }`}
                        >
                          {updatingId === customer.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Handshake className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {customer.role === "partner" ? "Remove Partner" : "Make Partner"}
                          </span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
