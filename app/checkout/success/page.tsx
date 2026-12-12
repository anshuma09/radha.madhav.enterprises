"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle, Package, Truck, FileCheck2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export default function OrderSuccessPage() {
  const { settings } = useSettings();

  return (
    <div className="container mx-auto px-4 md:px-6 py-20 flex flex-col items-center justify-center min-h-[70vh]">
      <div className="max-w-2xl w-full bg-white rounded-2xl border border-secondary shadow-sm p-8 md:p-12 text-center">
        <div className="w-20 h-20 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-700">
          <CheckCircle className="w-10 h-10" />
        </div>

        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-3">
          Order Registered Successfully
        </h1>
        <p className="text-muted-foreground mb-10 text-base">
          Thank you for your business with <strong>{settings.business.companyName}</strong>. Your order has been forwarded to our dispatch desk.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <div className="flex flex-col items-center p-4 rounded-xl bg-primary border border-secondary">
            <Package className="w-6 h-6 text-gold mb-2" />
            <h3 className="text-sm font-semibold mb-1">Pending Verification</h3>
            <p className="text-xs text-muted-foreground">UPI ID / UTR verified quickly</p>
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-primary border border-secondary">
            <Truck className="w-6 h-6 text-gold mb-2" />
            <h3 className="text-sm font-semibold mb-1">Dispatch & Transit</h3>
            <p className="text-xs text-muted-foreground">{settings.shipping.deliveryDaysText}</p>
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-primary border border-secondary">
            <FileCheck2 className="w-6 h-6 text-gold mb-2" />
            <h3 className="text-sm font-semibold mb-1">Live Order Updates</h3>
            <p className="text-xs text-muted-foreground">Status tracked in Your Account</p>
          </div>
        </div>

        <div className="space-y-3">
          <Link
            href="/profile"
            className="block w-full bg-navy text-white py-3.5 rounded-md font-semibold hover:bg-gold transition-colors"
          >
            Track Order Status
          </Link>
          <Link
            href="/shop"
            className="block w-full text-muted-foreground text-sm hover:underline"
          >
            Return to Product Catalog
          </Link>
        </div>

        <div className="mt-10 pt-6 border-t border-secondary text-left">
          <h4 className="text-sm font-semibold mb-2">Important Next Steps:</h4>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
            <li>Your order is currently <strong>Pending Verification</strong> while we confirm your UPI Transaction ID / UTR against bank settlement. Once verified, status moves to <strong>Confirmed</strong>.</li>
            <li><strong>Strict No Return Policy:</strong> Please record a continuous <strong>unboxing video</strong> on delivery. In case of any damaged or wrong item, send the video on WhatsApp ({settings.business.phone || "+91 98968 32066"}) within <strong>2 hours of delivery</strong>.</li>
            <li>Track live order updates anytime from your account dashboard.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
