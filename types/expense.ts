export type ExpenseCategory =
  | 'raw_materials'
  | 'packaging'
  | 'shipping_logistics'
  | 'marketing_ads'
  | 'tools_equipment'
  | 'salaries_wages'
  | 'rent_utilities'
  | 'software_subscriptions'
  | 'taxes_legal'
  | 'other';

export type ExpenseStatus = 'paid' | 'pending' | 'partially_paid';

export type ExpensePaymentMethod = 'upi' | 'card' | 'bank_transfer' | 'cash' | 'other';

export interface ExpenseCategoryMeta {
  key: ExpenseCategory;
  label: string;
  badgeBg: string;
  badgeText: string;
  iconName?: string;
  description: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  {
    key: 'raw_materials',
    label: 'Inventory & Raw Materials',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    description: 'Wholesale stock, raw inputs, OEM parts, bulk inventory'
  },
  {
    key: 'packaging',
    label: 'Packaging & Branding',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    description: 'Corrugated cartons, labels, tape, protective inserts'
  },
  {
    key: 'shipping_logistics',
    label: 'Freight & Logistics',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    description: 'Courier partners, B2B freight, dispatch, warehousing transit'
  },
  {
    key: 'marketing_ads',
    label: 'Marketing & Outreach',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-800',
    description: 'B2B lead generation, digital campaigns, partner promotions'
  },
  {
    key: 'tools_equipment',
    label: 'Machinery & Equipment',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    description: 'Warehouse tools, scanners, packaging equipment, hardware'
  },
  {
    key: 'salaries_wages',
    label: 'Staff Salaries & Wages',
    badgeBg: 'bg-teal-100',
    badgeText: 'text-teal-800',
    description: 'Operations staff, warehouse team, sales executives'
  },
  {
    key: 'rent_utilities',
    label: 'Office & Warehouse Rent',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-800',
    description: 'Commercial lease, electricity, internet, facility maintenance'
  },
  {
    key: 'software_subscriptions',
    label: 'Software & Cloud',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-800',
    description: 'Hosting, ERP tools, domain, workspace subscriptions'
  },
  {
    key: 'taxes_legal',
    label: 'Taxes & Compliance',
    badgeBg: 'bg-stone-100',
    badgeText: 'text-stone-800',
    description: 'GST filings, CA retainer, statutory compliance fees'
  },
  {
    key: 'other',
    label: 'Other & Miscellaneous',
    badgeBg: 'bg-gray-100',
    badgeText: 'text-gray-800',
    description: 'General administrative and operational expenses'
  }
];

export interface ExpenseItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface ExpenseVendor {
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: string;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  title: string;
  category: ExpenseCategory;
  date: string;

  subtotal: number;
  taxEnabled: boolean;
  taxRate: number;
  taxAmount: number;
  total: number;

  status: ExpenseStatus;
  paymentMethod: ExpensePaymentMethod;
  amountPaid: number;
  balanceDue: number;
  referenceNumber?: string;

  vendor: ExpenseVendor;
  items?: ExpenseItem[];

  notes?: string;
  receiptUrl?: string;

  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSettings {
  id: string;
  prefix: string;
  startingNumber: number;
  monthlyBudget: number;
  defaultPaymentMethod: ExpensePaymentMethod;
  defaultPaymentStatus: ExpenseStatus;
  defaultCategory: ExpenseCategory;
  updatedAt: string;
}
