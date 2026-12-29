import { AlertTriangle, Clock } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';

export function SubscriptionBanner() {
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);

  if (!tenant || user?.role === 'super_admin') return null;

  const sub = tenant.subscription;
  if (!sub || sub.isBlocked) return null;

  if (sub.isPastDue) {
    return (
      <div className="bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-800 px-4 py-2.5 text-sm text-red-800 dark:text-red-200 flex items-center gap-2 print:hidden">
        <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-600 dark:text-red-400" />
        <span>
          <strong>Термін підписки сплив.</strong> Діє пільговий період. Поновіть оплату тарифу «{tenant.planName}», щоб уникнути призупинення доступу.
        </span>
      </div>
    );
  }

  if (sub.isExpiringSoon && sub.daysRemaining !== null) {
    const label = sub.status === 'TRIAL' ? 'пробного періоду' : 'підписки';
    const dayWord =
      sub.daysRemaining === 1 ? 'день' : sub.daysRemaining >= 2 && sub.daysRemaining <= 4 ? 'дні' : 'днів';

    return (
      <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2 print:hidden">
        <Clock className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          До завершення {label} ({tenant.planName}) залишилось <strong>{sub.daysRemaining} {dayWord}</strong>.
        </span>
      </div>
    );
  }

  return null;
}
