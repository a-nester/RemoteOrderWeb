import axios from 'axios';
import { API_URL } from '../constants/api';
import { getAuthHeader } from './auth.service';
import type { FeatureKey } from '../constants/features';
import type { TenantInfo, TenantLimits, User } from '../store/auth.store';

export interface PublicPlan {
  id: string;
  code: string;
  name: string;
  priceMonthly: number;
  currency: string;
  features: FeatureKey[];
  limits: TenantLimits;
}

export interface FeatureCatalogItem {
  key: FeatureKey;
  name: string;
  description: string;
}

export interface PublicPlansResponse {
  plans: PublicPlan[];
  featureCatalog: FeatureCatalogItem[];
  trialDays: number;
}

export interface RegisterPayload {
  companyName: string;
  adminEmail: string;
  adminPassword: string;
  planCode: string;
  warehouseName?: string;
  phone?: string;
}

export interface RegisterResponse {
  token: string;
  user: User;
  tenant: TenantInfo | null;
}

export type PaymentProviderType = 'INVOICE' | 'MONOBANK' | 'WAYFORPAY' | 'LIQPAY';

export interface BillingProviderInfo {
  enabled: boolean;
  name: string;
  description: string;
}

export interface SupplierRequisites {
  name: string;
  edrpou: string;
  iban: string;
  bank: string;
  taxStatus: string;
  contactEmail: string;
  contactPhone: string;
}

export interface BillingPaymentItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  externalId: string | null;
  paidAt: string | null;
  createdAt: string;
  description: string;
}

export interface BillingSummaryResponse {
  tenant: TenantInfo;
  usage: {
    users: number;
    warehouses: number;
    organizations: number;
    products: number;
  };
  plans: PublicPlan[];
  featureCatalog: FeatureCatalogItem[];
  providers: Record<PaymentProviderType, BillingProviderInfo>;
  supplierRequisites: SupplierRequisites;
  payments: BillingPaymentItem[];
}

export interface InvoiceCheckoutResponse {
  mode: 'INVOICE';
  paymentId: string;
  invoice: {
    invoiceNumber: string;
    date: string;
    amount: number;
    currency: string;
    months: number;
    planCode: string;
    planName: string;
    payerName: string;
    purpose: string;
    supplier: SupplierRequisites;
  };
}

export interface RedirectCheckoutResponse {
  mode: 'REDIRECT';
  paymentId: string;
  checkoutUrl: string;
  externalId: string;
}

export interface FormPostCheckoutResponse {
  mode: 'FORM_POST';
  paymentId: string;
  actionUrl: string;
  fields: Record<string, string>;
}

export type CheckoutResponse =
  | InvoiceCheckoutResponse
  | RedirectCheckoutResponse
  | FormPostCheckoutResponse;

export const BillingService = {
  async getPublicPlans(): Promise<PublicPlansResponse> {
    const res = await axios.get<PublicPlansResponse>(`${API_URL}/billing/plans`);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const res = await axios.post<RegisterResponse>(`${API_URL}/billing/register`, payload);
    return res.data;
  },

  async getSummary(): Promise<BillingSummaryResponse> {
    const res = await axios.get<BillingSummaryResponse>(`${API_URL}/billing/summary`, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async createCheckout(payload: {
    planCode: string;
    months: number;
    provider: PaymentProviderType;
    returnUrl?: string;
    payerName?: string;
  }): Promise<CheckoutResponse> {
    const res = await axios.post<CheckoutResponse>(`${API_URL}/billing/checkout`, payload, {
      headers: getAuthHeader(),
    });
    return res.data;
  },
};
