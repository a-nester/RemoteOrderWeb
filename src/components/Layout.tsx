import { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import {
  LogOut,
  LayoutDashboard,
  Package,
  User,
  FileText,
  Settings,
  ChevronDown,
  ChevronRight,
  Archive,
  Store,
  Menu,
  X,
  Wallet,
  Terminal,
  Shield,
} from "lucide-react";
import { clsx } from "clsx";
import { useTranslation } from "react-i18next";
import { BrandLogo } from "./BrandLogo";
import { useFeature, useTenant } from "../hooks/useFeature";
import { SubscriptionBanner } from "./SubscriptionBanner";

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function Layout({ children, title }: LayoutProps) {
  const { user, logout } = useAuthStore();
  const tenant = useTenant();
  const hasClientPricing = useFeature("client_pricing");
  const hasFinance = useFeature("finance");
  const hasRouteSheets = useFeature("route_sheets");
  const hasInventoryAdvanced = useFeature("inventory_advanced");
  const hasTelegramBackups = useFeature("telegram_backups");
  const isAdminUser = user?.role === "admin" || user?.role === "super_admin";
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [isPriceEditorOpen, setIsPriceEditorOpen] = useState(
    location.pathname.startsWith("/price-documents") ||
      location.pathname.startsWith("/price-types"),
  );
  const [isReportsOpen, setIsReportsOpen] = useState(
    location.pathname.startsWith("/reports"),
  );
  const [isOrganizationOpen, setIsOrganizationOpen] = useState(
    location.pathname.startsWith("/organization-settings"),
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isFinanceOpen, setIsFinanceOpen] = useState(
    location.pathname.startsWith("/finance"),
  );
  const [isDocumentsOpen, setIsDocumentsOpen] = useState(
    location.pathname.startsWith("/orders") ||
      location.pathname.startsWith("/realizations") ||
      location.pathname.startsWith("/goods-receipts") ||
      location.pathname.startsWith("/goods-receipts") ||
      location.pathname.startsWith("/supplier-returns") ||
      location.pathname.startsWith("/buyer-returns"),
  );
  const [isServiceOpen, setIsServiceOpen] = useState(
    location.pathname.startsWith("/service"),
  );

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const hasAccess = (group: string, item?: string) => {
    if (!user) return false;
    if (user.role === "admin" || user.role === "super_admin") return true;
    if (!user.permissions) return false;
    const groupPerms = (user.permissions as any)[group];
    if (!groupPerms) return false;

    if (item) {
      return !!groupPerms[item];
    }

    return Object.values(groupPerms).some((val) => val === true);
  };

  const togglePriceEditor = () => setIsPriceEditorOpen(!isPriceEditorOpen);
  const toggleReports = () => setIsReportsOpen(!isReportsOpen);
  const toggleOrganization = () => setIsOrganizationOpen(!isOrganizationOpen);
  const toggleArchive = () => setIsArchiveOpen(!isArchiveOpen);
  const toggleFinance = () => setIsFinanceOpen(!isFinanceOpen);
  const toggleDocuments = () => setIsDocumentsOpen(!isDocumentsOpen);
  const toggleService = () => setIsServiceOpen(!isServiceOpen);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex transition-colors duration-200">
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={clsx(
          "fixed inset-y-0 left-0 w-64 bg-white dark:bg-[#1E293B] shadow-lg border-r border-slate-200 dark:border-slate-700 transform transition-transform duration-300 ease-in-out z-40 print:hidden flex flex-col h-full",
          isSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0",
        )}
      >
        <div className="flex-none flex items-center justify-between px-4 h-16 border-b border-slate-200 dark:border-slate-700">
          <BrandLogo variant="core" badge="CORE" size="md" />
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400"
          >
            <X size={24} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto overflow-x-hidden mt-6 px-4 space-y-2 pb-4">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              clsx(
                "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
              )
            }
          >
            <LayoutDashboard className="mr-3 h-5 w-5" />
            {t("menu.dashboard")}
          </NavLink>

          <NavLink
            to="/products"
            className={({ isActive }) =>
              clsx(
                "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
              )
            }
          >
            <Package className="mr-3 h-5 w-5" />
            {t("menu.products")}
          </NavLink>

          {/* Price Editor Group */}
          {hasAccess("priceEditor") && (
            <div>
              <button
                onClick={togglePriceEditor}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <FileText className="mr-3 h-5 w-5" />
                  {t("menu.priceEditor")}
                </div>
                {isPriceEditorOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isPriceEditorOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {hasAccess("priceEditor", "priceSettings") && (
                    <NavLink
                      to="/price-documents"
                      end
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>{" "}
                      {/* Indent placeholder */}
                      {t("menu.priceSettings")}
                    </NavLink>
                  )}
                  {hasClientPricing && hasAccess("priceEditor", "priceSettings") && (
                    <NavLink
                      to="/price-documents/client-prices"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Установка цін клієнтів
                    </NavLink>
                  )}

                  {/* Price Types - Assuming route /price-types exists or will exist */}
                  {hasAccess("priceEditor", "priceTypes") && (
                    <NavLink
                      to="/price-types" // TODO: Create this route if not exists
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      {t("menu.priceTypes")}
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reports Group */}
          {hasAccess("reports") && (
            <div>
              <button
                onClick={toggleReports}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <Archive className="mr-3 h-5 w-5" />
                  Звіти
                </div>
                {isReportsOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isReportsOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {hasAccess("reports", "stockBalances") && (
                    <NavLink
                      to="/reports/stock-balances"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Залишки на складах
                    </NavLink>
                  )}

                  {hasAccess("reports", "inventory") && (
                    <NavLink
                      to="/reports/inventory"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Відомість по товарах
                    </NavLink>
                  )}

                  {hasAccess("reports", "sales") && (
                    <NavLink
                      to="/reports/sales"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Продажі
                    </NavLink>
                  )}

                  {hasFinance && hasAccess("reports", "reconciliation") && (
                    <NavLink
                      to="/reports/reconciliation"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Акт звірки
                    </NavLink>
                  )}

                  {hasFinance && hasAccess("reports", "cashflow") && (
                    <NavLink
                      to="/reports/cashflow"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Рух коштів
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Finance Group */}
          {hasFinance && hasAccess("finance") && (
            <div>
              <button
                onClick={toggleFinance}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <Wallet className="mr-3 h-5 w-5" />
                  Фінанси
                </div>
                {isFinanceOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isFinanceOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {hasAccess("finance", "transactions") && (
                    <NavLink
                      to="/finance/transactions"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Каса
                    </NavLink>
                  )}
                  {hasAccess("finance", "cashboxes") && (
                    <NavLink
                      to="/finance/cashboxes"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Налаштування каси
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}

          <NavLink
            to="/counterparties"
            className={({ isActive }) =>
              clsx(
                "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
              )
            }
          >
            <User className="mr-3 h-5 w-5" />
            {t("menu.counterparties", "Counterparties")}
          </NavLink>
          {/* Documents Group */}
          {hasAccess("documents") && (
            <div>
              <button
                onClick={toggleDocuments}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <FileText className="mr-3 h-5 w-5" />
                  Документи
                </div>
                {isDocumentsOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isDocumentsOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {hasAccess("documents", "orders") && (
                    <NavLink
                      to="/orders"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      {t("menu.orders")}
                    </NavLink>
                  )}

                  {hasAccess("documents", "realizations") && (
                    <NavLink
                      to="/realizations"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      {t("menu.realizations", "Realizations")}
                    </NavLink>
                  )}

                  {hasRouteSheets && (hasAccess("documents", "routeSheets") || hasAccess("documents", "realizations")) && (
                    <NavLink
                      to="/route-sheets"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Маршрутні листи
                    </NavLink>
                  )}

                  {hasAccess("documents", "goodsReceipts") && (
                    <NavLink
                      to="/goods-receipt"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      {t("menu.goodsReceipt", "Goods Receipt")}
                    </NavLink>
                  )}

                  {hasAccess("documents", "buyerReturns") && (
                    <NavLink
                      to="/buyer-returns"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Повернення від покупця
                    </NavLink>
                  )}

                  {hasInventoryAdvanced && hasAccess("documents", "supplierReturns") && (
                    <NavLink
                      to="/supplier-returns"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Повернення постачальнику
                    </NavLink>
                  )}

                  {hasInventoryAdvanced && (
                    <NavLink
                      to="/inventory-count"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Інвентаризація склада
                    </NavLink>
                  )}

                  {hasInventoryAdvanced && (
                    <NavLink
                      to="/stock-transfers"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Переміщення товарів
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}

          {isAdminUser && (
            <div>
              <button
                onClick={toggleArchive}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <Archive className="mr-3 h-5 w-5" />
                  {t("menu.archive", "Archive")}
                </div>
                {isArchiveOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isArchiveOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  <NavLink
                    to="/orders/archive"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Всі Замовлення
                  </NavLink>
                  <NavLink
                    to="/realizations/archive"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Видалені реалізації
                  </NavLink>
                </div>
              )}
            </div>
          )}

          <NavLink
            to="/settings"
            className={({ isActive }) =>
              clsx(
                "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
              )
            }
          >
            <Settings className="mr-3 h-5 w-5" />
            {t("menu.settings")}
          </NavLink>

          {user?.role === "super_admin" && (
            <NavLink
              to="/super-admin"
              className={({ isActive }) =>
                clsx(
                  "flex items-center px-4 py-2 text-sm font-semibold rounded-md transition-colors",
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50",
                )
              }
            >
              <Shield className="mr-3 h-5 w-5" />
              SuperAdmin · SaaS
            </NavLink>
          )}

          {isAdminUser && (
            <div>
              <button
                onClick={toggleOrganization}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <Store className="mr-3 h-5 w-5" />
                  {t("menu.organizationSettings", "Organization")}
                </div>
                {isOrganizationOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isOrganizationOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  <NavLink
                    to="/organization-settings/main"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Основні
                  </NavLink>
                  <NavLink
                    to="/organization-settings/users"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Користувачі
                  </NavLink>
                  <NavLink
                    to="/billing"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Підписка та оплата
                  </NavLink>
                </div>
              )}
            </div>
          )}

          {isAdminUser && (
            <div>
              <button
                onClick={toggleService}
                className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
              >
                <div className="flex items-center">
                  <Terminal className="mr-3 h-5 w-5" />
                  Сервіс
                </div>
                {isServiceOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {isServiceOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {hasInventoryAdvanced && (
                    <NavLink
                      to="/service/repost-documents"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Перепроведення документів
                    </NavLink>
                  )}
                  {hasTelegramBackups && (
                    <NavLink
                      to="/admin/backups"
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                        )
                      }
                    >
                      <span className="w-5 mr-3"></span>
                      Резервне копіювання
                    </NavLink>
                  )}
                  <NavLink
                    to="/service/sessions"
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white",
                      )
                    }
                  >
                    <span className="w-5 mr-3"></span>
                    Моніторинг сесій входу
                  </NavLink>
                </div>
              )}
            </div>
          )}
        </nav>
        <div className="bg-white dark:bg-[#1E293B] p-4 border-t border-slate-200 dark:border-slate-700">
          {tenant && (
            <div className="mb-3 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {tenant.name}
              </p>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 truncate">
                Тариф: {tenant.planName}
              </p>
            </div>
          )}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center">
                <User className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
            <div className="ml-3 min-w-0">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{user?.email}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-4 flex items-center w-full px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-64 h-screen overflow-y-auto overflow-x-hidden transition-all duration-300">
        <header className="bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-slate-700 shadow-sm h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 print:hidden md:hidden sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="mr-1.5 md:hidden text-slate-500 hover:text-slate-700 dark:text-slate-400 focus:outline-none"
            >
              <Menu size={24} />
            </button>
            <BrandLogo variant="core" mode="mark" size="sm" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 truncate">
              {title || "RemoteOrder"}
            </h2>
          </div>
        </header>

        <SubscriptionBanner />
        <main className="flex-1 p-1 sm:p-2 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
