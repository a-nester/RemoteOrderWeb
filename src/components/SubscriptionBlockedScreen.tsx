import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, RefreshCw, LogOut, CreditCard } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import { BrandLogo } from './BrandLogo';

export function SubscriptionBlockedScreen() {
  const { user, tenant, subscriptionBlock, refreshSession, logout } = useAuthStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await refreshSession();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F1F5F9] dark:bg-[#0F172A] p-4">
      <div className="max-w-md w-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo variant="core" badge="CORE" size="md" />
        </div>

        <div className="mx-auto h-14 w-14 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
          <ShieldAlert className="h-7 w-7 text-red-600 dark:text-red-400" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {subscriptionBlock?.code === 'SUBSCRIPTION_EXPIRED'
              ? 'Термін підписки завершився'
              : 'Доступ організації призупинено'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {subscriptionBlock?.message ||
              'Для продовження роботи поновіть підписку або зверніться до адміністратора платформи.'}
          </p>
        </div>

        {tenant && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 text-left text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Організація:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">{tenant.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Тариф:</span>
              <span className="font-medium text-slate-800 dark:text-slate-100">{tenant.planName}</span>
            </div>
            {user?.email && (
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Користувач:</span>
                <span className="text-slate-700 dark:text-slate-200">{user.email}</span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/billing')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              Поновити підписку / Сформувати рахунок
            </button>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleRecheck}
              disabled={checking}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Перевірка...' : 'Перевірити статус'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Вийти
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
