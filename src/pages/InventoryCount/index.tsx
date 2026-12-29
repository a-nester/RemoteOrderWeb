import { useState, useEffect } from 'react';
import { Plus, Eye, Trash2, CheckCircle, RefreshCw, Package, RotateCcw } from 'lucide-react';
import { InventoryCountService } from '../../services/inventoryCount.service';
import type { InventoryCountDocument } from '../../services/inventoryCount.service';
import { OrganizationService } from '../../services/organization.service';
import type { Warehouse } from '../../types/organization';
import InventoryCountModal from './InventoryCountModal';
import { useListHighlight, HIGHLIGHT_ROW_CLASS } from '../../hooks/useListHighlight';

import DateQuickFilter, { getPresetDateRange } from '../../components/DateQuickFilter';

export default function InventoryCountList() {
  const [documents, setDocuments] = useState<InventoryCountDocument[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const { isHighlighted, getHighlightProps, triggerHighlight } = useListHighlight({
    ready: !loading,
  });

  const [datePreset, setDatePreset] = useState<string>(() => {
    return localStorage.getItem("inventory_count_date_preset") || "month";
  });

  const [startDate, setStartDate] = useState<string>(() => {
    const saved = localStorage.getItem("inventory_count_startDate");
    if (saved !== null) return saved;
    const range = getPresetDateRange(datePreset);
    return range ? range.start : "";
  });

  const [endDate, setEndDate] = useState<string>(() => {
    const saved = localStorage.getItem("inventory_count_endDate");
    if (saved !== null) return saved;
    const range = getPresetDateRange(datePreset);
    return range ? range.end : "";
  });

  useEffect(() => {
    localStorage.setItem("inventory_count_date_preset", datePreset);
    localStorage.setItem("inventory_count_startDate", startDate);
    localStorage.setItem("inventory_count_endDate", endDate);
  }, [datePreset, startDate, endDate]);

  useEffect(() => {
    loadWarehouses();
    loadDocuments();
  }, [selectedWarehouseId, selectedStatus, startDate, endDate]);

  const loadWarehouses = async () => {
    try {
      const data = await OrganizationService.getWarehouses();
      setWarehouses(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const data = await InventoryCountService.getAll({
        warehouseId: selectedWarehouseId,
        status: selectedStatus,
        dateFrom: startDate,
        dateTo: endDate,
      });
      setDocuments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingDocId(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (id: string) => {
    setEditingDocId(id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Ви впевнені, що хочете видалити цей документ інвентаризації?')) return;
    try {
      await InventoryCountService.deleteDocument(id);
      loadDocuments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Помилка видалення');
    }
  };

  const handlePost = async (id: string) => {
    if (!window.confirm('Провести інвентаризацію? Складові залишки будуть відкориговані (лишки оприбутковані, нестачі списані).')) return;
    try {
      await InventoryCountService.postDocument(id);
      loadDocuments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Помилка проведення');
    }
  };

  const handleUnpost = async (id: string) => {
    if (!window.confirm('Ви впевнені, що хочете розпровести інвентаризацію? Складові коригування будуть скасовані.')) return;
    try {
      await InventoryCountService.unpostDocument(id);
      loadDocuments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Помилка розпроведення');
    }
  };

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 dark:border-gray-700 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Package className="text-blue-600" />
            Інвентаризація товарів на складі
          </h1>
          <p className="text-sm text-gray-500 mt-1">Журнал документів інвентаризацій та переобліку залишків</p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors"
        >
          <Plus size={20} className="mr-2" />
          Нова інвентаризація
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Склад</label>
          <select
            value={selectedWarehouseId}
            onChange={(e) => setSelectedWarehouseId(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-700 dark:text-white h-[42px]"
          >
            <option value="">Усі склади</option>
            {warehouses.map((wh) => (
              <option key={wh.id} value={wh.id}>
                {wh.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Статус</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-700 dark:text-white h-[42px]"
          >
            <option value="">Усі статуси</option>
            <option value="DRAFT">Чернетка</option>
            <option value="POSTED">Проведено</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Період</label>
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

        <button
          onClick={loadDocuments}
          className="mt-5 p-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors text-gray-600 dark:text-gray-200 h-[42px] w-[42px] flex items-center justify-center"
          title="Оновити"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Documents Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800/80">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Номер</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Дата</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Склад</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Статус</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Облікова сума</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Фактична сума</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Лишки (+)</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Нестачі (-)</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Дії</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
              {documents.map((doc, idx) => {
                const highlighted = isHighlighted(doc.id);
                return (
                <tr
                  {...getHighlightProps(doc.id)}
                  key={doc.id}
                  onClick={() => doc.id && handleOpenEditModal(doc.id)}
                  className={`cursor-pointer ${
                    highlighted
                      ? HIGHLIGHT_ROW_CLASS
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors'
                  }`}
                >
                  <td className="px-4 py-3 text-sm text-gray-500">{idx + 1}</td>
                  <td className="px-4 py-3 text-sm font-bold text-gray-900 dark:text-white">#{doc.number}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{new Date(doc.date).toLocaleString('uk-UA')}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300">{doc.warehouseName}</td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        doc.status === 'POSTED'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'
                      }`}
                    >
                      {doc.status === 'POSTED' ? 'Проведено' : 'Чернетка'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white text-right">
                    {Number(doc.totalAccountingAmount || 0).toFixed(2)} ₴
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-blue-600 text-right">
                    {Number(doc.totalActualAmount || 0).toFixed(2)} ₴
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-green-600 text-right">
                    +{Number(doc.totalSurplusAmount || 0).toFixed(2)} ₴
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-red-600 text-right">
                    -{Number(doc.totalShortageAmount || 0).toFixed(2)} ₴
                  </td>
                  <td className="px-4 py-3 text-sm text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditModal(doc.id!);
                        }}
                        className="text-blue-600 hover:text-blue-800 p-1"
                        title="Переглянути/Редагувати"
                      >
                        <Eye size={18} />
                      </button>
                      {doc.status === 'POSTED' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnpost(doc.id!);
                          }}
                          className="text-orange-600 hover:text-orange-800 p-1"
                          title="Розпровести"
                        >
                          <RotateCcw size={18} />
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePost(doc.id!);
                            }}
                            className="text-green-600 hover:text-green-800 p-1"
                            title="Провести"
                          >
                            <CheckCircle size={18} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(doc.id!);
                            }}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="Видалити"
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
              {documents.length === 0 && !loading && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-500">
                    Документів інвентаризації не знайдено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <InventoryCountModal
        isOpen={isModalOpen}
        onClose={() => {
          const closedId = editingDocId;
          setIsModalOpen(false);
          if (closedId) triggerHighlight(closedId);
        }}
        documentId={editingDocId}
        onSuccess={(savedDocId) => {
          const targetId = savedDocId || editingDocId;
          loadDocuments();
          if (targetId) triggerHighlight(targetId);
        }}
      />
    </div>
  );
}
