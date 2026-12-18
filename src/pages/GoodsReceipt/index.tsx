import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  FileText,
  ArrowUp,
  ArrowDown,
  Eye,
  Search,
  X,
} from "lucide-react";
import { GoodsReceiptService } from "../../services/goodsReceipt.service";
import type { GoodsReceipt } from "../../types/goodsReceipt";
import { format } from "date-fns";
import DocumentActionsDropdown from "../../components/DocumentActionsDropdown";
import { SearchInput } from "../../components/SearchInput";
import DateQuickFilter, {
  getPresetDateRange,
} from "../../components/DateQuickFilter";
import { useAuthStore } from "../../store/auth.store";
import { AuthService } from "../../services/auth.service";

export default function GoodsReceiptList() {
  const navigate = useNavigate();
  const location = useLocation();

  const [docs, setDocs] = useState<GoodsReceipt[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState(
    () => sessionStorage.getItem("goods_receipt_search") || "",
  );
  const [filterProvider, setFilterProvider] = useState(
    () => sessionStorage.getItem("goods_receipt_provider") || "",
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    () => localStorage.getItem("goods_receipt_status_filter") || "ALL",
  );
  const [warehouseFilter, setWarehouseFilter] = useState<string>(
    () => localStorage.getItem("goods_receipt_warehouse_filter") || "ALL",
  );

  const [datePreset, setDatePreset] = useState<string>(() => {
    return localStorage.getItem("goods_receipt_date_preset") || "month";
  });

  const [startDate, setStartDate] = useState<string>(() => {
    const saved = localStorage.getItem("goods_receipt_startDate");
    if (saved !== null) return saved;
    const range = getPresetDateRange(datePreset);
    return range ? range.start : "";
  });

  const [endDate, setEndDate] = useState<string>(() => {
    const saved = localStorage.getItem("goods_receipt_endDate");
    if (saved !== null) return saved;
    const range = getPresetDateRange(datePreset);
    return range ? range.end : "";
  });

  const [highlightId, setHighlightId] = useState<string | null>(
    (location.state as any)?.highlight || null,
  );

  useEffect(() => {
    if (highlightId) {
      setTimeout(() => {
        const el = document.getElementById(`row-${highlightId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 300);

      const timer = setTimeout(() => {
        setHighlightId(null);
        window.history.replaceState({}, document.title);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [highlightId, docs]);

  useEffect(() => {
    localStorage.setItem("goods_receipt_status_filter", statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    localStorage.setItem("goods_receipt_warehouse_filter", warehouseFilter);
  }, [warehouseFilter]);

  useEffect(() => {
    localStorage.setItem("goods_receipt_date_preset", datePreset);
    localStorage.setItem("goods_receipt_startDate", startDate);
    localStorage.setItem("goods_receipt_endDate", endDate);
  }, [datePreset, startDate, endDate]);

  useEffect(() => {
    sessionStorage.setItem("goods_receipt_search", searchTerm);
    sessionStorage.setItem("goods_receipt_provider", filterProvider);
  }, [searchTerm, filterProvider]);

  const { user, setPreferences } = useAuthStore();
  const defaultSort =
    user?.preferences?.goodsReceiptSort ||
    (localStorage.getItem("goods_receipt_sortOrder") as "asc" | "desc") ||
    "desc";
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(defaultSort);

  const toggleSort = async () => {
    const newSort = sortOrder === "asc" ? "desc" : "asc";
    setSortOrder(newSort);
    localStorage.setItem("goods_receipt_sortOrder", newSort);

    const newPrefs = { ...user?.preferences, goodsReceiptSort: newSort };
    setPreferences(newPrefs);
    await AuthService.updatePreferences(newPrefs);
  };

  useEffect(() => {
    loadDocs();
  }, [startDate, endDate]);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const data = await GoodsReceiptService.getAll({ startDate, endDate });
      setDocs(data);
    } catch (error) {
      console.error("Failed to load receipts", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    try {
      if (currentStatus === "POSTED") {
        if (
          !window.confirm(
            "Ви впевнені, що хочете розпровести поступлення? Товари будуть списані зі складу.",
          )
        ) {
          return;
        }
        await GoodsReceiptService.unpost(id);
      } else {
        if (
          !window.confirm(
            "Ви впевнені, що хочете провести поступлення? Товари будуть оприбутковані на склад.",
          )
        ) {
          return;
        }
        await GoodsReceiptService.post(id);
      }
      loadDocs();
    } catch (error: any) {
      console.error("Error toggling status", error);
      alert(
        error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "Помилка зміни статусу",
      );
    }
  };

  const handleDelete = async (id: string, status: string) => {
    if (status === "POSTED") {
      alert("Не можна видалити проведений документ");
      return;
    }
    if (!window.confirm("Ви дійсно хочете видалити цей документ?")) return;

    try {
      await GoodsReceiptService.delete(id);
      loadDocs();
    } catch (error: any) {
      console.error(error);
      alert(error.response?.data?.error || "Помилка видалення");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "POSTED":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
    }
  };

  const getStatusLabel = (status: string) => {
    return status === "POSTED" ? "Проведено" : "Чернетка";
  };

  const warehouseOptions = useMemo(() => {
    const names = new Set<string>();
    docs.forEach((d) => {
      if (d.warehouseName) names.add(d.warehouseName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [docs]);

  const filteredAndSortedDocs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...docs]
      .filter((doc) => {
        if (statusFilter !== "ALL" && doc.status !== statusFilter) {
          return false;
        }
        if (
          warehouseFilter !== "ALL" &&
          doc.warehouseName !== warehouseFilter
        ) {
          return false;
        }
        if (filterProvider && doc.providerName !== filterProvider) {
          return false;
        }
        if (q) {
          const matchesNumber = String(doc.number || "")
            .toLowerCase()
            .includes(q);
          const matchesProvider = (doc.providerName || "")
            .toLowerCase()
            .includes(q);
          const matchesWarehouse = (doc.warehouseName || "")
            .toLowerCase()
            .includes(q);
          const matchesComment = (doc.comment || "").toLowerCase().includes(q);
          if (
            !matchesNumber &&
            !matchesProvider &&
            !matchesWarehouse &&
            !matchesComment
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
      });
  }, [
    docs,
    statusFilter,
    warehouseFilter,
    filterProvider,
    searchTerm,
    sortOrder,
  ]);

  const totalFilteredSum = useMemo(
    () =>
      filteredAndSortedDocs.reduce(
        (sum, doc) => sum + Number(doc.amount || 0),
        0,
      ),
    [filteredAndSortedDocs],
  );

  return (
    <div className="space-y-6">
      {/* Sticky Toolbar Header (matching Realizations & Orders) */}
      <div className="bg-white p-4 shadow rounded-lg sticky top-0 z-10 dark:bg-gray-800 space-y-3">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <h1 className="flex text-2xl font-bold text-gray-900 dark:text-white items-center">
            <FileText className="mr-3" />
            Поступлення товарів
          </h1>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 h-[42px] text-sm font-medium"
            >
              <option value="ALL">Всі статуси</option>
              <option value="SAVED">Чернетка</option>
              <option value="POSTED">Проведено</option>
            </select>

            {/* Warehouse Filter (shown when multiple warehouses exist) */}
            {warehouseOptions.length > 1 && (
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 h-[42px] text-sm font-medium"
              >
                <option value="ALL">Всі склади</option>
                {warehouseOptions.map((wh) => (
                  <option key={wh} value={wh}>
                    {wh}
                  </option>
                ))}
              </select>
            )}

            {/* Quick Date Presets & Range */}
            <DateQuickFilter
              datePreset={datePreset}
              startDate={startDate}
              endDate={endDate}
              onPresetChange={(preset, start, end) => {
                setDatePreset(preset);
                setStartDate(start);
                setEndDate(end);
              }}
              onDateChange={(start, end) => {
                setDatePreset("custom");
                setStartDate(start);
                setEndDate(end);
              }}
            />
          </div>
        </div>

        {/* Second Row: Active Provider Filter Tag, Search, Summary & Create Button */}
        <div className="flex flex-col sm:flex-row gap-2 items-center">
          {filterProvider && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium border border-blue-200 dark:border-blue-800">
              <span className="truncate max-w-[180px]">{filterProvider}</span>
              <button
                onClick={() => setFilterProvider("")}
                className="hover:text-blue-900 dark:hover:text-blue-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="relative flex-1 w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <SearchInput
              type="text"
              placeholder="Пошук за номером, постачальником, складом або коментарем..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm("")}
              className="pl-9 block w-full border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-base md:text-sm dark:bg-gray-700 dark:text-white h-[42px]"
            />
          </div>

          <button
            onClick={() => navigate("/goods-receipt/new")}
            className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors h-[42px] text-sm font-semibold whitespace-nowrap w-full sm:w-auto shadow-xs"
          >
            <Plus className="mr-2" size={18} />
            Створити
          </button>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="bg-white dark:bg-gray-800 shadow hidden md:block rounded-lg">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Номер
              </th>
              <th
                className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={toggleSort}
              >
                <div className="flex items-center gap-1">
                  Дата
                  {sortOrder === "asc" ? (
                    <ArrowDown size={14} />
                  ) : (
                    <ArrowUp size={14} />
                  )}
                </div>
              </th>
              <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Постачальник
              </th>
              <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Склад
              </th>
              <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Статус
              </th>
              <th className="px-6 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Сума
              </th>
              <th className="px-6 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Дії
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  Завантаження...
                </td>
              </tr>
            ) : filteredAndSortedDocs.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  Документів не знайдено
                </td>
              </tr>
            ) : (
              filteredAndSortedDocs.map((doc) => {
                const isHighlighted = doc.id === highlightId;
                return (
                  <tr
                    id={`row-${doc.id}`}
                    key={doc.id}
                    onClick={() => navigate(`/goods-receipt/${doc.id}`)}
                    className={`cursor-pointer ${
                      isHighlighted
                        ? "bg-green-100 dark:bg-green-900/40 transition-colors duration-1000"
                        : "hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    <td className="px-6 py-1.5 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {doc.number}
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {format(new Date(doc.date), "dd.MM.yyyy HH:mm")}
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <div>{doc.providerName || "-"}</div>
                      {doc.comment && (
                        <div className="text-xs text-gray-400 truncate max-w-xs">
                          {doc.comment}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                      {doc.warehouseName || "-"}
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(doc.status)}`}
                      >
                        {getStatusLabel(doc.status)}
                      </span>
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap text-sm text-right font-medium text-gray-900 dark:text-white">
                      {Number(doc.amount || 0).toFixed(2)} ₴
                    </td>
                    <td className="px-6 py-1.5 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-3 items-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/goods-receipt/${doc.id}`);
                          }}
                          title="Відкрити документ"
                          className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 mr-2"
                        >
                          <Eye size={18} />
                        </button>

                        <DocumentActionsDropdown
                          isPosted={doc.status === "POSTED"}
                          paymentUrl={
                            doc.providerId
                              ? `/finance/transactions?action=supplier_payment&counterpartyId=${doc.providerId}&amount=${Number(doc.amount || 0)}`
                              : undefined
                          }
                          copyUrl={`/goods-receipt/new?copyFrom=${doc.id}`}
                          onToggleStatus={() =>
                            handleToggleStatus(doc.id, doc.status)
                          }
                          onDelete={() => handleDelete(doc.id, doc.status)}
                          onFilter={
                            doc.providerName
                              ? () => setFilterProvider(doc.providerName!)
                              : undefined
                          }
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {!loading && filteredAndSortedDocs.length > 0 && (
            <tfoot className="bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  Всього документів: {filteredAndSortedDocs.length}
                </td>
                <td className="px-6 py-2.5 text-right text-sm font-bold text-gray-900 dark:text-white whitespace-nowrap">
                  {totalFilteredSum.toFixed(2)} ₴
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-2">
        {!loading && filteredAndSortedDocs.length > 0 && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg px-3 py-2 flex justify-between items-center text-xs text-gray-600 dark:text-gray-300">
            <span>
              Документів:{" "}
              <strong className="text-gray-900 dark:text-white">
                {filteredAndSortedDocs.length}
              </strong>
            </span>
            <span>
              Разом:{" "}
              <strong className="text-gray-900 dark:text-white">
                {totalFilteredSum.toFixed(2)} ₴
              </strong>
            </span>
          </div>
        )}

        {loading ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Завантаження...
          </div>
        ) : filteredAndSortedDocs.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Документів не знайдено
          </div>
        ) : (
          filteredAndSortedDocs.map((doc) => (
            <div
              key={doc.id}
              onClick={() => navigate(`/goods-receipt/${doc.id}`)}
              className="bg-white dark:bg-gray-800 shadow rounded-lg p-3 space-y-1.5 cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-center">
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {format(new Date(doc.date), "dd.MM.yyyy")}
                </p>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  #{doc.number}
                </span>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(doc.status)}`}
                >
                  {getStatusLabel(doc.status)}
                </span>
              </div>

              <div className="text-sm font-medium text-gray-900 dark:text-white">
                {doc.providerName || "-"}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Склад:{" "}
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {doc.warehouseName || "-"}
                </span>
              </div>
              {doc.comment && (
                <div className="text-xs text-gray-400 italic truncate">
                  {doc.comment}
                </div>
              )}

              <div className="flex justify-between items-center pt-1.5 border-t border-gray-100 dark:border-gray-700">
                <span className="font-bold text-gray-900 dark:text-white">
                  {Number(doc.amount || 0).toFixed(2)} ₴
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/goods-receipt/${doc.id}`);
                    }}
                    className="p-2 text-indigo-600 dark:text-indigo-400"
                  >
                    <Eye size={20} />
                  </button>
                  <DocumentActionsDropdown
                    isPosted={doc.status === "POSTED"}
                    paymentUrl={
                      doc.providerId
                        ? `/finance/transactions?action=supplier_payment&counterpartyId=${doc.providerId}&amount=${Number(doc.amount || 0)}`
                        : undefined
                    }
                    copyUrl={`/goods-receipt/new?copyFrom=${doc.id}`}
                    onToggleStatus={() =>
                      handleToggleStatus(doc.id, doc.status)
                    }
                    onDelete={() => handleDelete(doc.id, doc.status)}
                    onFilter={
                      doc.providerName
                        ? () => setFilterProvider(doc.providerName!)
                        : undefined
                    }
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
