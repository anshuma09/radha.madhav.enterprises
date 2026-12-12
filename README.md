# Radha Madhav Enterprises — Wholesale & Retail Commerce Platform

An enterprise-grade B2B wholesale and B2C retail e-commerce, procurement, billing, and operations platform built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Supabase, Razorpay, and Resend.

---

## Key Capabilities

### Storefront & B2B / B2C Buyer Experience
- **Dual Wholesale & Retail Pricing**: Products support retail rates alongside automatic MOQ-triggered wholesale unit tiers, SKU codes, and GST rates.
- **Catalog Discovery**: Category and subcategory filtering, SKU/keyword search, wholesale-only toggle, and customer product reviews.
- **Enterprise Checkout**:
  - Account Type selector (**Retail** vs **Wholesale / B2B Tax Invoice** with Company Name & Buyer GSTIN).
  - Multiple settlement methods: **Razorpay Online**, **Direct Bank Transfer (NEFT / RTGS / IMPS / UPI with UTR reference)**, and **Cash on Delivery** (configurable Pan-India or city-restricted).
  - Dynamic GST calculation, shipping thresholds, pincode autofill, and partner/promo code validation.
- **Bulk Order & Quotation Desk (RFQ)** (`/bulk-order`): Structured B2B quotation intake with attachment uploads and WhatsApp desk integration.
- **Reseller & Partner Portal** (`/partner`): Channel partners track attributed orders, active partner codes, and earned commissions.
- **Self-Service Account & Invoices** (`/profile`, `/invoice/[id]`): Order tracking, cancellation within configurable window, B2B profile management, and printable/shareable PDF GST invoices.

### Admin Console (`/admin`)
- **Analytics Dashboard**: Live revenue, order volume, customer growth, and top-selling SKU tracking.
- **Catalog & Tier Management**: Products with SKU, unit, retail price, wholesale price, MOQ, GST rate, and image uploads; hierarchical categories & subcategories.
- **Orders & Billing**: Order status lifecycle, B2B company/GSTIN visibility, GST invoice generator with live preview, PDF export, and WhatsApp sharing.
- **Expense Management**: Categorized business expense vouchers, vendor tracking, GST input tracking, monthly budget progress, and CSV exports.
- **Bulk RFQs & Partner Codes**: Manage bulk quotation statuses and partner/promo discount codes.
- **Enterprise Settings (`/admin/settings`)**: Admin-configurable company identity, contact info, GSTIN, tax rates, shipping tariffs, COD & bank transfer details, and feature toggles persisted to Supabase.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Radix UI, Lucide React
- **Backend / Database**: Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Payments**: Razorpay SDK + Direct Bank Transfer (NEFT/RTGS/UPI) + COD
- **Emails**: Resend
- **PDF Generation**: `html2pdf.js` & print-optimized A4 templates

---

## Setup & Vercel Deployment

### 1. Environment Configuration
Copy `.env.example` to `.env.local` (or add these variables in Vercel Project Settings):
```bash
cp .env.example .env.local
```
Fill in your **new, independent** credentials:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` (optional for local preview; required for live Razorpay)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL` (optional; email sending skips gracefully if omitted)
- `NEXT_PUBLIC_SITE_URL`

### 2. Fresh Supabase Database Setup
In your **new** Supabase project's SQL Editor:
1. Run `database/supabase/01_schema.sql` to create all tables, triggers, RPCs, storage buckets, and RLS policies.
2. (Optional) Run `database/supabase/02_seed.sql` to load sample enterprise categories, wholesale/retail products, and a starter `WELCOME10` code.
3. Register your admin account via `/auth/register`, then promote it to `admin` in the Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@domain.com';
   ```

### 3. Local Development
```bash
npm install
npm run dev
```

### 4. Deploy to Vercel
- Connect this repository in Vercel (`vercel.json` is pre-configured for Next.js).
- Add all environment variables from `.env.example` in **Vercel → Project → Settings → Environment Variables**.
- Deploy!
