import axios from 'axios';
import { API_URL } from '../constants/api';
import { getAuthHeader } from './auth.service';
import type { FeatureKey } from '../constants/features';
import type { TenantLimits, TenantSubscriptionInfo } from '../store/auth.store';

export interface FeatureCatalogItem {
  key: FeatureKey;
  name: string;
  description: string;
}

export interface SuperAdminPlan {
  id: string;
  code: string;
  name: string;
  priceMonthly: number;
  currency: string;
  features: FeatureKey[];
  limits: TenantLimits;
  isActive: boolean;
}

export interface SuperAdminTenant {
  id: string;
  name: string;
  slug: string;
  status: string;
  effectiveStatus: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  plan: {
    id: string | null;
    code: string;
    name: string;
    priceMonthly: number;
    features: FeatureKey[];
    limits: TenantLimits;
  };
  featureOverrides: Record<string, boolean>;
  limitOverrides: TenantLimits;
  effectiveFeatures: FeatureKey[];
  effectiveLimits: TenantLimits;
  subscription: TenantSubscriptionInfo & {
    id: string | null;
    currentPeriodStart: string | null;
    notes: string | null;
  };
  usage: {
    users: number;
    warehouses: number;
    organizations: number;
    products: number;
    orders: number;
  };
}

export interface SuperAdminTenantDetails extends SuperAdminTenant {
  users: Array<{
    id: string;
    email: string;
    role: string;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    provider: string;
    paidAt: string | null;
    comment: string | null;
    createdAt: string;
  }>;
}

export interface SuperAdminOverview {
  stats: {
    totalTenants: number;
    activeCount: number;
    trialCount: number;
    pastDueCount: number;
    suspendedCount: number;
    totalUsers: number;
    estimatedMrr: number;
  };
  featureCatalog: FeatureCatalogItem[];
}

export interface ProvisionTenantPayload {
  name: string;
  slug?: string;
  planCode: string;
  status: 'TRIAL' | 'ACTIVE';
  trialDays?: number;
  periodDays?: number;
  adminEmail: string;
  adminPassword: string;
  organizationName?: string;
  warehouseName?: string;
  initialPaymentAmount?: number;
  notes?: string;
}

export const SuperAdminService = {
  async getOverview(): Promise<SuperAdminOverview> {
    const res = await axios.get<SuperAdminOverview>(`${API_URL}/super-admin/overview`, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async listPlans(): Promise<{ plans: SuperAdminPlan[]; featureCatalog: FeatureCatalogItem[] }> {
    const res = await axios.get(`${API_URL}/super-admin/plans`, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async updatePlan(
    planId: string,
    payload: {
      name?: string;
      priceMonthly?: number;
      features?: FeatureKey[];
      limits?: TenantLimits;
      isActive?: boolean;
    }
  ): Promise<SuperAdminPlan> {
    const res = await axios.put<SuperAdminPlan>(`${API_URL}/super-admin/plans/${planId}`, payload, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async listTenants(): Promise<SuperAdminTenant[]> {
    const res = await axios.get<SuperAdminTenant[]>(`${API_URL}/super-admin/tenants`, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async getTenantDetails(tenantId: string): Promise<SuperAdminTenantDetails> {
    const res = await axios.get<SuperAdminTenantDetails>(`${API_URL}/super-admin/tenants/${tenantId}`, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async provisionTenant(payload: ProvisionTenantPayload) {
    const res = await axios.post(`${API_URL}/super-admin/tenants`, payload, {
      headers: getAuthHeader(),
    });
    return res.data;
  },

  async updateTenant(
    tenantId: string,
    payload: {
      name?: string;
      status?: string;
      planCode?: string;
      featureOverrides?: Record<string, boolean | null>;
      limitOverrides?: Record<string, number | null>;
    }
  ): Promise<SuperAdminTenantDetails> {
    const res = await axios.patch<SuperAdminTenantDetails>(
      `${API_URL}/super-admin/tenants/${tenantId}`,
      payload,
      { headers: getAuthHeader() }
    );
    return res.data;
  },

  async extendSubscription(
    tenantId: string,
    payload: {
      addDays?: number;
      setEndDate?: string;
      status?: 'ACTIVE' | 'TRIAL';
      planCode?: string;
      paymentAmount?: number;
      paymentComment?: string;
      notes?: string;
    }
  ): Promise<SuperAdminTenantDetails> {
    const res = await axios.post<SuperAdminTenantDetails>(
      `${API_URL}/super-admin/tenants/${tenantId}/extend`,
      payload,
      { headers: getAuthHeader() }
    );
    return res.data;
  },

  async resetTenantUserPassword(tenantId: string, userId: string, newPassword: string) {
    const res = await axios.post(
      `${API_URL}/super-admin/tenants/${tenantId}/users/${userId}/reset-password`,
      { newPassword },
      { headers: getAuthHeader() }
    );
    return res.data;
  },

  async confirmPayment(paymentId: string) {
    const res = await axios.post(
      `${API_URL}/super-admin/payments/${paymentId}/confirm`,
      {},
      { headers: getAuthHeader() }
    );
    return res.data;
  },
};
