import { useAuthStore } from '../store/auth.store';
import { ALL_FEATURES, type FeatureKey } from '../constants/features';

/**
 * Returns whether the given pluggable module (Feature Flag) is active for the current tenant.
 * - Always returns true for super_admin.
 * - Falls back to true if tenant metadata has not yet loaded (legacy session before /api/auth/me resolves).
 */
export function useFeature(feature: FeatureKey): boolean {
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);

  if (user?.role === 'super_admin') return true;
  if (!tenant || !Array.isArray(tenant.features)) return true;

  return tenant.features.includes(feature);
}

/**
 * Returns the full set of active features for the current tenant.
 */
export function useActiveFeatures(): FeatureKey[] {
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);

  if (user?.role === 'super_admin') return [...ALL_FEATURES];
  if (!tenant || !Array.isArray(tenant.features)) return [...ALL_FEATURES];
  return tenant.features;
}

export function useTenant() {
  return useAuthStore((state) => state.tenant);
}
