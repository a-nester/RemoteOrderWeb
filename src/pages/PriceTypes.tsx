
import { useEffect, useState } from 'react';
import { PriceTypesService } from '../services/priceTypes.service';
import type { PriceType } from '../types/priceType';
import { useTranslation } from 'react-i18next';
import { useListHighlight, HIGHLIGHT_ROW_CLASS } from '../hooks/useListHighlight';
import { useFeature } from '../hooks/useFeature';

export default function PriceTypes() {
    const { t } = useTranslation();
    const hasVatAccounting = useFeature('vat_accounting');
    const [priceTypes, setPriceTypes] = useState<PriceType[]>([]);
    const [loading, setLoading] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingType, setEditingType] = useState<PriceType | null>(null);
    const [formData, setFormData] = useState({ name: '', slug: '', currency: 'UAH', isVat: false });
    const [convertingId, setConvertingId] = useState<string | null>(null);
    const { isHighlighted, getHighlightProps, triggerHighlight } = useListHighlight({
        ready: !loading,
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const types = await PriceTypesService.fetchPriceTypes();
            setPriceTypes(types);
        } catch (error) {
            console.error("Error loading price types", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (pt: PriceType) => {
        setEditingType(pt);
        setFormData({ name: pt.name, slug: pt.slug, currency: pt.currency || 'UAH', isVat: Boolean(pt.isVat) });
        setIsModalOpen(true);
    };

    const handleCreate = () => {
        setEditingType(null);
        setFormData({ name: '', slug: '', currency: 'UAH', isVat: false });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            let targetId: string | undefined;
            if (editingType) {
                const updated = await PriceTypesService.update(editingType.id, formData);
                targetId = updated?.id ? String(updated.id) : editingType.id;
            } else {
                const created = await PriceTypesService.create(formData);
                targetId = created?.id ? String(created.id) : undefined;
            }
            setIsModalOpen(false);
            await loadData();
            if (targetId) triggerHighlight(targetId);
        } catch (error) {
            console.error("Failed to save price type", error);
            alert("Failed to save price type");
        }
    };

    const handleConvertToNetVat = async (pt: PriceType) => {
        const alreadyConverted = Boolean(pt.vatConvertedAt);
        const warningText = alreadyConverted
            ? `УВАГА! Ціни для типу "${pt.name}" вже переводилися в без ПДВ (${new Date(pt.vatConvertedAt!).toLocaleString('uk-UA')}).\n\nПовторне ділення на 1.2 зменшить ціни ще на 20%! Ви впевнені, що дійсно хочете виконати це повторно?`
            : `Перевести всі поточні ціни товарів для типу "${pt.name}" у ціни без ПДВ (поділити на 1.2 та округлити до копійок)?\n\nЗміни буде записано в історію цін (PriceJournal).`;

        if (!window.confirm(warningText)) return;

        setConvertingId(pt.id);
        try {
            const res = await PriceTypesService.convertToNetVat(pt.id, alreadyConverted);
            alert(`Готово! Оновлено ціни для ${res.updatedCount} товарів (поділено на 1.2).`);
            await loadData();
        } catch (error: any) {
            console.error("Failed to convert VAT prices", error);
            alert(error.response?.data?.error || error.message || "Не вдалося перевести ціни");
        } finally {
            setConvertingId(null);
        }
    };

    if (loading) return <div>{t('common.loading')}</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-4 shadow rounded-lg sticky top-0 z-10">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('menu.priceTypes')}</h1>
                <button
                    onClick={handleCreate}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                    {t('common.add')}
                </button>
            </div>
            
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Slug</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Currency</th>
                            {hasVatAccounting && (
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ПДВ</th>
                            )}
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {priceTypes.map((pt) => {
                            const highlighted = isHighlighted(pt.id);
                            return (
                            <tr
                                {...getHighlightProps(pt.id)}
                                key={pt.id}
                                className={
                                    highlighted
                                        ? HIGHLIGHT_ROW_CLASS
                                        : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                                }
                            >
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{pt.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pt.slug}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{pt.currency || 'UAH'}</td>
                                {hasVatAccounting && (
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        {pt.isVat ? (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
                                                    з ПДВ
                                                </span>
                                                {pt.vatConvertedAt ? (
                                                    <span className="text-xs text-green-600 dark:text-green-400" title={`Переведено: ${new Date(pt.vatConvertedAt).toLocaleString('uk-UA')}`}>
                                                        Переведено ÷ 1.2
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-amber-600 dark:text-amber-400">
                                                        Ще не переведено
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400">—</span>
                                        )}
                                    </td>
                                )}
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                    {hasVatAccounting && pt.isVat && (
                                        <button
                                            type="button"
                                            onClick={() => handleConvertToNetVat(pt)}
                                            disabled={convertingId === pt.id}
                                            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors disabled:opacity-50 ${
                                                pt.vatConvertedAt
                                                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300'
                                                    : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                                            }`}
                                        >
                                            {convertingId === pt.id ? 'Перерахунок...' : 'Перевести ціни ÷ 1.2'}
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleEdit(pt)}
                                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                                    >
                                        Edit
                                    </button>
                                </td>
                            </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6">
                        <h2 className="text-xl font-bold mb-4 dark:text-white">
                            {editingType ? 'Edit Price Type' : 'New Price Type'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Slug</label>
                                <input
                                    type="text"
                                    value={formData.slug}
                                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Currency</label>
                                <select
                                    value={formData.currency}
                                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                >
                                    <option value="UAH">UAH</option>
                                    <option value="USD">USD</option>
                                    <option value="EUR">EUR</option>
                                </select>
                            </div>
                            {hasVatAccounting && (
                                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <label className="flex items-start gap-2.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.isVat}
                                            onChange={(e) => setFormData({ ...formData, isVat: e.target.checked })}
                                            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <div>
                                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                з ПДВ
                                            </span>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Основна ціна зберігається без ПДВ; ціна з ПДВ (× 1.2) та ПДВ 20% розраховуються автоматично за стандартом 1С.
                                            </p>
                                        </div>
                                    </label>
                                </div>
                            )}
                            <div className="flex justify-end gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const editedId = editingType?.id;
                                        setIsModalOpen(false);
                                        if (editedId) triggerHighlight(editedId);
                                    }}
                                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
