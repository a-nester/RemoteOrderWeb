import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import CollectionPlanner from "./Admin/CollectionPlanner/CollectionPlanner";
import { useAuthStore } from "../store/auth.store";
import { UsersService } from "../services/users.service";
import type { User } from "../services/users.service";
import { useFeature, useTenant } from "../hooks/useFeature";
import { Users, ShieldCheck, Package, FileText, ShoppingCart, UserCheck } from "lucide-react";

export default function Dashboard() {
  const loggedUser = useAuthStore((state) => state.user);
  const tenant = useTenant();
  const hasCollectionPlanner = useFeature("collection_planner");
  const navigate = useNavigate();
  const [managers, setManagers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const isAdmin = loggedUser?.role === "admin" || loggedUser?.role === "super_admin";

  useEffect(() => {
    if (isAdmin && hasCollectionPlanner) {
      UsersService.getUsers()
        .then((users) => {
          const mgrList = users.filter((u) => u.role === "manager");
          setManagers(mgrList);
        })
        .catch(console.error);
    }
  }, [isAdmin, hasCollectionPlanner]);

  const activeUserId = isAdmin
    ? (selectedUserId || (loggedUser?.id ? String(loggedUser.id) : undefined))
    : (loggedUser?.id ? String(loggedUser.id) : undefined);

  if (!hasCollectionPlanner) {
    return (
      <Layout title="Головна">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              {tenant?.name || "RemoteOrder CRM"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Тарифний план: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{tenant?.planName || "Стандарт"}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="p-5 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-indigo-500 transition-colors text-left space-y-2"
            >
              <ShoppingCart className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <div className="font-semibold text-gray-900 dark:text-white">Замовлення</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Керування замовленнями клієнтів</div>
            </button>
            <button
              type="button"
              onClick={() => navigate("/realizations")}
              className="p-5 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-indigo-500 transition-colors text-left space-y-2"
            >
              <FileText className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <div className="font-semibold text-gray-900 dark:text-white">Реалізації</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Видаткові накладні та відвантаження</div>
            </button>
            <button
              type="button"
              onClick={() => navigate("/products")}
              className="p-5 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-indigo-500 transition-colors text-left space-y-2"
            >
              <Package className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              <div className="font-semibold text-gray-900 dark:text-white">Товари</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Номенклатура та базові ціни</div>
            </button>
            <button
              type="button"
              onClick={() => navigate("/counterparties")}
              className="p-5 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:border-indigo-500 transition-colors text-left space-y-2"
            >
              <UserCheck className="h-6 w-6 text-sky-600 dark:text-sky-400" />
              <div className="font-semibold text-gray-900 dark:text-white">Контрагенти</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Покупці та постачальники</div>
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard">
      <div className="space-y-4">
        {/* Admin Dropdown Switcher */}
        {isAdmin && (
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-gray-800 dark:text-white font-semibold text-sm">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Панель перемикання планувальників (Адміністратор)</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gray-500" />
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                Обрати планувальник:
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">Власний планувальник (Адміністратор)</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    Менеджер: {m.email}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Dashboard View - Collection Planner with per-user schedule memory */}
        <div className="h-[calc(100vh-11rem)]">
          <CollectionPlanner targetUserId={activeUserId} />
        </div>
      </div>
    </Layout>
  );
}
