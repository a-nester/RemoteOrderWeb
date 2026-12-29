import { useEffect, useState } from 'react';
import {
  CreditCard,
  FileText,
  CheckCircle2,
  Clock,
  Lock,
  Printer,
  X,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import {
  BillingService,
  type BillingSummaryResponse,
  type InvoiceCheckoutResponse,
  type PaymentProviderType,
} from '../../services/billing.service';
import { useAuthStore } from '../../store/auth.store';

const PERIOD_OPTIONS = [
  { months: 1, label: '1 місяць', badge: '' },
  { months: 3, label: '3 місяці', badge: '' },
  { months: 6, label: '6 місяців', badge: '' },
  { months: 12, label: '12 місяців', badge: '−10%' },
];

function formatDate(val: string | null | undefined): string {
  if (!val) return 'Безстроково';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('uk-UA');
}

function submitPostForm(actionUrl: string, fields: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

export default function BillingPage() {
  const refreshSession = useAuthStore((state) => state.refreshSession);
  const [summary, setSummary] = useState<BillingSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPlanCode, setSelectedPlanCode] = useState('business');
  const [selectedMonths, setSelectedMonths] = useState(1);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderType>('INVOICE');
  const [payerName, setPayerName] = useState('');
  const [creatingPayment, setCreatingPayment] = useState(false);

  const [activeInvoice, setActiveInvoice] = useState<InvoiceCheckoutResponse['invoice'] | null>(null);
  const [copiedIban, setCopiedIban] = useState(false);

  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await BillingService.getSummary();
      setSummary(data);
      setSelectedPlanCode(data.tenant.planCode || 'business');
      setPayerName((prev) => prev || data.tenant.name);
      await refreshSession();
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || 'Не вдалося завантажити дані підписки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400">
        Завантаження даних підписки...
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="max-w-3xl mx-auto p-6 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300">
        {error || 'Дані підписки недоступні'}
      </div>
    );
  }

  const chosenPlan = summary.plans.find((p) => p.code === selectedPlanCode) || summary.plans[0];
  const rawTotal = (chosenPlan?.priceMonthly || 0) * selectedMonths;
  const finalAmount = selectedMonths >= 12 ? Math.round(rawTotal * 0.9 * 100) / 100 : rawTotal;

  const handleCheckout = async () => {
    if (!chosenPlan) return;
    setCreatingPayment(true);
    try {
      const res = await BillingService.createCheckout({
        planCode: chosenPlan.code,
        months: selectedMonths,
        provider: selectedProvider,
        payerName: payerName.trim() || summary.tenant.name,
        returnUrl: `${window.location.origin}/billing`,
      });

      if (res.mode === 'INVOICE') {
        setActiveInvoice(res.invoice);
        await loadSummary();
      } else if (res.mode === 'REDIRECT' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else if (res.mode === 'FORM_POST') {
        submitPostForm(res.actionUrl, res.fields);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || err.message || 'Не вдалося сформувати платіж');
    } finally {
      setCreatingPayment(false);
    }
  };

  const handleCopyIban = () => {
    if (!activeInvoice?.supplier.iban) return;
    navigator.clipboard.writeText(activeInvoice.supplier.iban);
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2000);
  };

  const sub = summary.tenant.subscription;
  const endDateStr = sub?.status === 'TRIAL' ? sub.trialEndsAt || sub.currentPeriodEnd : sub?.currentPeriodEnd;

  const usageRows = [
    { label: 'Користувачі', current: summary.usage.users, limit: summary.tenant.limits.maxUsers },
    { label: 'Склади', current: summary.usage.warehouses, limit: summary.tenant.limits.maxWarehouses },
    { label: 'Юрособи / ФОП', current: summary.usage.organizations, limit: summary.tenant.limits.maxOrganizations },
    { label: 'Товари', current: summary.usage.products, limit: summary.tenant.limits.maxProducts },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header & Current Status */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Підписка та оплата · {summary.tenant.name}
            </h1>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                sub?.isBlocked
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                  : sub?.isPastDue
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                    : sub?.status === 'TRIAL'
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
              }`}
            >
              {sub?.status || summary.tenant.status}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Поточний тариф: <strong className="text-slate-800 dark:text-slate-100">{summary.tenant.planName}</strong> · Діє до:{' '}
            <strong className="text-slate-800 dark:text-slate-100">{formatDate(endDateStr)}</strong>
            {sub?.daysRemaining !== null && sub?.daysRemaining !== undefined && sub.daysRemaining > 0 && (
              <span> (залишилось {sub.daysRemaining} дн.)</span>
            )}
          </p>
        </div>

        {sub?.isBlocked && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Сформуйте рахунок або оплатіть онлайн нижче для відновлення доступу</span>
          </div>
        )}
      </div>

      {/* Usage vs Limits */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {usageRows.map((row) => {
          const pct = row.limit ? Math.min(100, Math.round((row.current / row.limit) * 100)) : 0;
          const isNear = row.limit ? pct >= 85 : false;
          return (
            <div
              key={row.label}
              className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{row.label}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">
                {row.current}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {row.limit ?? '∞'}
                </span>
              </div>
              {row.limit ? (
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isNear ? 'bg-amber-500' : 'bg-indigo-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              ) : (
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400">Безліміт</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Renewal / Upgrade & Payment */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-5 print:hidden">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Подовження підписки або зміна тарифу
          </h2>
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {summary.plans.map((plan) => {
            const active = selectedPlanCode === plan.code;
            return (
              <button
                key={plan.code}
                type="button"
                onClick={() => setSelectedPlanCode(plan.code)}
                className={`p-4 rounded-xl border-2 text-left transition-all space-y-1.5 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">{plan.name}</span>
                  {plan.code === summary.tenant.planCode && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold">
                      ПОТОЧНИЙ
                    </span>
                  )}
                </div>
                <div className="text-lg font-extrabold text-indigo-700 dark:text-indigo-400">
                  {plan.priceMonthly.toLocaleString('uk-UA')} ₴ / міс
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Модулів: {plan.features.length} / {summary.featureCatalog.length} · Користувачі:{' '}
                  {plan.limits?.maxUsers ?? '∞'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Period & Payer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Період оплати
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.months}
                  type="button"
                  onClick={() => setSelectedMonths(opt.months)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    selectedMonths === opt.months
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {opt.label}
                  {opt.badge && <span className="ml-1 text-[10px] opacity-90">{opt.badge}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Платник (назва компанії / ФОП для рахунку)
            </label>
            <input
              type="text"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              placeholder={summary.tenant.name}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Payment Method */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Спосіб оплати
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(Object.keys(summary.providers) as PaymentProviderType[]).map((key) => {
              const prov = summary.providers[key];
              const isSelected = selectedProvider === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!prov.enabled}
                  onClick={() => setSelectedProvider(key)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    !prov.enabled
                      ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30'
                      : isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {prov.name}
                    </span>
                    {!prov.enabled && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        Очікує ключі
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {prov.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary & CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">До сплати</div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {finalAmount.toLocaleString('uk-UA')} {chosenPlan?.currency || 'UAH'}
            </div>
            {selectedMonths >= 12 && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400">
                Застосовано річну знижку 10%
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={creatingPayment}
            onClick={handleCheckout}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors"
          >
            {selectedProvider === 'INVOICE' ? (
              <FileText className="h-4 w-4" />
            ) : (
              <CreditCard className="h-4 w-4" />
            )}
            {creatingPayment
              ? 'Формування...'
              : selectedProvider === 'INVOICE'
                ? 'Сформувати рахунок ФОП / ТОВ'
                : `Оплатити через ${summary.providers[selectedProvider].name}`}
          </button>
        </div>
      </div>

      {/* Active Modules Overview */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-3 print:hidden">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Підключені модулі ({summary.tenant.features.length} / {summary.featureCatalog.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {summary.featureCatalog.map((item) => {
            const enabled = summary.tenant.features.includes(item.key);
            return (
              <div
                key={item.key}
                className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                  enabled
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-700 opacity-65'
                }`}
              >
                {enabled ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment History */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-3 print:hidden">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Історія рахунків та оплат</h2>
        {summary.payments.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 py-4">
            Історія платежів порожня
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
              <thead className="text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2 text-left">Дата</th>
                  <th className="py-2 text-left">Призначення</th>
                  <th className="py-2 text-left">Спосіб</th>
                  <th className="py-2 text-left">Статус</th>
                  <th className="py-2 text-right">Сума</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {summary.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {formatDate(p.paidAt || p.createdAt)}
                    </td>
                    <td className="py-2.5 text-xs text-slate-800 dark:text-slate-200">
                      {p.description}
                    </td>
                    <td className="py-2.5 text-xs font-mono text-slate-500">{p.provider}</td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          p.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                      >
                        {p.status === 'PAID' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {p.status === 'PAID' ? 'Оплачено' : 'Очікує оплати'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                      {p.amount.toLocaleString('uk-UA')} {p.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0">
          <div className="bg-white dark:bg-slate-800 print:dark:bg-white print:text-black rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 print:border-0 w-full max-w-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between print:hidden">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Рахунок на оплату № {activeInvoice.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-800 dark:text-slate-100 print:text-black">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                <div className="text-lg font-bold">
                  Рахунок на оплату № {activeInvoice.invoiceNumber}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  від {formatDate(activeInvoice.date)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <div className="font-bold uppercase text-slate-500">Отримувач</div>
                  <div className="font-semibold">{activeInvoice.supplier.name}</div>
                  <div>ЄДРПОУ / ІПН: {activeInvoice.supplier.edrpou}</div>
                  <div className="flex items-center gap-1.5">
                    <span>IBAN: <strong className="font-mono">{activeInvoice.supplier.iban}</strong></span>
                    <button
                      type="button"
                      onClick={handleCopyIban}
                      className="text-indigo-600 hover:text-indigo-800 print:hidden"
                      title="Скопіювати IBAN"
                    >
                      {copiedIban ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <div>Банк: {activeInvoice.supplier.bank}</div>
                  <div className="text-slate-500">{activeInvoice.supplier.taxStatus}</div>
                </div>

                <div className="space-y-1">
                  <div className="font-bold uppercase text-slate-500">Платник</div>
                  <div className="font-semibold">{activeInvoice.payerName}</div>
                  <div className="pt-2 font-bold uppercase text-slate-500">Призначення платежу</div>
                  <div className="p-2 rounded bg-slate-50 dark:bg-slate-900/60 print:bg-gray-50 border border-slate-200 dark:border-slate-700">
                    {activeInvoice.purpose}
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300 dark:border-slate-600 text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700 print:bg-gray-100">
                    <th className="border border-slate-300 dark:border-slate-600 p-2 text-left">Послуга</th>
                    <th className="border border-slate-300 dark:border-slate-600 p-2 text-center">Період</th>
                    <th className="border border-slate-300 dark:border-slate-600 p-2 text-right">Сума</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 dark:border-slate-600 p-2">
                      Доступ до хмарної CRM-системи RemoteOrder — тариф «{activeInvoice.planName}»
                    </td>
                    <td className="border border-slate-300 dark:border-slate-600 p-2 text-center">
                      {activeInvoice.months} міс.
                    </td>
                    <td className="border border-slate-300 dark:border-slate-600 p-2 text-right font-bold">
                      {activeInvoice.amount.toLocaleString('uk-UA')} {activeInvoice.currency}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="text-right text-base font-bold">
                Всього до сплати: {activeInvoice.amount.toLocaleString('uk-UA')} {activeInvoice.currency}
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Після зарахування коштів підписка буде автоматично активована. Обов'язково вкажіть номер рахунку ({activeInvoice.invoiceNumber}) у призначенні платежу.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <Printer className="h-4 w-4" />
                Друк / Зберегти PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200"
              >
                Закрити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
