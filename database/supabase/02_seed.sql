-- ============================================================================
-- RADHA MADHAV ENTERPRISES — UPDATED CATALOG SEED DATA (9 CATEGORIES)
-- Run AFTER 01_schema.sql in your Supabase project.
-- ============================================================================

INSERT INTO public.categories (id, slug, name, description, image, display_order) VALUES
('c2000000-0000-0000-0000-000000000001', 'mobile-and-computer-accessories', 'Mobile And Computer Accessories', 'Cables, chargers, stands, hubs, headphones, and everyday device accessories for retail and wholesale supply.', 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=900', 1),
('c2000000-0000-0000-0000-000000000002', 'home-and-kitchen', 'Home And Kitchen', 'Storage containers, insulated bottles, kitchen tools, and daily utility organizers for households and bulk buyers.', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=900', 2),
('c2000000-0000-0000-0000-000000000003', 'toys-and-games', 'Toys And Games', 'Educational building sets, board games, puzzles, and safe kids activity kits in retail and bulk assortments.', 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&q=80&w=900', 3),
('c2000000-0000-0000-0000-000000000004', 'beauty-products', 'Beauty Products', 'Personal grooming essentials, skincare tools, vanity organizers, and salon-grade beauty accessories.', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=900', 4),
('c2000000-0000-0000-0000-000000000005', 'baby-products', 'Baby Products', 'Gentle infant care organizers, feeding accessories, soft towels, and baby utility essentials.', 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&q=80&w=900', 5),
('c2000000-0000-0000-0000-000000000006', 'office-and-stationery', 'Office And Stationery', 'Notebooks, pens, desk organizers, folders, and everyday office consumables for schools and businesses.', 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=900', 6),
('c2000000-0000-0000-0000-000000000007', 'gifts', 'Gifts', 'Festive return gifts, curated hampers, wedding favors, and corporate gift boxes with wholesale pricing.', 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&q=80&w=900', 7),
('c2000000-0000-0000-0000-000000000008', 'bags', 'Bags', 'Backpacks, shopping totes, travel pouches, lunch bags, and reusable carry bags in single and wholesale lots.', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=900', 8),
('c2000000-0000-0000-0000-000000000009', 'packing-materials', 'Packing Materials', 'Corrugated boxes, BOPP tapes, courier polybags, bubble wrap, and stretch film rolls for e-commerce dispatch.', 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=900', 9),
('c2000000-0000-0000-0000-000000000010', 'kitchen-essentials', 'Kitchen Essentials', 'Cookware tools, pantry containers, spatulas, dispensers, and everyday kitchen utility supplies.', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=900', 10),
('c2000000-0000-0000-0000-000000000011', 'bathroom-essentials', 'Bathroom Essentials', 'Bath towels, loofahs, dispensers, shower organizers, brushes, and daily hygiene essentials.', 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=900', 11),
('c2000000-0000-0000-0000-000000000012', 'baby-products-and-toys', 'Baby Products and Toys', 'Safe infant care essentials, feeding accessories, soft towels, learning toys, and kids play sets.', 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&q=80&w=900', 12),
('c2000000-0000-0000-0000-000000000013', 'health-and-beauty-products', 'Health and Beauty Products', 'Personal care tools, grooming kits, skincare accessories, hair care, and wellness essentials.', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=900', 13),
('c2000000-0000-0000-0000-000000000014', 'home-improvement', 'Home Improvement', 'Practical home repair tools, hardware fittings, hooks, adhesives, organizers, and utility upgrades.', 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&q=80&w=900', 14),
('c2000000-0000-0000-0000-000000000015', 'spiritual-and-divine', 'Spiritual and Divine', 'Puja essentials, brass diyas, incense holders, devotional decor, and festive temple accessories.', 'https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&q=80&w=900', 15),
('c2000000-0000-0000-0000-000000000016', 'electronics', 'Electronics', 'Everyday consumer electronics, LED lighting, adapters, audio gear, and utility power accessories.', 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&q=80&w=900', 16),
('c2000000-0000-0000-0000-000000000017', 'gadgets', 'Gadgets', 'Smart daily-use mini gadgets, rechargeable utility tools, portable fans, and trending lifestyle tech.', 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&q=80&w=900', 17),
('c2000000-0000-0000-0000-000000000018', 'winter-products', 'Winter Products', 'Seasonal winter warmers, woollen accessories, thermal utility gear, and cozy cold-weather essentials.', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&q=80&w=900', 18)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image = EXCLUDED.image,
  display_order = EXCLUDED.display_order;

INSERT INTO public.products (category_id, sku, unit, name, slug, description, price, compare_price, wholesale_price, moq, gst_rate, images, tags, featured, in_stock, stock_count) VALUES
(
  'c2000000-0000-0000-0000-000000000001',
  'RME-MOB-101',
  'Pc',
  'Braided Fast-Charge USB-C Data Cable & Desktop Stand Combo',
  'braided-fast-charge-usb-c-data-cable-desktop-stand-combo',
  'Durable nylon-braided USB-C fast charging cable paired with an adjustable foldable mobile and tablet desk stand.',
  299.00, 449.00, 210.00, 10, NULL,
  ARRAY['https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=900'],
  ARRAY['mobile', 'usb-c', 'accessories'],
  true, true, 250
),
(
  'c2000000-0000-0000-0000-000000000002',
  'RME-HOM-204',
  'Set',
  'Air-Tight Modular Kitchen Pantry Container Set (6 Pcs)',
  'air-tight-modular-kitchen-pantry-container-set',
  'BPA-free transparent food-grade storage containers with silicone-sealed lockable lids for grains, spices, and dry snacks.',
  649.00, 899.00, 495.00, 8, NULL,
  ARRAY['https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=900'],
  ARRAY['kitchen', 'storage', 'home-utility'],
  true, true, 180
),
(
  'c2000000-0000-0000-0000-000000000006',
  'RME-OFF-105',
  'Pc',
  'Executive Hardbound A5 Notebook & Metal Pen Set',
  'executive-hardbound-a5-notebook-metal-pen-set',
  'Smooth textured A5 notebook with 100 GSM paper paired with a balanced matte-finish ballpoint pen.',
  349.00, 499.00, 255.00, 15, NULL,
  ARRAY['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=900'],
  ARRAY['stationery', 'notebook', 'office'],
  true, true, 400
),
(
  'c2000000-0000-0000-0000-000000000007',
  'RME-GFT-309',
  'Box',
  'Festive & Corporate Gift Hamper Combo (Insulated Bottle + Diary)',
  'festive-corporate-gift-hamper-combo',
  'Ready-to-gift rigid presentation box containing an insulated stainless flask, classic A5 diary, and matching keychain.',
  899.00, 1199.00, 699.00, 10, NULL,
  ARRAY['https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=900'],
  ARRAY['gifts', 'hamper', 'return-gift'],
  true, true, 160
),
(
  'c2000000-0000-0000-0000-000000000008',
  'RME-BAG-402',
  'Pc',
  'Multipurpose Travel Organizer & Utility Backpack',
  'multipurpose-travel-organizer-utility-backpack',
  'Water-resistant lightweight utility bag with padded sleeve, zippered organizer pockets, and reinforced stitch handles.',
  599.00, 849.00, 449.00, 10, NULL,
  ARRAY['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=900'],
  ARRAY['bags', 'backpack', 'travel'],
  true, true, 140
),
(
  'c2000000-0000-0000-0000-000000000009',
  'RME-PKG-501',
  'Pack (100 Pcs)',
  'Self-Seal Tamper-Proof Courier Packing Bags + BOPP Tape',
  'self-seal-tamper-proof-courier-packing-bags',
  'High-strength 60-micron adhesive courier polybags with POD jacket, bundled for e-commerce dispatch.',
  420.00, 560.00, 340.00, 5, NULL,
  ARRAY['https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&q=80&w=900'],
  ARRAY['packing', 'courier', 'bopp-tape'],
  true, true, 300
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.coupons (code, discount_percentage, owner_name, expiry_date, max_usage, used_count, is_free_shipping)
VALUES ('WELCOME10', 10.00, 'General Store', '2030-12-31 23:59:59+00', 500, 0, false)
ON CONFLICT (code) DO NOTHING;
