import { StoreSettings } from "@/types/settings";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: "default",
  business: {
    companyName: "Radha Madhav Enterprises",
    tagline: "Wholesale & Retail Supply Solutions",
    description:
      "Trusted wholesale distribution and retail supply partner delivering everyday utility essentials, commercial billing, and reliable pan-India dispatch from Vrindavan.",
    supportEmail: "radhamadhav.enterprises19@gmail.com",
    adminEmail: "radhamadhav.enterprises19@gmail.com",
    phone: "+91 98968 32066",
    whatsappNumber: "919896832066",
    whatsappChannelUrl: "https://chat.whatsapp.com/ITa3972orHuEaj0vIVJuTN?s=cl&p=a&iam=2",
    address: "#168 Basera Baikunth",
    cityStatePin: "Vrindavan, Uttar Pradesh 281121",
    website: "radhamadhaventerprises.in",
    gstin: "",
    pan: "",
    logoUrl: "/logo.png",
    linkedinUrl: "",
    instagramUrl: "",
  },
  tax: {
    currencyCode: "INR",
    currencySymbol: "₹",
    gstEnabled: false,
    defaultGstRate: 0,
    wholesaleNote: "Transparent wholesale & retail pricing with commercial order billing.",
  },
  shipping: {
    standardShippingFee: 80,
    expressShippingFee: 140,
    freeShippingThreshold: 0,
    localDeliveryCities: ["VRINDAVAN", "MATHURA"],
    localShippingFee: 80,
    localFreeShippingThreshold: 0,
    processingDaysText: "1–2 Business Days",
    deliveryDaysText: "3–6 Business Days",
    internationalNote: "Shipping follows tiered ₹1,000 / 10-piece slab rates across India.",
  },
  payments: {
    enableRazorpay: false,
    enableCod: false,
    codPanIndia: false,
    codAllowedCities: [],
    enableBankTransfer: true,
    bankDetails: {
      accountName: "Reeta Malhotra W O Praveen Malhot",
      bankName: "UPI QR Payment",
      accountNumber: "",
      ifscCode: "",
      upiId: "reetamadhav0@okicici",
      upiNumber: "9896832066",
    },
  },
  operations: {
    orderPrefix: "RME-",
    cancellationWindowHours: 24,
    partnerCommissionRate: 0.04,
    enableBulkQuotes: true,
    enablePartnerPortal: true,
    enableCustomerReviews: true,
    enableCorporatePackaging: true,
    corporatePackagingFee: 0,
    emailNotifications: true,
    lowStockAlerts: true,
    maintenanceMode: false,
  },
  updatedAt: new Date().toISOString(),
};

export const ALLOWED_COD_CITIES = DEFAULT_STORE_SETTINGS.payments.codAllowedCities;
export const ORDER_CANCELLATION_THRESHOLD_HOURS =
  DEFAULT_STORE_SETTINGS.operations.cancellationWindowHours;
