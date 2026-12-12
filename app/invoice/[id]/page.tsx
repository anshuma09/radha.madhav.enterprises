"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Share2, AlertCircle } from "lucide-react";
import { Invoice } from "@/types/invoice";
import { fetchInvoiceById } from "@/lib/api/invoices";
import { InvoiceTemplate } from "@/components/admin/billing/InvoiceTemplate";
import { shareInvoiceWhatsApp } from "@/lib/utils/pdf";
import { useSettings } from "@/context/SettingsContext";

export default function PublicInvoicePage() {
  const params = useParams();
  const idOrToken = params.id as string;
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();

  useEffect(() => {
    async function load() {
      try {
        if (idOrToken) {
          const data = await fetchInvoiceById(idOrToken);
          setInvoice(data);
        }
      } catch (err) {
        console.error("Public invoice fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [idOrToken]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary text-muted-foreground">
        Loading {settings.business.companyName} order summary...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-primary p-6 text-center">
        <AlertCircle className="w-12 h-12 text-gold mb-3" />
        <h1 className="font-serif text-2xl font-bold mb-2">Order Summary Not Found</h1>
        <p className="text-xs text-muted-foreground max-w-sm">
          The requested order link could not be found or may have expired. Please verify the URL or contact {settings.business.companyName} support ({settings.business.supportEmail}).
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary py-8 px-4 flex flex-col items-center space-y-6">
      <div className="w-full max-w-[800px] bg-white p-4 rounded-xl border border-secondary shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-serif font-bold text-lg text-navy">
            {invoice.invoiceNumber}
          </span>
          <p className="text-xs text-muted-foreground">
            {settings.business.companyName} Order Summary
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              shareInvoiceWhatsApp(
                invoice.customer.name,
                invoice.invoiceNumber,
                invoice.total,
                invoice.shareToken || invoice.invoiceNumber || invoice.id,
                invoice.customer.phone,
                settings.business.companyName
              )
            }
            className="px-3.5 py-2 bg-emerald-700 text-white rounded-lg text-xs font-medium hover:bg-emerald-800 flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      <div className="w-full max-w-[800px] overflow-hidden rounded-xl shadow-xl">
        <InvoiceTemplate invoice={invoice} />
      </div>
    </div>
  );
}
