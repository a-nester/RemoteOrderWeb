import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AuthService, type LoginResponse } from "../services/auth.service";
import type { UserPermissions } from "../services/users.service";
import type { FeatureKey } from "../constants/features";

export type Role = "super_admin" | "admin" | "manager" | "client";

export interface TenantLimits {
    maxUsers?: number | null;
    maxWarehouses?: number | null;
    maxOrganizations?: number | null;
    maxProducts?: number | null;
}

export interface TenantSubscriptionInfo {
    status: string;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    daysRemaining: number | null;
    isPastDue: boolean;
    isExpiringSoon: boolean;
    isBlocked: boolean;
    blockCode: "TENANT_SUSPENDED" | "SUBSCRIPTION_EXPIRED" | null;
    blockMessage: string | null;
}

export interface TenantInfo {
    id: string;
    name: string;
    slug: string;
    status: string;
    planCode: string;
    planName: string;
    features: FeatureKey[];
    limits: TenantLimits;
    subscription?: TenantSubscriptionInfo;
}

export interface SubscriptionBlockState {
    code: string;
    message: string;
}

export type User = {
    id: number | string;
    email: string;
    role: Role;
    tenantId?: string | null;
    warehouseId?: string | null;
    counterpartyId?: string | null;
    visibleWarehouses?: string[];
    visibleTerritories?: string[];
    visiblePriceTypes?: string[];
    preferences?: any;
    permissions?: UserPermissions;
};

type AuthState = {
    user: User | null;
    tenant: TenantInfo | null;
    token: string | null;
    isAuthenticated: boolean;
    subscriptionBlock: SubscriptionBlockState | null;
    login: (email: string, password: string, tenantId?: string) => Promise<LoginResponse>;
    setSession: (token: string, user: User, tenant: TenantInfo | null) => void;
    refreshSession: () => Promise<void>;
    setSubscriptionBlocked: (block: SubscriptionBlockState | null) => void;
    logout: () => void;
    setPreferences: (prefs: any) => void;
};

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            tenant: null,
            token: null,
            isAuthenticated: false,
            subscriptionBlock: null,

            login: async (email, password, tenantId) => {
                const result = await AuthService.login(email, password, tenantId);

                if (result.success && result.user && result.token) {
                    const isBlocked =
                        result.user.role !== "super_admin" &&
                        Boolean(result.tenant?.subscription?.isBlocked);
                    set({
                        user: result.user,
                        tenant: result.tenant ?? null,
                        token: result.token,
                        isAuthenticated: true,
                        subscriptionBlock: isBlocked
                            ? {
                                  code: result.tenant?.subscription?.blockCode || "TENANT_SUSPENDED",
                                  message:
                                      result.tenant?.subscription?.blockMessage ||
                                      "Доступ організації призупинено.",
                              }
                            : null,
                    });
                }

                return result;
            },

            setSession: (token, user, tenant) => {
                const isBlocked =
                    user.role !== "super_admin" && Boolean(tenant?.subscription?.isBlocked);
                set({
                    user,
                    tenant,
                    token,
                    isAuthenticated: true,
                    subscriptionBlock: isBlocked
                        ? {
                              code: tenant?.subscription?.blockCode || "TENANT_SUSPENDED",
                              message:
                                  tenant?.subscription?.blockMessage ||
                                  "Доступ організації призупинено.",
                          }
                        : null,
                });
            },

            refreshSession: async () => {
                const { token, isAuthenticated } = get();
                if (!token || !isAuthenticated) return;

                try {
                    const data = await AuthService.getMe();
                    const isBlocked =
                        data.user?.role !== "super_admin" &&
                        Boolean(data.tenant?.subscription?.isBlocked);

                    set({
                        user: data.user,
                        tenant: data.tenant ?? null,
                        subscriptionBlock: isBlocked
                            ? {
                                  code: data.tenant?.subscription?.blockCode || "TENANT_SUSPENDED",
                                  message:
                                      data.tenant?.subscription?.blockMessage ||
                                      "Доступ організації призупинено. Перевірте статус підписки.",
                              }
                            : null,
                    });
                } catch (error: any) {
                    if (error?.response?.status === 401) {
                        set({
                            user: null,
                            tenant: null,
                            token: null,
                            isAuthenticated: false,
                            subscriptionBlock: null,
                        });
                    }
                }
            },

            setSubscriptionBlocked: (block) => {
                set({ subscriptionBlock: block });
            },

            logout: () => {
                set({
                    user: null,
                    tenant: null,
                    token: null,
                    isAuthenticated: false,
                    subscriptionBlock: null,
                });
            },

            setPreferences: (prefs) => {
                set((state) => ({
                    user: state.user ? { ...state.user, preferences: prefs } : null,
                }));
            },
        }),
        {
            name: "auth-storage",
            partialize: (state) => ({
                user: state.user,
                tenant: state.tenant,
                token: state.token,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
);
