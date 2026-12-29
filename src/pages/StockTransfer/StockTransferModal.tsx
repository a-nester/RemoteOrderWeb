import { useState, useEffect, useMemo } from 'react';
import { SearchInput } from '../../components/SearchInput';
import { X, CheckCircle, Save, Search, Printer, Plus, Trash2 } from 'lucide-react';
import { StockTransferService } from '../../services/stockTransfer.service';
import type { StockTransferItem } from '../../services/stockTransfer.service';
import { OrganizationService } from '../../services/organization.service';
import { ProductsService } from '../../services/products.service';
import ProductSelector from '../../components/ProductSelector';
import QuantityModal from '../../components/QuantityModal';
import type { Product } from '../../types/product';
import type { Warehouse } from '../../types/organization';

interface StockTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId?: string | null;
  onSuccess: (savedDocId?: string | null) => void;
}

export default function StockTransferModal({ isOpen, onClose, documentId, onSuccess }: StockTransferModalProps) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [fromWarehouseId, setFromWarehouseId] = useState<string>('');
  const [toWarehouseId, setToWarehouseId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [items, setItems] = useState<StockTransferItem[]>([]);
  const [warehouseStockItems, setWarehouseStockItems] = useState<StockTransferItem[]>([]);
  const [status, setStatus] = useState<'DRAFT' | 'POSTED' | 'CANCELLED'>('DRAFT');
  const [docNumber, setDocNumber] = useState<string>('');
  const [docDate, setDocDate] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [fetchingStock, setFetchingStock] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isProductSelectorOpen, setIsProductSelectorOpen] = useState(false);
  const [selectedProductForQty, setSelectedProductForQty] = useState<Product | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadWarehouses();
      loadProducts();
      if (documentId) {
        loadDocument(documentId);
      } else {
        resetForm();
      }
    }
  }, [isOpen, documentId]);

  const loadProducts = async () => {
    try {
      const data = await ProductsService.fetchProducts();
      setAllProducts(data.products || []);
    } catch (err) {
      console.error('Failed to load products for selector:', err);
    }
  };

  const handleConfirmQuantity = (product: Product, quantity: number, price: number) => {
    const roundedQty = Math.round(quantity * 1000) / 1000;
    const stockItem = warehouseStockItems.find((s) => s.productId === product.id);
    const availableQty = stockItem ? stockItem.availableQty : 0;
    const itemWeight = Number(product.weight || stockItem?.weight || 0);

    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.productId === product.id);
      if (existingIndex >= 0) {
        const newItems = [...prev];
        const existingItem = newItems[existingIndex];
        const newQty = Math.round((Number(existingItem.quantity || 0) + roundedQty) * 1000) / 1000;
        newItems[existingIndex] = {
          ...existingItem,
          quantity: newQty,
          price: price > 0 ? price : existingItem.price,
          availableQty,
          weight: itemWeight || existingItem.weight,
        };
        return newItems;
      } else {
        const newItem: StockTransferItem = {
          productId: product.id,
          productName: product.name,
          productCode: product.barcode || product.id.slice(0, 8),
          unit: product.unit,
          availableQty,
          quantity: roundedQty,
          price,
          weight: itemWeight,
        };
        return [...prev, newItem];
      }
    });

    setSelectedProductForQty(null);
  };

  const handleRemoveItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const loadWarehouses = async () => {
    try {
      const data = await OrganizationService.getWarehouses();
      setWarehouses(data);
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setFromWarehouseId('');
    setToWarehouseId('');
    setComment('');
    setItems([]);
    setWarehouseStockItems([]);
    setStatus('DRAFT');
    setDocNumber('');
    setDocDate(new Date().toISOString());
    setIsPrintMode(false);
    setSelectedProductForQty(null);
  };

  const loadDocument = async (id: string) => {
    setLoading(true);
    try {
      const doc = await StockTransferService.getById(id);
      setFromWarehouseId(doc.fromWarehouseId);
      setToWarehouseId(doc.toWarehouseId);
      setComment(doc.comment || '');
      setStatus(doc.status);
      setDocNumber(doc.number || '');
      setDocDate(doc.date || new Date().toISOString());

      const parsedItems = (doc.items || []).map((item) => ({
        ...item,
        price: Number(item.price || 0),
        quantity: Number(item.quantity || 0),
        total: Number(item.total || 0),
        availableQty: Number(item.availableQty || 0),
        weight: Number(item.weight || 0),
      }));
      setItems(parsedItems);

      if (doc.fromWarehouseId) {
        fetchWarehouseStock(doc.fromWarehouseId, parsedItems);
      }
    } catch (err) {
      console.error(err);
      alert('Помилка завантаження документу переміщення');
    } finally {
      setLoading(false);
    }
  };

  const fetchWarehouseStock = async (whId: string, currentItems?: StockTransferItem[]) => {
    if (!whId) return;
    setFetchingStock(true);
    try {
      const stockItems = (await StockTransferService.getStockFill(whId)).map((item) => ({
        ...item,
        price: Number(item.price || 0),
        availableQty: Number(item.availableQty || 0),
        weight: Number(item.weight || 0),
      }));
      setWarehouseStockItems(stockItems);

      // Update available quantity and weight for existing items in document
      setItems((prev) => {
        const source = currentItems || prev;
        return source.map((item) => {
          const matched = stockItems.find((s) => s.productId === item.productId);
          return matched
            ? { ...item, availableQty: Number(matched.availableQty || 0), weight: item.weight || matched.weight }
            : item;
        });
      });
    } catch (err) {
      console.error('Failed to fetch stock for warehouse:', err);
    } finally {
      setFetchingStock(false);
    }
  };

  const handleFromWarehouseChange = async (whId: string) => {
    setFromWarehouseId(whId);
    if (whId) {
      await fetchWarehouseStock(whId);
    } else {
      setWarehouseStockItems([]);
    }
  };

  const handleQtyChange = (productId: string, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: num } : item
      )
    );
  };

  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        (item.productName || '').toLowerCase().includes(q) ||
        (item.productCode || '').toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const activeTransferredItems = useMemo(() => {
    return items.filter(item => Number(item.quantity || 0) > 0);
  }, [items]);

  const addedItemsMap = useMemo(() => {
    return items.reduce((acc, item) => {
      acc[item.productId] = (acc[item.productId] || 0) + Number(item.quantity || 0);
      return acc;
    }, {} as Record<string, number>);
  }, [items]);

  const totals = useMemo(() => {
    let totalQty = 0;
    let totalSum = 0;
    let totalWeight = 0;

    items.forEach((item) => {
      const qty = Number(item.quantity || 0);
      const price = Number(item.price || 0);
      const weight = Number(item.weight || 0);
      totalQty += qty;
      totalSum += qty * price;
      totalWeight += qty * weight;
    });

    return { totalQty, totalSum, totalWeight };
  }, [items]);

  const fromWhName = useMemo(() => {
    return warehouses.find(w => w.id === fromWarehouseId)?.name || 'Склад-відправник';
  }, [warehouses, fromWarehouseId]);

  const toWhName = useMemo(() => {
    return warehouses.find(w => w.id === toWarehouseId)?.name || 'Склад-отримувач';
  }, [warehouses, toWarehouseId]);

  const handleSave = async (shouldPost = false) => {
    if (!fromWarehouseId || !toWarehouseId) {
      alert('Будь ласка, виберіть Склад-відправник та Склад-отримувач');
      return;
    }
    if (fromWarehouseId === toWarehouseId) {
      alert('Склад-відправник та Склад-отримувач мають бути різними');
      return;
    }

    const transferItems = items
      .filter(i => Number(i.quantity || 0) > 0)
      .map(i => ({
        ...i,
        quantity: Number(i.quantity || 0),
        price: Number(i.price || 0),
      }));

    if (transferItems.length === 0) {
      alert('Вкажіть кількість принаймні для одного товару для переміщення');
      return;
    }

    setLoading(true);
    try {
      let savedDocId = documentId;

      if (documentId) {
        await StockTransferService.update(documentId, {
          date: docDate,
          fromWarehouseId,
          toWarehouseId,
          comment,
          items: transferItems,
        });
      } else {
        const created = await StockTransferService.create({
          date: docDate,
          fromWarehouseId,
          toWarehouseId,
          comment,
          items: transferItems,
        });
        savedDocId = created.id;
      }

      if (shouldPost && savedDocId) {
        await StockTransferService.postDocument(savedDocId);
      }

      onSuccess(savedDocId);
      onClose();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Помилка збереження документу');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  const isReadOnly = status === 'POSTED';

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:p-0 print:bg-white print:static">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] max-h-[90vh] flex flex-col overflow-hidden print:max-w-none print:max-h-none print:shadow-none print:rounded-none">
        
        {/* Header - Screen only */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 print:hidden shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              {documentId ? `Накладна переміщення #${docNumber}` : 'Нове переміщення товарів'}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold mt-1 ${
                status === 'POSTED'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'
              }`}
            >
              {status === 'POSTED' ? 'Проведено' : 'Чернетка'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {isPrintMode && (
              <button
                onClick={handlePrint}
                className="flex items-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
              >
                <Printer size={18} className="mr-1.5" />
                Друк
              </button>
            )}
            <button
              onClick={() => setIsPrintMode(!isPrintMode)}
              className="flex items-center px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-200 transition-colors"
            >
              <Printer size={18} className="mr-1.5" />
              {isPrintMode ? 'Редагувати' : 'Друкована форма'}
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-1"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Printable View */}
        {isPrintMode ? (
          <div className="p-8 overflow-y-auto flex-1 text-black bg-white print:p-0 print:overflow-visible font-sans print:text-black">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Document Header */}
              <div className="border-b-2 border-black pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-[25px] font-bold uppercase tracking-wide">
                      НАКЛАДНА № {docNumber || 'Чернетка'}
                    </h1>
                    <p className="text-lg font-semibold text-gray-800">
                      на внутрішнє переміщення матеріальних цінностей
                    </p>
                    <p className="text-base text-gray-600 mt-1">
                      від {docDate ? new Date(docDate).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
                    </p>
                  </div>
                  <div className="text-right text-base text-gray-600">
                    <p className="font-bold text-gray-900 text-lg">Типова форма № З-1</p>
                    <p>Затверджено наказом</p>
                    <p>Державного казначейства України</p>
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="border border-black p-3 text-base space-y-2">
                <div className="flex border-b border-gray-300 pb-1.5">
                  <span className="w-48 font-bold text-gray-800">Відправник (Склад):</span>
                  <span className="font-semibold text-black">{fromWhName}</span>
                </div>
                <div className="flex border-b border-gray-300 pb-1.5">
                  <span className="w-48 font-bold text-gray-800">Отримувач (Склад):</span>
                  <span className="font-semibold text-black">{toWhName}</span>
                </div>
                <div className="flex">
                  <span className="w-48 font-bold text-gray-800">Примітка:</span>
                  <span className="text-black">{comment || '—'}</span>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full border-collapse border border-black text-base">
                <thead>
                  <tr className="bg-gray-100 print:bg-gray-200">
                    <th className="border border-black px-2 py-1.5 text-center font-bold w-10">№</th>
                    <th className="border border-black px-2 py-1.5 text-left font-bold w-28">Код</th>
                    <th className="border border-black px-2 py-1.5 text-left font-bold">Найменування матеріальних цінностей</th>
                    <th className="border border-black px-2 py-1.5 text-center font-bold w-14">Од.</th>
                    <th className="border border-black px-2 py-1.5 text-right font-bold w-24">Кількість</th>
                    <th className="border border-black px-2 py-1.5 text-right font-bold w-24">Вага 1 од. (кг)</th>
                    <th className="border border-black px-2 py-1.5 text-right font-bold w-28">Загальна вага (кг)</th>
                  </tr>
                </thead>
                <tbody>
                  {activeTransferredItems.map((item, idx) => {
                    const qty = Number(item.quantity || 0);
                    const weight = Number(item.weight || 0);
                    const itemWeight = qty * weight;
                    return (
                      <tr key={item.productId} className="break-inside-avoid">
                        <td className="border border-black px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-black px-2 py-1 font-mono text-left">{item.productCode || '-'}</td>
                        <td className="border border-black px-2 py-1 font-medium">{item.productName}</td>
                        <td className="border border-black px-2 py-1 text-center">{item.unit || 'шт'}</td>
                        <td className="border border-black px-2 py-1 text-right font-bold">{qty.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 3 })}</td>
                        <td className="border border-black px-2 py-1 text-right">{weight > 0 ? weight.toFixed(3) : '-'}</td>
                        <td className="border border-black px-2 py-1 text-right font-bold">{itemWeight > 0 ? itemWeight.toFixed(3) : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-100 print:bg-gray-200 font-bold">
                    <td colSpan={4} className="border border-black px-2 py-1.5 text-right">Разом:</td>
                    <td className="border border-black px-2 py-1.5 text-right">{totals.totalQty.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 3 })}</td>
                    <td className="border border-black px-2 py-1.5 text-right">—</td>
                    <td className="border border-black px-2 py-1.5 text-right">{totals.totalWeight > 0 ? totals.totalWeight.toFixed(3) : '-'}</td>
                  </tr>
                </tfoot>
              </table>

              {/* Document Summary Stats */}
              <div className="text-base space-y-1 pt-1 border-t border-gray-400">
                <p>
                  <span className="font-bold">Всього найменувань:</span> {activeTransferredItems.length}
                </p>
                <p>
                  <span className="font-bold">Загальна кількість:</span> {totals.totalQty.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 3 })} од.
                </p>
                <p>
                  <span className="font-bold">Загальна вага товарів:</span> {totals.totalWeight > 0 ? `${totals.totalWeight.toFixed(3)} кг` : '—'}
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-10 grid grid-cols-2 gap-12 text-base break-inside-avoid">
                <div>
                  <p className="font-bold">Відпустив (Склад-відправник):</p>
                  <div className="mt-8 border-b border-black w-full flex justify-between text-[14px] text-gray-500 pt-1">
                    <span>(підпис)</span>
                    <span>(П.І.Б.)</span>
                  </div>
                  <p className="mt-2 text-gray-600">"____" __________________ 202__ р.</p>
                </div>
                <div>
                  <p className="font-bold">Прийняв (Склад-отримувач):</p>
                  <div className="mt-8 border-b border-black w-full flex justify-between text-[14px] text-gray-500 pt-1">
                    <span>(підпис)</span>
                    <span>(П.І.Б.)</span>
                  </div>
                  <p className="mt-2 text-gray-600">"____" __________________ 202__ р.</p>
                </div>
              </div>

              <div className="pt-6 text-center print:hidden">
                <button
                  onClick={handlePrint}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-bold shadow-md hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
                >
                  <Printer size={18} />
                  Роздрукувати накладну
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Form Editor Body */
          <div className="p-6 overflow-y-auto flex-1 min-h-0 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Дата документа <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={docDate ? docDate.slice(0, 16) : ''}
                  onChange={(e) => setDocDate(e.target.value)}
                  disabled={isReadOnly}
                  className="w-full border border-gray-300 dark:border-gray-600 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-900 dark:disabled:text-gray-100 font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Склад-відправник (Звідки) <span className="text-red-500">*</span>
                </label>
                <select
                  value={fromWarehouseId}
                  onChange={(e) => handleFromWarehouseChange(e.target.value)}
                  disabled={isReadOnly || !!documentId}
                  className="w-full border border-gray-300 dark:border-gray-600 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-900 dark:disabled:text-gray-100 disabled:opacity-100 font-medium"
                >
                  <option value="">-- Виберіть склад-відправник --</option>
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>
                      {wh.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Склад-отримувач (Куди) <span className="text-red-500">*</span>
                </label>
                <select
                  value={toWarehouseId}
                  onChange={(e) => setToWarehouseId(e.target.value)}
                  disabled={isReadOnly}
                  className="w-full border border-gray-300 dark:border-gray-600 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-900 dark:disabled:text-gray-100 disabled:opacity-100 font-medium"
                >
                  <option value="">-- Виберіть склад-отримувач --</option>
                  {warehouses
                    .filter((wh) => wh.id !== fromWarehouseId)
                    .map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Примітка
              </label>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={isReadOnly}
                placeholder="Примітка до переміщення..."
                className="w-full border border-gray-300 dark:border-gray-600 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white disabled:bg-gray-100"
              />
            </div>

            {/* Search Items & Product Picker */}
            <div className="flex justify-between items-center gap-4 pt-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <SearchInput
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClear={() => setSearchQuery('')}
                  placeholder="Пошук товару в таблиці за кодом або назвою..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 dark:text-white"
                />
              </div>

              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (!fromWarehouseId) {
                      alert('Спочатку виберіть Склад-відправник');
                      return;
                    }
                    setIsProductSelectorOpen(true);
                  }}
                  className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors whitespace-nowrap shadow-sm"
                >
                  <Plus size={18} className="mr-1.5" />
                  Підбір товару
                </button>
              )}

              {fetchingStock && (
                <span className="text-sm text-blue-600 animate-pulse">Завантаження залишків склада...</span>
              )}
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Код</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Товар</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Доступно на складі</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Кількість для переміщення</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Собівартість одиниці</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Сума</th>
                    {!isReadOnly && <th className="px-3 py-2 text-center text-xs font-semibold text-gray-500 uppercase w-10"></th>}
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
                  {filteredItems.map((item, index) => {
                    const qty = Number(item.quantity || 0);
                    const price = Number(item.price || 0);
                    const availableQty = Number(item.availableQty || 0);
                    const itemTotal = qty * price;
                    const isExceeding = qty > availableQty;

                    return (
                      <tr key={item.productId} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-3 py-2 text-sm text-gray-500">{index + 1}</td>
                        <td className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">{item.productCode || '-'}</td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 dark:text-white">{item.productName}</td>
                        <td className="px-3 py-2 text-sm font-bold text-gray-700 dark:text-gray-300 text-right">
                          {availableQty} {item.unit || ''}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.001"
                            min="0"
                            max={availableQty}
                            value={item.quantity}
                            disabled={isReadOnly}
                            onChange={(e) => handleQtyChange(item.productId, e.target.value)}
                            className={`w-24 text-right border rounded px-2 py-1 text-sm font-bold bg-white dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500 ${
                              isExceeding ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-600' : 'border-gray-300 dark:border-gray-600'
                            }`}
                          />
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-500 text-right">{price.toFixed(2)} ₴</td>
                        <td className="px-3 py-2 text-sm font-bold text-gray-900 dark:text-white text-right">
                          {itemTotal.toFixed(2)} ₴
                        </td>
                        {!isReadOnly && (
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.productId)}
                              className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                              title="Видалити товар"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={isReadOnly ? 7 : 8} className="py-8 text-center text-gray-500">
                        {items.length === 0
                          ? 'Товари не додано. Натисніть "Підбір товару" для вибору товарів.'
                          : 'Товари за вашим пошуковим запитом не знайдено'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl flex justify-between items-center border border-gray-200 dark:border-gray-700">
              <div>
                <span className="text-xs text-gray-500 block">Позицій до переміщення:</span>
                <span className="text-base font-bold text-gray-900 dark:text-white">{activeTransferredItems.length}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Загальна кількість:</span>
                <span className="text-base font-bold text-blue-600">{totals.totalQty.toFixed(3)}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Загальна вага:</span>
                <span className="text-base font-bold text-purple-600">{totals.totalWeight > 0 ? `${totals.totalWeight.toFixed(3)} кг` : '—'}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Загальна сума себевартості:</span>
                <span className="text-lg font-bold text-green-600">{totals.totalSum.toFixed(2)} ₴</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions - Screen only */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 print:hidden shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 font-medium transition-colors"
          >
            Скасувати
          </button>
          {!isReadOnly && !isPrintMode && (
            <div className="flex gap-3">
              <button
                onClick={() => handleSave(false)}
                disabled={loading}
                className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm transition-colors"
              >
                <Save size={18} className="mr-2" />
                Зберегти чернетку
              </button>
              <button
                onClick={() => handleSave(true)}
                disabled={loading}
                className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium shadow-sm transition-colors"
              >
                <CheckCircle size={18} className="mr-2" />
                Провести переміщення
              </button>
            </div>
          )}
        </div>
      </div>

      <ProductSelector
        isOpen={isProductSelectorOpen}
        onClose={() => setIsProductSelectorOpen(false)}
        products={allProducts}
        onSelect={(prod) => setSelectedProductForQty(prod)}
        priceSlug="enterPrice"
        addedItemsMap={addedItemsMap}
      />

      <QuantityModal
        isOpen={selectedProductForQty !== null}
        onClose={() => setSelectedProductForQty(null)}
        product={selectedProductForQty}
        price={(() => {
          if (!selectedProductForQty) return 0;
          const stockItem = warehouseStockItems.find((s) => s.productId === selectedProductForQty.id);
          if (stockItem && stockItem.price > 0) return stockItem.price;
          return Number(
            selectedProductForQty.prices?.['enterPrice'] ||
            selectedProductForQty.prices?.['base'] ||
            Object.values(selectedProductForQty.prices || {})[0] || 0
          );
        })()}
        isPriceMissing={false}
        stockBalance={(() => {
          if (!selectedProductForQty) return null;
          const stockItem = warehouseStockItems.find((s) => s.productId === selectedProductForQty.id);
          return stockItem ? (stockItem.availableQty ?? 0) : 0;
        })()}
        onConfirm={handleConfirmQuantity}
      />
    </div>
  );
}
