"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Upload, MessageSquare, Info, Building2, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";
import { Loader } from "@/components/ui/Loader";
import { submitCustomOrderRequest } from "@/lib/api/custom-orders";

function BulkQuoteFormInner() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addToast } = useToast();
  const { settings } = useSettings();
  const searchParams = useSearchParams();
  const prefilledProduct = searchParams?.get("product") || "";

  const [formData, setFormData] = useState({
    name: "",
    company_name: "",
    email: "",
    phone: "",
    product_category: "Mobile And Computer Accessories",
    quantity: "",
    description: "",
    budget: "",
    timeline: "",
    imageFile: null as File | null,
  });

  useEffect(() => {
    if (prefilledProduct) {
      setFormData((prev) => ({
        ...prev,
        description: prev.description || `Requesting wholesale quotation for: ${prefilledProduct}`,
      }));
    }
  }, [prefilledProduct]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData((prev) => ({ ...prev, imageFile: e.target.files![0] }));
    }
  };

  const openWhatsApp = () => {
    const waNumber = (settings.business.whatsappNumber || "919896832066").replace(/\D/g, "");
    const message = `Hello ${settings.business.companyName}!\n\nBulk Quotation Request (RFQ)\nName: ${formData.name}\nCompany: ${formData.company_name}\nCategory: ${formData.product_category}\nEstimated Qty: ${formData.quantity}\nBudget: ${formData.budget}\nTimeline: ${formData.timeline}\nRequirement: ${formData.description}`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, "_blank");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let uploadedUrl = "";
      if (formData.imageFile) {
        try {
          const { uploadFile } = await import("@/lib/api/storage");
          uploadedUrl = await uploadFile(formData.imageFile, "custom-order-images");
        } catch {
          addToast("Attachment upload failed. You can also share your BOQ via WhatsApp.", "info");
        }
      }

      await submitCustomOrderRequest({
        name: formData.name,
        company_name: formData.company_name || null,
        email: formData.email,
        phone: formData.phone,
        product_category: formData.product_category,
        quantity: formData.quantity || null,
        description: formData.description,
        budget: formData.budget,
        timeline: formData.timeline,
        image_url: uploadedUrl || null,
      });

      addToast("Bulk quotation request submitted! Our commercial desk will respond shortly.", "success");
      setFormData({
        name: "",
        company_name: "",
        email: "",
        phone: "",
        product_category: "Mobile And Computer Accessories",
        quantity: "",
        description: "",
        budget: "",
        timeline: "",
        imageFile: null,
      });
    } catch (error) {
      console.error("RFQ submission failed:", error);
      addToast("Failed to submit quotation request. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-5 sm:py-8 md:py-14">
      <div className="max-w-3xl mx-auto flex flex-col items-center mb-5 sm:mb-8 md:mb-12 text-center">
        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold mb-1 sm:mb-2">
          <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          B2B Procurement &amp; Wholesale Desk
        </span>
        <h1 className="text-xl sm:text-3xl md:text-5xl font-serif font-bold text-foreground mb-1.5 sm:mb-4 text-balance leading-tight">
          Bulk Order &amp; Quotation Request (RFQ)
        </h1>
        <p className="text-muted-foreground text-[11.5px] sm:text-base md:text-lg max-w-2xl text-balance leading-relaxed">
          Share your volume pricing or wholesale requirements and receive an official quotation within 24–48 business hours.
        </p>
      </div>

      <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-5 md:gap-10">
        {/* Sidebar info placed below form on mobile, left on desktop */}
        <div className="w-full lg:w-1/3 space-y-3.5 sm:space-y-6 order-2 lg:order-1">
          <div className="bg-primary p-4 sm:p-6 rounded-xl border border-secondary">
            <h3 className="font-serif font-bold text-sm sm:text-lg mb-2.5 sm:mb-4 flex items-center gap-2">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-gold shrink-0" />
              Procurement Workflow
            </h3>
            <ol className="space-y-2 sm:space-y-3.5 text-xs sm:text-sm text-muted-foreground list-decimal pl-4">
              <li className="pl-1">Submit your product specs, target quantity, and delivery location.</li>
              <li className="pl-1">Our commercial team reviews stock &amp; shares a formal Proforma Quote.</li>
              <li className="pl-1">Approve the quote &amp; settle via UPI / advance confirmation.</li>
              <li className="pl-1">Quality-checked bulk dispatch with live delivery tracking.</li>
            </ol>
          </div>

          <div className="bg-muted p-3.5 sm:p-4 rounded-xl border border-secondary flex items-start gap-2.5 sm:gap-3">
            <Info className="w-4 h-4 sm:w-5 sm:h-5 text-navy flex-shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground leading-relaxed space-y-1 min-w-0">
              <p className="font-semibold text-foreground">Direct Commercial Support</p>
              <p className="break-all">Email: {settings.business.supportEmail}</p>
              <p>WhatsApp / Phone: {settings.business.phone}</p>
            </div>
          </div>
        </div>

        {/* RFQ Form placed immediately below header on mobile */}
        <div className="w-full lg:w-2/3 bg-white p-3.5 sm:p-6 md:p-8 rounded-xl border border-secondary shadow-sm order-1 lg:order-2">
          <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-5">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:gap-5">
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Contact Name *
                </label>
                <input
                  required
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                  placeholder="Rajesh Sharma"
                />
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Company / Shop
                </label>
                <input
                  type="text"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                  placeholder="Shree Radha Traders"
                />
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Business Email *
                </label>
                <input
                  required
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                  placeholder="orders@company.com"
                />
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Phone / WhatsApp *
                </label>
                <input
                  required
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                  placeholder="+91 98968 32066"
                />
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Product Category
                </label>
                <select
                  name="product_category"
                  value={formData.product_category}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                >
                  <option value="Mobile And Computer Accessories">Mobile And Computer Accessories</option>
                  <option value="Home And Kitchen">Home And Kitchen</option>
                  <option value="Toys And Games">Toys And Games</option>
                  <option value="Beauty Products">Beauty Products</option>
                  <option value="Baby Products">Baby Products</option>
                  <option value="Office And Stationery">Office And Stationery</option>
                  <option value="Gifts">Gifts</option>
                  <option value="Bags">Bags</option>
                  <option value="Packing Materials">Packing Materials</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Est. Quantity *
                </label>
                <input
                  required
                  type="text"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                  placeholder="e.g. 250 Units"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Specification / Requirement Details *
              </label>
              <textarea
                required
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className="w-full border border-secondary rounded-lg px-3 sm:px-4 py-2 sm:py-3 bg-white text-xs sm:text-sm focus:border-gold outline-none resize-none"
                placeholder="Describe SKU references, quantity breakdown, and delivery city/pincode..."
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:gap-5">
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Order Value *
                </label>
                <select
                  required
                  name="budget"
                  value={formData.budget}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                >
                  <option value="" disabled>
                    Select budget
                  </option>
                  <option value="₹10,000 - ₹25,000">₹10,000 – ₹25,000</option>
                  <option value="₹25,000 - ₹1,00,000">₹25,000 – ₹1,00,000</option>
                  <option value="₹1,00,000 - ₹5,00,000">₹1,00,000 – ₹5,00,000</option>
                  <option value="₹5,00,000+">₹5,00,000+</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Timeline *
                </label>
                <select
                  required
                  name="timeline"
                  value={formData.timeline}
                  onChange={handleInputChange}
                  className="w-full border border-secondary rounded-lg px-2 sm:px-4 py-2 sm:py-2.5 bg-white text-xs sm:text-sm focus:border-gold outline-none"
                >
                  <option value="" disabled>
                    Select timeline
                  </option>
                  <option value="Urgent (Within 7 Days)">Urgent (Within 7 Days)</option>
                  <option value="Standard (2-3 Weeks)">Standard (2–3 Weeks)</option>
                  <option value="Monthly Recurring">Monthly Recurring</option>
                  <option value="Flexible">Flexible</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Attach BOQ / Spec Sheet (Optional)
              </label>
              <div className="relative border border-dashed border-secondary rounded-xl p-3.5 sm:p-5 flex items-center sm:flex-col sm:justify-center gap-3 sm:gap-1.5 text-left sm:text-center cursor-pointer hover:bg-primary transition-colors">
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,.pdf,.xlsx,.csv"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground shrink-0 sm:mb-1" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                    {formData.imageFile ? formData.imageFile.name : "Upload spec sheet or reference"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">PDF, PNG, JPG, CSV (Max 5MB)</p>
                </div>
              </div>

              <div className="mt-2.5 p-3 bg-primary rounded-lg border border-secondary flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] sm:text-xs text-muted-foreground">Need immediate bulk desk help?</p>
                <button
                  type="button"
                  onClick={openWhatsApp}
                  className="text-xs font-semibold text-gold hover:underline inline-flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Send RFQ via WhatsApp
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-navy text-white py-3 sm:py-3.5 rounded-lg text-sm font-semibold hover:bg-gold transition-colors flex justify-center items-center h-11 sm:h-12 disabled:opacity-70"
            >
              {isSubmitting ? <Loader size="sm" /> : "Submit Bulk Quotation Request"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function BulkQuoteForm() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <BulkQuoteFormInner />
    </Suspense>
  );
}
