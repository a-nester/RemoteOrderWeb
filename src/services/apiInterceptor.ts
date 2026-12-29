import axios from 'axios';
import { useAuthStore } from '../store/auth.store';

let installed = false;

export function setupApiInterceptors() {
    if (installed) return;
    installed = true;

    axios.interceptors.response.use(
        (response) => response,
        (error) => {
            const status = error?.response?.status;
            const data = error?.response?.data;

            if (
                status === 402 &&
                (data?.code === 'TENANT_SUSPENDED' || data?.code === 'SUBSCRIPTION_EXPIRED')
            ) {
                const state = useAuthStore.getState();
                if (state.isAuthenticated && state.user?.role !== 'super_admin') {
                    state.setSubscriptionBlocked({
                        code: data.code,
                        message:
                            data.error ||
                            'Доступ організації призупинено. Перевірте статус підписки.',
                    });
                }
            }

            return Promise.reject(error);
        }
    );
}
