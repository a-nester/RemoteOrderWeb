import axios from 'axios';
import { API_URL } from '../constants/api';
import type { TenantInfo, User } from '../store/auth.store';

export interface TenantCandidate {
    tenantId: string;
    name: string;
    slug: string;
    status: string;
    role: string;
}

export interface LoginResponse {
    success: boolean;
    token?: string;
    user?: User;
    tenant?: TenantInfo | null;
    requiresTenantSelection?: boolean;
    tenants?: TenantCandidate[];
    code?: string;
    error?: string;
}

export interface MeResponse {
    user: User;
    tenant: TenantInfo | null;
}

export const getAuthHeader = () => {
    const raw = localStorage.getItem('auth-storage');
    if (!raw) return {};
    try {
        const parsed = JSON.parse(raw);
        const token = parsed?.state?.token;
        return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
        return {};
    }
};

export const AuthService = {
    async login(email: string, password: string, tenantId?: string): Promise<LoginResponse> {
        try {
            const payload: Record<string, string> = { email, password };
            if (tenantId) payload.tenantId = tenantId;

            const response = await axios.post(`${API_URL}/auth/login`, payload);

            if (response.data.requiresTenantSelection && Array.isArray(response.data.tenants)) {
                return {
                    success: false,
                    requiresTenantSelection: true,
                    tenants: response.data.tenants,
                };
            }

            if (response.data.token) {
                return {
                    success: true,
                    token: response.data.token,
                    user: response.data.user,
                    tenant: response.data.tenant ?? null,
                };
            }
            return { success: false, error: 'No token received' };
        } catch (error: any) {
            console.error('Login error', error);
            return {
                success: false,
                code: error.response?.data?.code,
                error: error.response?.data?.error || error.message,
            };
        }
    },

    async getMe(): Promise<MeResponse> {
        const response = await axios.get<MeResponse>(`${API_URL}/auth/me`, {
            headers: getAuthHeader(),
        });
        return response.data;
    },

    async updatePreferences(preferences: any): Promise<boolean> {
        try {
            await axios.put(
                `${API_URL}/admin/users/me/preferences`,
                { preferences },
                { headers: getAuthHeader() }
            );
            return true;
        } catch (error) {
            console.error('Failed to update preferences', error);
            return false;
        }
    },
};
