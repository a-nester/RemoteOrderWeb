import { Lock, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFeature, useTenant } from '../hooks/useFeature';
import { FEATURE_CATALOG, type FeatureKey } from '../constants/features';

interface FeatureGuardProps {
  feature: FeatureKey;
  children: React.ReactNode;
}

export function FeatureGuard({ feature, children }: FeatureGuardProps) {
  const isEnabled = useFeature(feature);
  const tenant = useTenant();
  const navigate = useNavigate();

  if (isEnabled) {
    return <>{children}</>;
  }

  const meta = FEATURE_CATALOG[feature];

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
          <Lock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Модуль «{meta?.name || feature}» не підключено
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {meta?.description}
        </p>
        {tenant?.planName && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ваш поточний тариф: <span className="font-semibold">{tenant.planName}</span>. Щоб активувати цей модуль, змініть тариф або зверніться до підтримки.
          </p>
        )}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Повернутися на головну
          </button>
        </div>
      </div>
    </div>
  );
}
