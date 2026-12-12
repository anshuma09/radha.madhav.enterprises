-- ============================================================================
-- RADHA MADHAV ENTERPRISES — FRESH SUPABASE PRODUCTION SCHEMA
-- Run this complete script in your NEW Supabase Project's SQL Editor.
-- Do NOT run against any legacy database.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES & ROLE MANAGEMENT (user | partner | admin)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  email text NOT NULL,
  name text,
  phone text,
  company_name text,
  gstin text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'partner', 'admin')),
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone."
  ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
CREATE POLICY "Users can update own profile."
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "Admins can update any profile." ON public.profiles;
CREATE POLICY "Admins can update any profile."
  ON public.profiles FOR UPDATE USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, phone, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'phone',
    'user'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(public.profiles.name, EXCLUDED.name),
    phone = COALESCE(public.profiles.phone, EXCLUDED.phone);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- NOTE: After creating your first admin account via /auth/register, promote it via SQL:
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin-email@domain.com';

-- ============================================================================
-- 2. STORE & ENTERPRISE SETTINGS (Admin-Configurable Singleton)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.store_settings (
  id text PRIMARY KEY DEFAULT 'default',
  business jsonb NOT NULL DEFAULT '{}'::jsonb,
  tax jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping jsonb NOT NULL DEFAULT '{}'::jsonb,
  payments jsonb NOT NULL DEFAULT '{}'::jsonb,
  operations jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read store_settings" ON public.store_settings;
CREATE POLICY "Public can read store_settings"
  ON public.store_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can write store_settings" ON public.store_settings;
CREATE POLICY "Admins can write store_settings"
  ON public.store_settings FOR ALL USING (public.is_admin());

INSERT INTO public.store_settings (id, business, tax, shipping, payments, operations)
VALUES (
  'default',
  '{
    "companyName": "Radha Madhav Enterprises",
    "tagline": "Wholesale & Retail Supply Solutions",
    "description": "Trusted wholesale and retail supplier in Vrindavan delivering mobile accessories, home & kitchen essentials, gifts, stationery, toys, bags, and packing materials across India.",
    "supportEmail": "radhamadhav.enterprises19@gmail.com",
    "adminEmail": "radhamadhav.enterprises19@gmail.com",
    "phone": "+91 98968 32066",
    "whatsappNumber": "919896832066",
    "whatsappChannelUrl": "",
    "address": "#162 Basera Baikunth",
    "cityStatePin": "Vrindavan, Uttar Pradesh - 281121, India",
    "website": "radhamadhaventerprises.in",
    "gstin": "",
    "pan": "",
    "logoUrl": "/logo.png"
  }'::jsonb,
  '{
    "currencyCode": "INR",
    "currencySymbol": "₹",
    "gstEnabled": false,
    "defaultGstRate": 0,
    "wholesaleNote": "Commercial Order Bill issued on all wholesale & retail orders (non-GST)."
  }'::jsonb,
  '{
    "standardShippingFee": 80,
    "expressShippingFee": 140,
    "freeShippingThreshold": 0,
    "localDeliveryCities": [],
    "localShippingFee": 80,
    "localFreeShippingThreshold": 0,
    "processingDaysText": "1–2 Business Days",
    "deliveryDaysText": "3–6 Business Days",
    "internationalNote": "Tiered slab shipping based on order value or piece count (whichever is higher)."
  }'::jsonb,
  '{
    "enableRazorpay": false,
    "enableCod": false,
    "codPanIndia": false,
    "codAllowedCities": [],
    "enableBankTransfer": true,
    "bankDetails": {
      "accountName": "Reeta Malhotra W O Praveen Malhot",
      "bankName": "ICICI Bank",
      "accountNumber": "",
      "ifscCode": "",
      "upiId": "reetamadhav0@okicici",
      "upiNumber": "9896832066"
    }
  }'::jsonb,
  '{
    "orderPrefix": "RME-",
    "cancellationWindowHours": 24,
    "partnerCommissionRate": 0.04,
    "enableBulkQuotes": true,
    "enablePartnerPortal": true,
    "enableCustomerReviews": true,
    "enableCorporatePackaging": true,
    "corporatePackagingFee": 0,
    "emailNotifications": true,
    "lowStockAlerts": true,
    "maintenanceMode": false
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. CATEGORIES, SUBCATEGORIES & PRODUCTS (Wholesale + Retail)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  image text,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.categories;
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL USING (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

CREATE TABLE IF NOT EXISTS public.subcategories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id uuid REFERENCES public.categories(id) ON DELETE CASCADE NOT NULL,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subcategories_public_read" ON public.subcategories;
CREATE POLICY "subcategories_public_read" ON public.subcategories FOR SELECT USING (true);

DROP POLICY IF EXISTS "subcategories_admin_write" ON public.subcategories;
CREATE POLICY "subcategories_admin_write" ON public.subcategories FOR ALL USING (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_subcategories_category ON public.subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_subcategories_slug ON public.subcategories(slug);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategory_id uuid REFERENCES public.subcategories(id) ON DELETE SET NULL,
  sku text,
  unit text DEFAULT 'Unit',
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  price numeric(10,2) NOT NULL,
  compare_price numeric(10,2),
  wholesale_price numeric(10,2),
  moq integer DEFAULT 1,
  gst_rate numeric(5,2),
  images text[] DEFAULT '{}',
  tags text[] DEFAULT '{}',
  featured boolean DEFAULT false,
  in_stock boolean DEFAULT true,
  stock_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "products_admin_write" ON public.products;
CREATE POLICY "products_admin_write" ON public.products FOR ALL USING (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON public.products(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(featured);
CREATE INDEX IF NOT EXISTS idx_products_tags ON public.products USING GIN(tags);

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================================
-- 4. COUPONS & PARTNER CODES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  code text UNIQUE NOT NULL,
  discount_percentage numeric NOT NULL CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  owner_name text NOT NULL,
  expiry_date timestamptz NOT NULL,
  max_usage integer NOT NULL DEFAULT 1,
  used_count integer NOT NULL DEFAULT 0,
  is_free_shipping boolean DEFAULT false,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can select active coupons." ON public.coupons;
CREATE POLICY "Public can select active coupons." ON public.coupons FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage coupons." ON public.coupons;
CREATE POLICY "Admins can manage coupons." ON public.coupons FOR ALL USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.increment_coupon_usage(coupon_code text)
RETURNS void AS $$
BEGIN
  UPDATE public.coupons
  SET used_count = used_count + 1
  WHERE code = coupon_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 5. ORDERS & ORDER ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT NOT NULL,
  total numeric NOT NULL,
  discount_amount numeric DEFAULT 0,
  final_amount numeric,
  delivery_charge numeric DEFAULT 0,
  gst_amount numeric DEFAULT 0,
  gift_wrap_charge numeric DEFAULT 0,
  order_type text DEFAULT 'retail' CHECK (order_type IN ('retail', 'wholesale')),
  company_name text,
  buyer_gstin text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned')),
  payment_method text DEFAULT 'razorpay' CHECK (payment_method IN ('credit_card', 'cod', 'upi', 'razorpay', 'bank_transfer')),
  shipping_address jsonb NOT NULL,
  pincode text,
  state text,
  is_gift boolean DEFAULT false,
  gift_message text,
  recipient_name text,
  is_for_someone_else boolean DEFAULT false,
  recipient_phone text,
  upi_screenshot_url text,
  utr_number text,
  coupon_code text REFERENCES public.coupons(code) ON DELETE SET NULL,
  coupon_owner text,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  cancelled_at timestamptz,
  refund_status text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Order Visibility" ON public.orders;
CREATE POLICY "Order Visibility"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Order Creation" ON public.orders;
CREATE POLICY "Order Creation"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Order Updates" ON public.orders;
CREATE POLICY "Order Updates"
  ON public.orders FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  order_id text REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  price_at_time numeric NOT NULL
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Order Item Visibility" ON public.order_items;
CREATE POLICY "Order Item Visibility"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (orders.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Order Item Creation" ON public.order_items;
CREATE POLICY "Order Item Creation"
  ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND orders.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 6. REVIEWS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text NOT NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  comment text,
  admin_reply text,
  admin_reply_at timestamptz,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reviews are viewable by everyone" ON public.reviews;
CREATE POLICY "Public reviews are viewable by everyone" ON public.reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own reviews" ON public.reviews;
CREATE POLICY "Users can insert their own reviews" ON public.reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins or owners can update reviews" ON public.reviews;
CREATE POLICY "Admins or owners can update reviews" ON public.reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins or owners can delete reviews" ON public.reviews;
CREATE POLICY "Admins or owners can delete reviews" ON public.reviews FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- 7. BULK ORDER & QUOTATION REQUESTS (RFQ) — stored in custom_orders
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.custom_orders (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  name text NOT NULL,
  company_name text,
  email text NOT NULL,
  phone text,
  product_category text,
  quantity text,
  description text NOT NULL,
  budget text NOT NULL,
  timeline text NOT NULL,
  image_url text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'quoted', 'accepted', 'rejected')),
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.custom_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit bulk quote requests" ON public.custom_orders;
CREATE POLICY "Anyone can submit bulk quote requests" ON public.custom_orders FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage bulk quote requests" ON public.custom_orders;
CREATE POLICY "Admins can manage bulk quote requests" ON public.custom_orders FOR ALL USING (public.is_admin());

-- ============================================================================
-- 8. BILLING & GST INVOICING
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.invoice_settings (
  id text PRIMARY KEY DEFAULT 'default',
  business jsonb NOT NULL,
  defaults jsonb NOT NULL,
  appearance jsonb NOT NULL,
  visibility jsonb NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.invoice_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on invoice_settings" ON public.invoice_settings;
CREATE POLICY "Allow public read on invoice_settings" ON public.invoice_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin write on invoice_settings" ON public.invoice_settings;
CREATE POLICY "Allow admin write on invoice_settings" ON public.invoice_settings FOR ALL USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.invoice_sequences (
  key text PRIMARY KEY,
  current_val integer NOT NULL DEFAULT 0
);

INSERT INTO public.invoice_sequences (key, current_val)
VALUES ('invoice_num', 0)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.get_next_invoice_number(p_prefix text DEFAULT 'INV-')
RETURNS text AS $$
DECLARE
  v_next_val integer;
BEGIN
  UPDATE public.invoice_sequences
  SET current_val = current_val + 1
  WHERE key = 'invoice_num'
  RETURNING current_val INTO v_next_val;

  RETURN p_prefix || lpad(v_next_val::text, 4, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TABLE IF NOT EXISTS public.invoices (
  id text PRIMARY KEY,
  invoice_number text UNIQUE NOT NULL,
  order_id text,
  order_number text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'paid', 'partially_paid', 'refunded', 'cancelled')),
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  customer jsonb NOT NULL,
  business jsonb NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  shipping numeric NOT NULL DEFAULT 0,
  tax_enabled boolean NOT NULL DEFAULT true,
  tax_rate numeric NOT NULL DEFAULT 18,
  tax numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  payment jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  visibility_settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  share_token text UNIQUE DEFAULT extensions.uuid_generate_v4()::text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  finalized_at timestamptz
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins have full access to invoices" ON public.invoices;
CREATE POLICY "Admins have full access to invoices" ON public.invoices FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public can view invoice via share token" ON public.invoices;
CREATE POLICY "Public can view invoice via share token" ON public.invoices FOR SELECT USING (share_token IS NOT NULL);

INSERT INTO public.invoice_settings (id, business, defaults, appearance, visibility)
VALUES (
  'default',
  '{
    "name": "Radha Madhav Enterprises",
    "tagline": "WHOLESALE & RETAIL SUPPLY SOLUTIONS",
    "address": "#162 Basera Baikunth",
    "cityStatePin": "Vrindavan, Uttar Pradesh - 281121, India",
    "email": "radhamadhav.enterprises19@gmail.com",
    "phone": "+91 98968 32066",
    "website": "radhamadhaventerprises.in",
    "instagram": "",
    "gstin": "",
    "logoUrl": "/logo.png"
  }'::jsonb,
  '{
    "invoicePrefix": "BILL-",
    "orderPrefix": "RME-",
    "startingNumber": 1,
    "defaultPaymentMethod": "upi",
    "defaultPaymentStatus": "pending",
    "defaultNotes": "Thank you for your business with Radha Madhav Enterprises.",
    "defaultTaxEnabled": false,
    "defaultTaxRate": 0
  }'::jsonb,
  '{
    "primaryColor": "#0F172A",
    "secondaryColor": "#F8FAFC",
    "fontFamily": "Plus Jakarta Sans, Inter, sans-serif",
    "logoUrl": "/logo.png",
    "footerText": "Thank you for choosing Radha Madhav Enterprises, Vrindavan.\nAll goods are supplied on a strict non-GST commercial billing basis.",
    "careInstructions": "Strict No Return Policy • Report damaged or wrong items on WhatsApp (+91 98968 32066) within 2 hours of delivery with continuous unboxing video proof."
  }'::jsonb,
  '{
    "showLogo": true,
    "showGst": false,
    "showDiscount": true,
    "showShipping": true,
    "showCustomerPhone": true,
    "showCustomerEmail": true,
    "showCustomerGstin": false,
    "showNotes": true,
    "showPaymentRef": true,
    "showDueDate": true,
    "showCareInstructions": true,
    "showSignature": true,
    "signatureTitle": "Authorized Signatory",
    "signatureName": "For Radha Madhav Enterprises"
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 9. BUSINESS EXPENSES & VOUCHERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.expense_settings (
  id text PRIMARY KEY DEFAULT 'default',
  prefix text NOT NULL DEFAULT 'EXP-',
  starting_number integer NOT NULL DEFAULT 1,
  monthly_budget numeric NOT NULL DEFAULT 100000,
  default_payment_method text NOT NULL DEFAULT 'bank_transfer',
  default_payment_status text NOT NULL DEFAULT 'paid',
  default_category text NOT NULL DEFAULT 'raw_materials',
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.expense_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on expense_settings" ON public.expense_settings;
CREATE POLICY "Allow public read on expense_settings" ON public.expense_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin full access on expense_settings" ON public.expense_settings;
CREATE POLICY "Allow admin full access on expense_settings" ON public.expense_settings FOR ALL USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.expense_sequences (
  key text PRIMARY KEY,
  current_val integer NOT NULL DEFAULT 0
);

INSERT INTO public.expense_sequences (key, current_val)
VALUES ('expense_num', 0)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.get_next_expense_number(p_prefix text DEFAULT 'EXP-')
RETURNS text AS $$
DECLARE
  v_next_val integer;
BEGIN
  UPDATE public.expense_sequences
  SET current_val = current_val + 1
  WHERE key = 'expense_num'
  RETURNING current_val INTO v_next_val;

  RETURN p_prefix || lpad(v_next_val::text, 4, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TABLE IF NOT EXISTS public.expenses (
  id text PRIMARY KEY,
  expense_number text UNIQUE NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  subtotal numeric NOT NULL DEFAULT 0,
  tax_enabled boolean NOT NULL DEFAULT false,
  tax_rate numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'partially_paid')),
  payment_method text NOT NULL DEFAULT 'bank_transfer',
  amount_paid numeric NOT NULL DEFAULT 0,
  balance_due numeric NOT NULL DEFAULT 0,
  reference_number text,
  vendor jsonb NOT NULL DEFAULT '{}'::jsonb,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  receipt_url text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins have full access to expenses" ON public.expenses;
CREATE POLICY "Admins have full access to expenses" ON public.expenses FOR ALL USING (public.is_admin());

INSERT INTO public.expense_settings (id, prefix, starting_number, monthly_budget, default_payment_method, default_payment_status, default_category)
VALUES ('default', 'EXP-', 1, 100000, 'bank_transfer', 'paid', 'raw_materials')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 10. STORAGE BUCKETS (Products & RFQ Documents)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('custom-order-images', 'custom-order-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public Storage Read" ON storage.objects;
CREATE POLICY "Public Storage Read"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('products', 'custom-order-images'));

DROP POLICY IF EXISTS "Authenticated Storage Upload" ON storage.objects;
CREATE POLICY "Authenticated Storage Upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id IN ('products', 'custom-order-images'));

DROP POLICY IF EXISTS "Public RFQ Upload" ON storage.objects;
CREATE POLICY "Public RFQ Upload"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (bucket_id = 'custom-order-images');

DROP POLICY IF EXISTS "Admin Storage Manage" ON storage.objects;
CREATE POLICY "Admin Storage Manage"
  ON storage.objects FOR ALL
  TO authenticated
  USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      NEW.role = OLD.role;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS protect_profile_role ON public.profiles;
CREATE TRIGGER protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT ON public.custom_orders TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
