import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import type { TenantCandidate } from '../services/auth.service';
import { Lock, Mail, Building2, ArrowLeft, ChevronRight } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [tenantChoices, setTenantChoices] = useState<TenantCandidate[] | null>(null);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const attemptLogin = async (tenantId?: string) => {
    setError('');
    setSubmitting(true);
    try {
      const result = await login(email, password, tenantId);
      if (result.success) {
        navigate('/');
        return;
      }
      if (result.requiresTenantSelection && result.tenants) {
        setTenantChoices(result.tenants);
        return;
      }
      setError(result.error || 'Невірний email або пароль');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await attemptLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F1F5F9] dark:bg-[#0F172A] py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-md w-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm p-8 space-y-7">
        <div className="flex flex-col items-center space-y-3">
          <BrandLogo variant="core" badge="CORE" size="lg" />
          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            ERP &amp; система управління дистрибуцією
          </p>
        </div>

        {tenantChoices ? (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Оберіть робочий простір
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Для <span className="font-medium">{email}</span> знайдено кілька компаній
              </p>
            </div>

            <div className="space-y-2">
              {tenantChoices.map((t) => (
                <button
                  key={t.tenantId}
                  type="button"
                  disabled={submitting}
                  onClick={() => attemptLogin(t.tenantId)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/70 hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-900/20 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center flex-shrink-0">
                      <Building2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {t.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        Роль: {t.role}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 flex-shrink-0" />
                </button>
              ))}
            </div>

            {error && (
              <div className="text-[#DC2626] dark:text-red-400 text-sm text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setTenantChoices(null);
                setError('');
              }}
              className="w-full flex items-center justify-center gap-2 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Назад до входу
            </button>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="rounded-lg shadow-sm -space-y-px">
              <div>
                <label htmlFor="email-address" className="sr-only">
                  Email address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    id="email-address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="appearance-none rounded-none relative block w-full px-3 py-2.5 pl-10 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 placeholder-slate-400 text-slate-900 dark:text-slate-100 rounded-t-lg focus:outline-none focus:ring-[#3730A3] focus:border-[#3730A3] focus:z-10 sm:text-sm"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="appearance-none rounded-none relative block w-full px-3 py-2.5 pl-10 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 placeholder-slate-400 text-slate-900 dark:text-slate-100 rounded-b-lg focus:outline-none focus:ring-[#3730A3] focus:border-[#3730A3] focus:z-10 sm:text-sm"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="text-[#DC2626] dark:text-red-400 text-sm text-center font-medium">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={submitting}
                className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-[#2E3192] hover:bg-[#3730A3] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#3730A3] transition-colors"
              >
                {submitting ? 'Вхід...' : 'Увійти'}
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 text-center">
              <Link
                to="/register"
                className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Нова компанія? Спробуйте 14 днів безкоштовно →
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
