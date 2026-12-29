import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Sliders,
  CreditCard,
  Users,
  Shield,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
  X,
  RotateCcw,
  KeyRound,
  Save,
  Layers,
} from 'lucide-react';
import {
  SuperAdminService,
  type FeatureCatalogItem,
  type SuperAdminOverview,
  type SuperAdminPlan,
  type SuperAdminTenant,
  type SuperAdminTenantDetails,
} from '../../services/superAdmin.service';
import type { FeatureKey } from '../../constants/features';

const STATUS_META: Record<string, { label: string; className: string }> = {
  ACTIVE: {
    label: 'Активна',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  TRIAL: {
    label: 'Пробний',
    className: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  },
  PAST_DUE: {
    label: 'Пільговий',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  EXPIRED: {
    label: 'Прострочена',
    className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  },
  SUSPENDED: {
    label: 'Призупинено',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  },
};

function formatDate(val: string | null | undefined): string {
  if (!val) return 'Безстроково';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('uk-UA');
}

export default function SuperAdminPanel() {
  const [activeTab, setActiveTab] = useState<'tenants' | 'plans'>('tenants');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<SuperAdminOverview | null>(null);
  const [tenants, setTenants] = useState<SuperAdminTenant[]>([]);
  const [plans, setPlans] = useState<SuperAdminPlan[]>([]);
  const [featureCatalog, setFeatureCatalog] = useState<FeatureCatalogItem[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Create tenant modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    planCode: 'business',
    status: 'TRIAL' as 'TRIAL' | 'ACTIVE',
    trialDays: 14,
    periodDays: 30,
    adminEmail: '',
    adminPassword: '',
    warehouseName: 'Основний склад',
    initialPaymentAmount: '',
    notes: '',
  });

  // Manage tenant drawer/modal
  const [selectedTenant, setSelectedTenant] = useState<SuperAdminTenantDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [savingTenant, setSavingTenant] = useState(false);
  const [extendDays, setExtendDays] = useState(30);
  const [extendEndDate, setExtendEndDate] = useState('');
  const [extendPaymentAmount, setExtendPaymentAmount] = useState('');
  const [extendComment, setExtendComment] = useState('');

  // Editable plans state
  const [planDrafts, setPlanDrafts] = useState<Record<string, SuperAdminPlan>>({});
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, tList, pData] = await Promise.all([
        SuperAdminService.getOverview(),
        SuperAdminService.listTenants(),
        SuperAdminService.listPlans(),
      ]);
      setOverview(ov);
      setTenants(tList);
      setPlans(pData.plans);
      setFeatureCatalog(pData.featureCatalog);
      const drafts: Record<string, SuperAdminPlan> = {};
      for (const p of pData.plans) {
        drafts[p.id] = { ...p, features: [...p.features], limits: { ...p.limits } };
      }
      setPlanDrafts(drafts);
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || 'Не вдалося завантажити дані SuperAdmin');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.plan.name.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'ALL' || t.effectiveStatus === statusFilter || t.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [tenants, searchQuery, statusFilter]);

  const openManageTenant = async (tenantId: string) => {
    setLoadingDetails(true);
    setExtendEndDate('');
    setExtendPaymentAmount('');
    setExtendComment('');
    try {
      const details = await SuperAdminService.getTenantDetails(tenantId);
      setSelectedTenant(details);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка завантаження даних компанії');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await SuperAdminService.provisionTenant({
        name: createForm.name,
        slug: createForm.slug || undefined,
        planCode: createForm.planCode,
        status: createForm.status,
        trialDays: createForm.status === 'TRIAL' ? Number(createForm.trialDays || 14) : undefined,
        periodDays: createForm.status === 'ACTIVE' ? Number(createForm.periodDays || 30) : undefined,
        adminEmail: createForm.adminEmail,
        adminPassword: createForm.adminPassword,
        warehouseName: createForm.warehouseName || 'Основний склад',
        initialPaymentAmount: createForm.initialPaymentAmount
          ? Number(createForm.initialPaymentAmount)
          : undefined,
        notes: createForm.notes || undefined,
      });
      setIsCreateOpen(false);
      setCreateForm({
        name: '',
        slug: '',
        planCode: 'business',
        status: 'TRIAL',
        trialDays: 14,
        periodDays: 30,
        adminEmail: '',
        adminPassword: '',
        warehouseName: 'Основний склад',
        initialPaymentAmount: '',
        notes: '',
      });
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Не вдалося створити компанію');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateTenantPatch = async (
    tenantId: string,
    patch: Parameters<typeof SuperAdminService.updateTenant>[1]
  ) => {
    setSavingTenant(true);
    try {
      const updated = await SuperAdminService.updateTenant(tenantId, patch);
      setSelectedTenant(updated);
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка оновлення компанії');
    } finally {
      setSavingTenant(false);
    }
  };

  const handleExtendSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;
    setSavingTenant(true);
    try {
      const updated = await SuperAdminService.extendSubscription(selectedTenant.id, {
        addDays: extendEndDate ? undefined : Number(extendDays || 30),
        setEndDate: extendEndDate || undefined,
        status: 'ACTIVE',
        paymentAmount: extendPaymentAmount ? Number(extendPaymentAmount) : undefined,
        paymentComment: extendComment || undefined,
      });
      setSelectedTenant(updated);
      setExtendEndDate('');
      setExtendPaymentAmount('');
      setExtendComment('');
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Не вдалося подовжити підписку');
    } finally {
      setSavingTenant(false);
    }
  };

  const handleResetPassword = async (tenantId: string, userId: string, email: string) => {
    const pwd = window.prompt(`Введіть новий пароль для ${email} (мін. 6 символів):`);
    if (!pwd) return;
    if (pwd.length < 6) {
      alert('Пароль має містити щонайменше 6 символів');
      return;
    }
    try {
      await SuperAdminService.resetTenantUserPassword(tenantId, userId, pwd);
      alert(`Пароль для ${email} успішно оновлено.`);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Не вдалося скинути пароль');
    }
  };

  const handleConfirmPayment = async (paymentId: string) => {
    if (!selectedTenant) return;
    if (!window.confirm('Підтвердити отримання оплати та автоматично подовжити підписку компанії?')) {
      return;
    }
    setSavingTenant(true);
    try {
      await SuperAdminService.confirmPayment(paymentId);
      const updated = await SuperAdminService.getTenantDetails(selectedTenant.id);
      setSelectedTenant(updated);
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Не вдалося підтвердити оплату');
    } finally {
      setSavingTenant(false);
    }
  };

  const handleSavePlan = async (planId: string) => {
    const draft = planDrafts[planId];
    if (!draft) return;
    setSavingPlanId(planId);
    try {
      await SuperAdminService.updatePlan(planId, {
        name: draft.name,
        priceMonthly: Number(draft.priceMonthly),
        features: draft.features,
        limits: draft.limits,
      });
      await loadAll();
      alert(`Тариф «${draft.name}» збережено.`);
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Не вдалося зберегти тариф');
    } finally {
      setSavingPlanId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        Завантаження панелі SuperAdmin...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center">
            <Shield className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              SuperAdmin · Керування SaaS
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Компанії-підписники, тарифні плани, підписки та матриця 11 модулів
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
          Нова компанія
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Всього компаній</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.totalTenants}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Активні
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.activeCount}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-sky-600 dark:text-sky-400 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Пробні (Trial)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.trialCount}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <Ban className="h-3.5 w-3.5" /> Призупинені
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.suspendedCount + overview.stats.pastDueCount}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Користувачі
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.totalUsers}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <CreditCard className="h-3.5 w-3.5" /> MRR (оцінка)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {overview.stats.estimatedMrr.toLocaleString('uk-UA')} ₴
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setActiveTab('tenants')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'tenants'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Building2 className="h-4 w-4" />
          Компанії ({tenants.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('plans')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'plans'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Layers className="h-4 w-4" />
          Тарифні плани ({plans.length})
        </button>
      </div>

      {/* TAB 1: TENANTS */}
      {activeTab === 'tenants' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук за назвою, slug або тарифом..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">Всі статуси</option>
              <option value="ACTIVE">Активні</option>
              <option value="TRIAL">Пробні (Trial)</option>
              <option value="PAST_DUE">Пільговий період</option>
              <option value="EXPIRED">Прострочені</option>
              <option value="SUSPENDED">Призупинені</option>
            </select>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left">Компанія</th>
                  <th className="px-4 py-3 text-left">Тариф</th>
                  <th className="px-4 py-3 text-left">Статус</th>
                  <th className="px-4 py-3 text-left">Діє до</th>
                  <th className="px-4 py-3 text-left">Використання</th>
                  <th className="px-4 py-3 text-left">Модулі</th>
                  <th className="px-4 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {filteredTenants.map((tenant) => {
                  const stMeta = STATUS_META[tenant.effectiveStatus] || STATUS_META.ACTIVE;
                  const endDateStr =
                    tenant.subscription.status === 'TRIAL'
                      ? tenant.subscription.trialEndsAt || tenant.subscription.currentPeriodEnd
                      : tenant.subscription.currentPeriodEnd;
                  const overrideCount = Object.keys(tenant.featureOverrides || {}).length;

                  return (
                    <tr
                      key={tenant.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{tenant.name}</span>
                          {tenant.isDefault && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 font-semibold">
                              ОСНОВНА
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {tenant.slug}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-100">
                          {tenant.plan.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {tenant.plan.priceMonthly.toLocaleString('uk-UA')} ₴/міс
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${stMeta.className}`}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800 dark:text-slate-100">
                          {formatDate(endDateStr)}
                        </div>
                        {tenant.subscription.daysRemaining !== null && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {tenant.subscription.daysRemaining > 0
                              ? `Залишилось: ${tenant.subscription.daysRemaining} дн.`
                              : 'Термін сплив'}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>
                          Користувачі: <strong>{tenant.usage.users}</strong>
                          {tenant.effectiveLimits.maxUsers ? ` / ${tenant.effectiveLimits.maxUsers}` : ''}
                        </div>
                        <div>
                          Склади: <strong>{tenant.usage.warehouses}</strong>
                          {tenant.effectiveLimits.maxWarehouses ? ` / ${tenant.effectiveLimits.maxWarehouses}` : ''}
                          {' · '}Товари: <strong>{tenant.usage.products}</strong>
                          {tenant.effectiveLimits.maxProducts ? ` / ${tenant.effectiveLimits.maxProducts}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {tenant.effectiveFeatures.length} / {featureCatalog.length || 11}
                        </div>
                        {overrideCount > 0 && (
                          <div className="text-[11px] text-indigo-600 dark:text-indigo-400">
                            індивідуально: {overrideCount}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openManageTenant(tenant.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:text-indigo-300 dark:hover:bg-indigo-900/60 transition-colors"
                        >
                          <Sliders className="h-3.5 w-3.5" />
                          Керувати
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredTenants.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                      Компаній не знайдено
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PLANS */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const draft = planDrafts[plan.id] || plan;
            const updateDraft = (patch: Partial<SuperAdminPlan>) => {
              setPlanDrafts((prev) => ({
                ...prev,
                [plan.id]: { ...draft, ...patch },
              }));
            };
            const togglePlanFeature = (key: FeatureKey) => {
              const exists = draft.features.includes(key);
              const nextFeatures = exists
                ? draft.features.filter((f) => f !== key)
                : [...draft.features, key];
              updateDraft({ features: nextFeatures });
            };

            return (
              <div
                key={plan.id}
                className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                        {plan.code}
                      </span>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => updateDraft({ name: e.target.value })}
                        className="block w-full mt-0.5 text-lg font-bold bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Ціна (₴ / місяць)
                    </label>
                    <input
                      type="number"
                      value={draft.priceMonthly}
                      onChange={(e) => updateDraft({ priceMonthly: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  {/* Numeric limits */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        ['maxUsers', 'Макс. користувачів'],
                        ['maxWarehouses', 'Макс. складів'],
                        ['maxOrganizations', 'Макс. юросіб'],
                        ['maxProducts', 'Макс. товарів'],
                      ] as const
                    ).map(([limitKey, label]) => (
                      <div key={limitKey}>
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                          {label}
                        </label>
                        <input
                          type="number"
                          placeholder="Безліміт"
                          value={draft.limits?.[limitKey] ?? ''}
                          onChange={(e) =>
                            updateDraft({
                              limits: {
                                ...draft.limits,
                                [limitKey]: e.target.value ? Number(e.target.value) : null,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                    ))}
                  </div>

                  {/* 11 modules matrix */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Модулі в тарифі ({draft.features.length} / {featureCatalog.length})
                    </div>
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {featureCatalog.map((item) => {
                        const checked = draft.features.includes(item.key);
                        return (
                          <label
                            key={item.key}
                            className="flex items-start gap-2 text-xs cursor-pointer py-1 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePlanFeature(item.key)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-slate-800 dark:text-slate-200">{item.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingPlanId === plan.id}
                  onClick={() => handleSavePlan(plan.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingPlanId === plan.id ? 'Збереження...' : 'Зберегти тариф'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: CREATE NEW TENANT */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-lg p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Нова компанія (автоналаштування)
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Назва компанії *
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="ТОВ Молочний Дім"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Slug (опційно)
                  </label>
                  <input
                    type="text"
                    value={createForm.slug}
                    onChange={(e) => setCreateForm({ ...createForm, slug: e.target.value })}
                    placeholder="автоматично"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Тарифний план
                  </label>
                  <select
                    value={createForm.planCode}
                    onChange={(e) => setCreateForm({ ...createForm, planCode: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.priceMonthly} ₴)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Початковий статус
                  </label>
                  <select
                    value={createForm.status}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        status: e.target.value as 'TRIAL' | 'ACTIVE',
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="TRIAL">Пробний (Trial)</option>
                    <option value="ACTIVE">Активна підписка</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {createForm.status === 'TRIAL' ? 'Днів Trial' : 'Днів підписки'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={createForm.status === 'TRIAL' ? createForm.trialDays : createForm.periodDays}
                    onChange={(e) =>
                      createForm.status === 'TRIAL'
                        ? setCreateForm({ ...createForm, trialDays: Number(e.target.value) })
                        : setCreateForm({ ...createForm, periodDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Перший адміністратор компанії
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Email адміністратора *
                    </label>
                    <input
                      type="email"
                      required
                      value={createForm.adminEmail}
                      onChange={(e) => setCreateForm({ ...createForm, adminEmail: e.target.value })}
                      placeholder="admin@company.ua"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Пароль * (мін. 6)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={createForm.adminPassword}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, adminPassword: e.target.value })
                      }
                      placeholder="Тимчасовий пароль"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Початковий склад
                  </label>
                  <input
                    type="text"
                    value={createForm.warehouseName}
                    onChange={(e) => setCreateForm({ ...createForm, warehouseName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Початкова оплата (₴, опційно)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={createForm.initialPaymentAmount}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, initialPaymentAmount: e.target.value })
                    }
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Автоматично створюються: дефолтна організація, склад, тип цін «Стандартна», основна каса, ключі блокувань/бекапів та адміністратор.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white"
                >
                  {creating ? 'Створення...' : 'Створити компанію'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE TENANT DETAILS */}
      {(selectedTenant || loadingDetails) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-6">
            {loadingDetails || !selectedTenant ? (
              <div className="py-12 text-center text-slate-500">Завантаження...</div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {selectedTenant.name}
                      </h2>
                      {selectedTenant.isDefault && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 font-semibold">
                          ОСНОВНА
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      slug: {selectedTenant.slug} · id: {selectedTenant.id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTenant(null)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Status & Plan Controls */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Статус доступу та тариф
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          Статус
                        </label>
                        <select
                          disabled={savingTenant}
                          value={selectedTenant.status}
                          onChange={(e) =>
                            handleUpdateTenantPatch(selectedTenant.id, { status: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          <option value="ACTIVE">ACTIVE (Активна)</option>
                          <option value="TRIAL">TRIAL (Пробний)</option>
                          <option value="PAST_DUE">PAST_DUE (Пільговий)</option>
                          <option value="SUSPENDED">SUSPENDED (Заблоковано)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          Тарифний план
                        </label>
                        <select
                          disabled={savingTenant}
                          value={selectedTenant.plan.code}
                          onChange={(e) =>
                            handleUpdateTenantPatch(selectedTenant.id, { planCode: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          {plans.map((p) => (
                            <option key={p.code} value={p.code}>
                              {p.name} ({p.priceMonthly} ₴)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {selectedTenant.subscription.isBlocked && (
                      <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        <AlertTriangle className="h-4 w-4" />
                        {selectedTenant.subscription.blockMessage}
                      </div>
                    )}
                  </div>

                  {/* Extend Subscription */}
                  <form
                    onSubmit={handleExtendSubscription}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                        Подовження підписки та оплата
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        Діє до: <strong>{formatDate(selectedTenant.subscription.currentPeriodEnd || selectedTenant.subscription.trialEndsAt)}</strong>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[30, 90, 180, 365].map((days) => (
                        <button
                          key={days}
                          type="button"
                          onClick={() => {
                            setExtendDays(days);
                            setExtendEndDate('');
                          }}
                          className={`px-2.5 py-1 text-xs rounded-md font-medium border transition-colors ${
                            !extendEndDate && extendDays === days
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          +{days} дн.
                        </button>
                      ))}
                      <input
                        type="date"
                        value={extendEndDate}
                        onChange={(e) => setExtendEndDate(e.target.value)}
                        className="px-2 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="Сума оплати (₴)"
                        value={extendPaymentAmount}
                        onChange={(e) => setExtendPaymentAmount(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="Коментар (напр. рахунок №12)"
                        value={extendComment}
                        onChange={(e) => setExtendComment(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingTenant}
                      className="w-full py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white"
                    >
                      Подовжити та активувати
                    </button>
                  </form>
                </div>

                {/* Feature Flags Matrix (11 modules) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Матриця підключаємих модулів ({selectedTenant.effectiveFeatures.length} / {featureCatalog.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Вмикайте або вимикайте окремі модулі точково поверх тарифного плану — зміни діють миттєво
                      </p>
                    </div>
                    {Object.keys(selectedTenant.featureOverrides || {}).length > 0 && (
                      <button
                        type="button"
                        disabled={savingTenant}
                        onClick={() => {
                          const resetPatch: Record<string, null> = {};
                          for (const k of Object.keys(selectedTenant.featureOverrides)) {
                            resetPatch[k] = null;
                          }
                          handleUpdateTenantPatch(selectedTenant.id, {
                            featureOverrides: resetPatch,
                          });
                        }}
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Скинути до тарифу
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {featureCatalog.map((item) => {
                      const isEnabled = selectedTenant.effectiveFeatures.includes(item.key);
                      const inPlan = selectedTenant.plan.features.includes(item.key);
                      const overrideVal = selectedTenant.featureOverrides?.[item.key];
                      const hasOverride = overrideVal !== undefined;

                      const toggleFeature = () => {
                        const nextVal = !isEnabled;
                        // If matching plan default, remove override (null), else set explicit boolean
                        const patchVal = nextVal === inPlan ? null : nextVal;
                        handleUpdateTenantPatch(selectedTenant.id, {
                          featureOverrides: { [item.key]: patchVal },
                        });
                      };

                      return (
                        <div
                          key={item.key}
                          className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition-colors ${
                            isEnabled
                              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 opacity-80'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                {item.name}
                              </span>
                              {hasOverride ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 font-medium">
                                  {overrideVal ? '+ вручну' : '− вимкнено'}
                                </span>
                              ) : (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                  з тарифу
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {item.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={savingTenant}
                            onClick={toggleFeature}
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                              isEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                                isEnabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Users & Payments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                      Користувачі ({selectedTenant.users.length})
                    </h4>
                    <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                      {selectedTenant.users.map((u) => (
                        <div
                          key={u.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900/40"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white truncate">
                              {u.email}
                            </div>
                            <div className="text-[11px] text-slate-500 capitalize">{u.role}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleResetPassword(selectedTenant.id, u.id, u.email)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
                          >
                            <KeyRound className="h-3 w-3" />
                            Пароль
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                      Історія оплат ({selectedTenant.payments.length})
                    </h4>
                    <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                      {selectedTenant.payments.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                          Оплат ще не зафіксовано
                        </div>
                      ) : (
                        selectedTenant.payments.map((p) => (
                          <div
                            key={p.id}
                            className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900/40"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`font-semibold ${p.status === 'PAID' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                  {p.amount.toLocaleString('uk-UA')} {p.currency}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                  {p.status}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {p.comment || p.provider}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              {p.status === 'PENDING' && (
                                <button
                                  type="button"
                                  disabled={savingTenant}
                                  onClick={() => handleConfirmPayment(p.id)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  Підтвердити
                                </button>
                              )}
                              <span className="text-[11px] text-slate-500">
                                {formatDate(p.paidAt || p.createdAt)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
