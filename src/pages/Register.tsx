import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Mail,
  Lock,
  Phone,
  Warehouse,
  Check,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import {
  BillingService,
  type FeatureCatalogItem,
  type PublicPlan,
} from '../services/billing.service';
import { useAuthStore } from '../store/auth.store';

export default function Register() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);

  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [featureCatalog, setFeatureCatalog] = useState<FeatureCatalogItem[]>([]);
  const [trialDays, setTrialDays] = useState(14);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const [selectedPlan, setSelectedPlan] = useState('business');
  const [companyName, setCompanyName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [warehouseName, setWarehouseName] = useState('Основний склад');
  const [phone, setPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    BillingService.getPublicPlans()
      .then((data) => {
        setPlans(data.plans);
        setFeatureCatalog(data.featureCatalog);
        setTrialDays(data.trialDays || 14);
        if (data.plans.length > 0 && !data.plans.some((p) => p.code === 'business')) {
          setSelectedPlan(data.plans[0].code);
        }
      })
      .catch(() => {
        // Allow registration even if plans list fails temporarily
      })
      .finally(() => setLoadingPlans(false));
  }, []);

  const featureNameMap = new Map(featureCatalog.map((f) => [f.key, f.name]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (adminPassword.length < 6) {
      setError('Пароль має містити щонайменше 6 символів');
      return;
    }
    if (adminPassword !== confirmPassword) {
      setError('Паролі не співпадають');
      return;
    }

    setSubmitting(true);
    try {
      const result = await BillingService.register({
        companyName: companyName.trim(),
        adminEmail: adminEmail.trim(),
        adminPassword,
        planCode: selectedPlan,
        warehouseName: warehouseName.trim() || 'Основний склад',
        phone: phone.trim() || undefined,
      });
      setSession(result.token, result.user, result.tenant);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || 'Помилка реєстрації компанії');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#0F172A] py-8 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo variant="core" badge="CORE" size="md" />
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Вже маєте акаунт? Увійти
          </Link>
        </div>

        {/* Hero banner */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
            <Sparkles className="h-4 w-4" />
            {trialDays} днів безкоштовного тестування · без прив'язки картки
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2">
            Створіть робочий простір компанії в RemoteOrder
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Оберіть тарифний план для старту. Після реєстрації ми автоматично створимо вашу організацію, склад, касу та базовий прайс.
          </p>

          {/* Plan Selection Cards */}
          {!loadingPlans && plans.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              {plans.map((plan) => {
                const isSelected = selectedPlan === plan.code;
                return (
                  <button
                    key={plan.code}
                    type="button"
                    onClick={() => setSelectedPlan(plan.code)}
                    className={`text-left p-4 rounded-xl border-2 transition-all flex flex-col justify-between space-y-3 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:border-indigo-300'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold text-slate-900 dark:text-white">
                          {plan.name}
                        </span>
                        {isSelected && (
                          <span className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-xl font-extrabold text-indigo-700 dark:text-indigo-400">
                        {plan.priceMonthly.toLocaleString('uk-UA')} ₴
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          {' '}/ міс після Trial
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                        <div>
                          Користувачі:{' '}
                          <strong>{plan.limits?.maxUsers ?? 'Безліміт'}</strong> · Склади:{' '}
                          <strong>{plan.limits?.maxWarehouses ?? 'Безліміт'}</strong>
                        </div>
                        <div>
                          Товари: <strong>{plan.limits?.maxProducts ?? 'Безліміт'}</strong> ·
                          Модулів: <strong>{plan.features.length} / 11</strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 flex flex-wrap gap-1">
                      {plan.features.slice(0, 4).map((f) => (
                        <span
                          key={f}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        >
                          {featureNameMap.get(f) || f}
                        </span>
                      ))}
                      {plan.features.length > 4 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-medium">
                          +{plan.features.length - 4} ще
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-700 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Назва компанії / ФОП *
                </label>
                <div className="relative">
                  <Building2 className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Напр. ТОВ Світанок Дистрибуція"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email адміністратора *
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="director@company.ua"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Пароль * (мін. 6 символів)
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Введіть пароль"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Підтвердження паролю *
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Повторіть пароль"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Назва основного складу
                </label>
                <div className="relative">
                  <Warehouse className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={warehouseName}
                    onChange={(e) => setWarehouseName(e.target.value)}
                    placeholder="Основний склад"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Контактний телефон (опційно)
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+380 ..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Натискаючи кнопку, ви отримуєте ізольований простір із {trialDays}-денним пробним періодом.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-sm font-semibold rounded-xl bg-[#2E3192] hover:bg-[#3730A3] disabled:opacity-60 text-white transition-colors whitespace-nowrap"
              >
                {submitting ? 'Створення простору...' : `Почати ${trialDays} днів безкоштовно`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
