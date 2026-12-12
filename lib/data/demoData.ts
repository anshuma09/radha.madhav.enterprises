import { Coupon, Order, Product, User } from "@/types";
import { Invoice } from "@/types/invoice";
import { Expense } from "@/types/expense";
import { BulkQuoteRequest } from "@/lib/api/custom-orders";
import { Review } from "@/lib/api/reviews";
import { CustomerStats } from "@/lib/api/analytics";
import { products as seedProducts } from "./products";
import { DEFAULT_INVOICE_SETTINGS } from "@/lib/api/invoices";

export const DEMO_USERS: Record<"admin" | "user" | "partner", User> = {
  admin: {
    id: "demo-admin-001",
    email: "admin.demo@radhamadhav.local",
    name: "Radha Madhav Admin (Demo)",
    phone: "9800000001",
    companyName: "Radha Madhav Enterprises",
    gstin: "07DEMO1234F1Z5",
    role: "admin",
    createdAt: "2026-10-01T09:00:00.000Z",
  },
  user: {
    id: "demo-client-001",
    email: "buyer.demo@northstarlogistics.local",
    name: "Vikram Malhotra (Demo Buyer)",
    phone: "9800000002",
    companyName: "NorthStar Logistics Pvt. Ltd.",
    gstin: "07AAACN1234A1Z9",
    role: "user",
    createdAt: "2026-10-15T10:30:00.000Z",
  },
  partner: {
    id: "demo-partner-001",
    email: "partner.demo@radhamadhav.local",
    name: "Ankit Bansal (Demo Partner)",
    phone: "9800000003",
    companyName: "Bansal Trade Associates",
    gstin: "03AABCB5678B1Z2",
    role: "partner",
    createdAt: "2026-10-20T11:00:00.000Z",
  },
};

const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: "RME-104501",
    userId: "demo-client-001",
    orderType: "wholesale",
    companyName: "NorthStar Logistics Pvt. Ltd.",
    buyerGstin: "07AAACN1234A1Z9",
    items: [
      {
        product: seedProducts[1],
        quantity: 12,
        price_at_time: seedProducts[1].wholesalePrice || seedProducts[1].price,
      },
    ],
    total: 11760,
    discountAmount: 0,
    deliveryCharge: 0,
    gstAmount: 2116.8,
    finalAmount: 13876.8,
    paymentMethod: "bank_transfer",
    utrNumber: "UTR202612059981",
    couponCode: "PARTNER15",
    couponOwner: "Ankit Bansal (Demo Partner)",
    status: "processing",
    createdAt: "2026-12-05T10:15:00.000Z",
    shippingAddress: {
      name: "Vikram Malhotra",
      companyName: "NorthStar Logistics Pvt. Ltd.",
      gstin: "07AAACN1234A1Z9",
      email: "buyer.demo@northstarlogistics.local",
      phone: "9800000002",
      street: "Plot 42, Industrial Area Phase II",
      city: "CHANDIGARH",
      state: "Chandigarh",
      zipCode: "160002",
      country: "IN",
    },
  },
  {
    id: "RME-104489",
    userId: "demo-client-001",
    orderType: "retail",
    items: [
      {
        product: seedProducts[3],
        quantity: 2,
        price_at_time: seedProducts[3].price,
      },
    ],
    total: 4998,
    discountAmount: 499.8,
    deliveryCharge: 0,
    gstAmount: 809.68,
    finalAmount: 5307.88,
    paymentMethod: "razorpay",
    couponCode: "WELCOME10",
    couponOwner: "Ankit Bansal (Demo Partner)",
    status: "delivered",
    createdAt: "2026-11-24T14:20:00.000Z",
    shippingAddress: {
      name: "Vikram Malhotra",
      email: "buyer.demo@northstarlogistics.local",
      phone: "9800000002",
      street: "Sector 17-C, Commercial Complex",
      city: "CHANDIGARH",
      state: "Chandigarh",
      zipCode: "160017",
      country: "IN",
    },
  },
];

const INITIAL_DEMO_COUPONS: Coupon[] = [
  {
    id: "demo-cpn-1",
    code: "WELCOME10",
    discountPercentage: 10,
    ownerName: "Ankit Bansal (Demo Partner)",
    expiryDate: "2030-12-31T23:59:59.000Z",
    maxUsage: 500,
    usedCount: 12,
    isFreeShipping: false,
    createdAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "demo-cpn-2",
    code: "PARTNER15",
    discountPercentage: 15,
    ownerName: "Ankit Bansal (Demo Partner)",
    expiryDate: "2030-12-31T23:59:59.000Z",
    maxUsage: 200,
    usedCount: 5,
    isFreeShipping: true,
    createdAt: "2026-11-10T09:00:00.000Z",
  },
];

const INITIAL_DEMO_RFQS: BulkQuoteRequest[] = [
  {
    id: "demo-rfq-1",
    name: "Priya Nair",
    company_name: "FinBridge Solutions",
    email: "procurement@finbridge.local",
    phone: "+91 98111 22334",
    product_category: "Corporate Gifting & Kits",
    quantity: "250 Kits",
    description:
      "Require 250 units of the 5-in-1 Executive Onboarding Welcome Kit with custom debossed company logo on the A5 diary and outer box.",
    budget: "₹1,00,000 - ₹5,00,000",
    timeline: "Standard (2-3 Weeks)",
    image_url: null,
    status: "quoted",
    created_at: "2026-12-03T11:30:00.000Z",
  },
  {
    id: "demo-rfq-2",
    name: "Suresh Garg",
    company_name: "Shivalik Packaging Depot",
    email: "suresh@shivalikdepot.local",
    phone: "+91 98760 11223",
    product_category: "Packaging & Logistics",
    quantity: "1,000 Cartons",
    description:
      "Monthly recurring supply of 5-ply corrugated dispatch cartons (18x14x12 inches) delivered to Mohali warehouse.",
    budget: "₹1,00,000 - ₹5,00,000",
    timeline: "Monthly Recurring",
    image_url: null,
    status: "pending",
    created_at: "2026-12-07T16:10:00.000Z",
  },
];

const INITIAL_DEMO_REVIEWS: Review[] = [
  {
    id: "demo-rev-1",
    productId: "rme-prod-1",
    userId: "demo-client-001",
    userName: "Vikram Malhotra",
    rating: 5,
    comment:
      "Excellent 100 GSM paper quality and durable hardbound covers. Ordered 50 boxes at wholesale MOQ for our Q4 regional summit.",
    adminReply: "Thank you for your continued business, Vikram! Happy to support your upcoming corporate events.",
    adminReplyAt: "2026-12-02T10:00:00.000Z",
    createdAt: "2026-12-01T15:00:00.000Z",
    product: { name: "Executive Hardbound Corporate Notebook Set" },
  },
  {
    id: "demo-rev-2",
    productId: "rme-prod-2",
    userId: "demo-partner-001",
    userName: "Ankit Bansal",
    rating: 5,
    comment:
      "Zero transit crush across 300+ shipments using these 5-ply cartons. Great burst strength.",
    createdAt: "2026-12-04T12:30:00.000Z",
    product: { name: "Heavy-Duty 5-Ply Corrugated Dispatch Cartons" },
  },
];

const INITIAL_DEMO_INVOICES: Invoice[] = [
  {
    id: "demo-inv-1",
    invoiceNumber: "INV-0001",
    orderId: "RME-104501",
    orderNumber: "RME-104501",
    status: "paid",
    invoiceDate: "2026-12-05",
    dueDate: "2026-12-12",
    customer: {
      name: "NorthStar Logistics Pvt. Ltd. (Vikram Malhotra)",
      email: "buyer.demo@northstarlogistics.local",
      phone: "9800000002",
      address: "Plot 42, Industrial Area Phase II",
      city: "CHANDIGARH",
      state: "Chandigarh",
      pin: "160002",
      gstin: "07AAACN1234A1Z9",
    },
    business: DEFAULT_INVOICE_SETTINGS.business,
    items: [
      {
        id: "demo-item-1",
        productId: "rme-prod-2",
        name: "Heavy-Duty 5-Ply Corrugated Dispatch Cartons",
        description: "Wholesale Tier (MOQ 10+)",
        quantity: 12,
        unitPrice: 980,
        discount: 0,
        amount: 11760,
      },
    ],
    subtotal: 11760,
    discount: 0,
    shipping: 0,
    taxEnabled: true,
    taxRate: 18,
    tax: 2116.8,
    total: 13876.8,
    payment: {
      method: "bank_transfer",
      status: "paid",
      amountPaid: 13876.8,
      balanceDue: 0,
      transactionId: "UTR202612059981",
    },
    notes: "Wholesale dispatch batch #CH-42. GST input credit eligible.",
    visibilitySettings: DEFAULT_INVOICE_SETTINGS.visibility,
    shareToken: "demo-share-inv-0001",
    createdAt: "2026-12-05T10:30:00.000Z",
    updatedAt: "2026-12-05T10:30:00.000Z",
    finalizedAt: "2026-12-05T10:30:00.000Z",
  },
];

const INITIAL_DEMO_EXPENSES: Expense[] = [
  {
    id: "demo-exp-1",
    expenseNumber: "EXP-0001",
    title: "Corrugated Kraft Sheet Procurement",
    category: "raw_materials",
    date: "2026-12-02",
    subtotal: 24000,
    taxEnabled: true,
    taxRate: 18,
    taxAmount: 4320,
    total: 28320,
    status: "paid",
    paymentMethod: "bank_transfer",
    amountPaid: 28320,
    balanceDue: 0,
    referenceNumber: "NEFT99002145",
    vendor: {
      name: "Shivalik Paper Mills",
      phone: "+91 98100 00001",
      gstin: "07AAACS1234F1Z2",
    },
    items: [
      {
        id: "exp-item-1",
        name: "5-Ply Kraft Corrugated Sheets (Lot)",
        quantity: 400,
        unitPrice: 60,
        amount: 24000,
      },
    ],
    notes: "Warehouse stock replenishment",
    createdAt: "2026-12-02T09:00:00.000Z",
    updatedAt: "2026-12-02T09:00:00.000Z",
  },
];

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export const getDemoProducts = (): Product[] =>
  readStorage("rme_demo_products_v1", seedProducts);
export const saveDemoProducts = (list: Product[]) =>
  writeStorage("rme_demo_products_v1", list);

export const getDemoOrders = (): Order[] =>
  readStorage("rme_demo_orders_v1", INITIAL_DEMO_ORDERS);
export const saveDemoOrders = (list: Order[]) =>
  writeStorage("rme_demo_orders_v1", list);

export const getDemoCoupons = (): Coupon[] =>
  readStorage("rme_demo_coupons_v1", INITIAL_DEMO_COUPONS);
export const saveDemoCoupons = (list: Coupon[]) =>
  writeStorage("rme_demo_coupons_v1", list);

export const getDemoRFQs = (): BulkQuoteRequest[] =>
  readStorage("rme_demo_rfqs_v1", INITIAL_DEMO_RFQS);
export const saveDemoRFQs = (list: BulkQuoteRequest[]) =>
  writeStorage("rme_demo_rfqs_v1", list);

export const getDemoReviews = (): Review[] =>
  readStorage("rme_demo_reviews_v1", INITIAL_DEMO_REVIEWS);
export const saveDemoReviews = (list: Review[]) =>
  writeStorage("rme_demo_reviews_v1", list);

export const getDemoInvoices = (): Invoice[] =>
  readStorage("rme_invoices_v1", INITIAL_DEMO_INVOICES);
export const saveDemoInvoices = (list: Invoice[]) =>
  writeStorage("rme_invoices_v1", list);

export const getDemoExpenses = (): Expense[] =>
  readStorage("rme_expenses_v1", INITIAL_DEMO_EXPENSES);
export const saveDemoExpenses = (list: Expense[]) =>
  writeStorage("rme_expenses_v1", list);

export const getDemoCustomers = (): CustomerStats[] => {
  const orders = getDemoOrders();
  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  return [
    {
      id: DEMO_USERS.user.id,
      name: `${DEMO_USERS.user.name} (${DEMO_USERS.user.companyName})`,
      email: DEMO_USERS.user.email,
      phone: DEMO_USERS.user.phone || "N/A",
      location: "Chandigarh, IN",
      role: "user",
      totalSpent: activeOrders.reduce(
        (sum, o) => sum + Number(o.finalAmount || o.total || 0),
        0
      ),
      ordersCount: activeOrders.length,
      joinedDate: DEMO_USERS.user.createdAt,
    },
    {
      id: DEMO_USERS.partner.id,
      name: `${DEMO_USERS.partner.name} (${DEMO_USERS.partner.companyName})`,
      email: DEMO_USERS.partner.email,
      phone: DEMO_USERS.partner.phone || "N/A",
      location: "Mohali, IN",
      role: "partner",
      totalSpent: 0,
      ordersCount: 0,
      joinedDate: DEMO_USERS.partner.createdAt,
    },
  ];
};
