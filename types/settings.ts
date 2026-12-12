export interface StoreBankDetails {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  upiNumber?: string;
}

export interface StoreSettings {
  id: string;
  business: {
    companyName: string;
    tagline: string;
    description: string;
    supportEmail: string;
    adminEmail: string;
    phone: string;
    whatsappNumber: string;
    whatsappChannelUrl?: string;
    address: string;
    cityStatePin: string;
    website: string;
    gstin: string;
    pan: string;
    logoUrl: string;
    linkedinUrl?: string;
    instagramUrl?: string;
  };
  tax: {
    currencyCode: string;
    currencySymbol: string;
    gstEnabled: boolean;
    defaultGstRate: number;
    wholesaleNote: string;
  };
  shipping: {
    standardShippingFee: number;
    expressShippingFee: number;
    freeShippingThreshold: number;
    localDeliveryCities: string[];
    localShippingFee: number;
    localFreeShippingThreshold: number;
    processingDaysText: string;
    deliveryDaysText: string;
    internationalNote: string;
  };
  payments: {
    enableRazorpay: boolean;
    enableCod: boolean;
    codPanIndia: boolean;
    codAllowedCities: string[];
    enableBankTransfer: boolean;
    bankDetails: StoreBankDetails;
  };
  operations: {
    orderPrefix: string;
    cancellationWindowHours: number;
    partnerCommissionRate: number;
    enableBulkQuotes: boolean;
    enablePartnerPortal: boolean;
    enableCustomerReviews: boolean;
    enableCorporatePackaging: boolean;
    corporatePackagingFee: number;
    emailNotifications: boolean;
    lowStockAlerts: boolean;
    maintenanceMode: boolean;
  };
  updatedAt: string;
}
