import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProductsStore } from '../store/products.store';
import { OrganizationService } from '../services/organization.service';
import { CounterpartyService } from '../services/counterparty.service';
import { ClientPriceDocumentsService } from '../services/clientPriceDocuments.service';
import { PriceTypesService } from '../services/priceTypes.service';
import type { Organization } from '../types/organization';
import type { Product } from '../types/product';
import type { Counterparty } from '../types/counterparty';
import type { ActiveClientDiscount } from '../types/clientPriceDocument';
import type { PriceType } from '../types/priceType';
import { getEffectiveProductPrice } from '../utils/price.utils';
import { priceNoVatToWithVat } from '../utils/vat.utils';
import { BrandLogo } from '../components/BrandLogo';

export default function PriceListPrint() {
    const [searchParams] = useSearchParams();
    const priceTypeId = searchParams.get('priceType') || 'standard';
    const clientName = searchParams.get('clientName');
    const counterpartyId = searchParams.get('counterpartyId');
    
    const { products, loadProducts } = useProductsStore();
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [counterparty, setCounterparty] = useState<Counterparty | null>(null);
    const [priceTypes, setPriceTypes] = useState<PriceType[]>([]);
    const [activeDiscounts, setActiveDiscounts] = useState<Record<string, ActiveClientDiscount>>({});
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const init = async () => {
            const promises: Promise<any>[] = [
                loadProducts().catch(console.error),
                OrganizationService.getOrganization().then(setOrganization).catch(console.error),
                PriceTypesService.fetchPriceTypes().then(setPriceTypes).catch(console.error),
            ];

            if (counterpartyId) {
                promises.push(
                    CounterpartyService.getAll()
                        .then((list) => setCounterparty(list.find((c) => String(c.id) === String(counterpartyId)) || null))
                        .catch(console.error)
                );
                promises.push(
                    ClientPriceDocumentsService.fetchActiveDiscounts(counterpartyId)
                        .then((discounts) => {
                            const map: Record<string, ActiveClientDiscount> = {};
                            (discounts || []).forEach((d) => {
                                if (d.productId && typeof d.discountPercent === 'number') {
                                    const pIdStr = String(d.productId);
                                    map[pIdStr] = d;
                                    map[pIdStr.toLowerCase()] = d;
                                }
                            });
                            setActiveDiscounts(map);
                        })
                        .catch(console.error)
                );
            }

            await Promise.all(promises);
            setLoaded(true);
        };
        init();
    }, [loadProducts, counterpartyId]);

    useEffect(() => {
        if (loaded) {
            const fileNameDate = new Date().toISOString().split('T')[0];
            const titleName = counterparty?.name || clientName;
            if (titleName && titleName.trim()) {
                const sanitizedClient = titleName.trim().replace(/[\/\\?%*:|"<>]/g, '_');
                document.title = `PriceList_${sanitizedClient}_${fileNameDate}`;
            } else {
                document.title = `PriceList_${fileNameDate}`;
            }

            const timer = setTimeout(() => {
                window.print();
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [loaded, clientName, counterparty]);

    const allowedCategories = organization?.categories;

    const categoriesParam = searchParams.get('categories');
    const selectedCategories = useMemo(() => {
        if (!categoriesParam) return [];
        return categoriesParam.split(',').map(c => decodeURIComponent(c.trim())).filter(Boolean);
    }, [categoriesParam]);

    // Group products by category
    const groupedProducts = useMemo(() => {
        let filtered = products;
        if (Array.isArray(allowedCategories) && allowedCategories.length > 0) {
            filtered = filtered.filter(p => !p.category || allowedCategories.includes(p.category));
        }
        if (selectedCategories.length > 0) {
            filtered = filtered.filter(p => p.category && selectedCategories.includes(p.category));
        }

        const groups: Record<string, Product[]> = {};
        filtered.forEach((p) => {
            const cat = p.category || "Без категорії";
            if (!groups[cat]) groups[cat] = [];
            groups[cat].push(p);
        });

        const sortedCategories = Object.keys(groups).sort((a, b) => {
            if (Array.isArray(allowedCategories) && allowedCategories.length > 0) {
                const idxA = allowedCategories.indexOf(a);
                const idxB = allowedCategories.indexOf(b);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                if (idxA !== -1) return -1;
                if (idxB !== -1) return 1;
            }
            return a.localeCompare(b);
        });

        return sortedCategories.map(cat => ({
            category: cat,
            items: groups[cat].sort((a, b) => a.name.localeCompare(b.name))
        }));
    }, [products, allowedCategories, selectedCategories]);

    if (!loaded) return <div className="p-10 text-center text-gray-500">Підготовка прайс-листа до друку...</div>;

    const date = new Date().toLocaleDateString('uk-UA');
    let globalIndex = 1;

    const activePriceType = priceTypes.find((pt) => pt.slug === priceTypeId || String(pt.id) === String(priceTypeId));
    const isVatPriceType = Boolean(activePriceType?.isVat);
    const isVat = isVatPriceType || counterparty?.defaultSalesType?.trim().toLowerCase() === 'з пдв';
    const priceColumnHeader = isVat ? 'Ціна, грн/кг/шт з ПДВ' : 'Ціна, грн/кг/шт без ПДВ';

    return (
        <div className="bg-white p-6 max-w-5xl mx-auto text-black font-sans text-xs sm:text-sm">
            {/* Header Information */}
            <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                    <div className="font-semibold text-gray-700">Контактна інформація:</div>
                    <div className="text-gray-900 font-medium">
                        {[organization?.name, organization?.requisites?.address || organization?.fullDetails].filter(Boolean).join(' ')}
                    </div>
                    {(organization?.requisites?.salesPhone || organization?.requisites?.phone) && (
                        <div className="font-bold mt-1 text-[#2E3192] print:text-black">
                            Відділ продажу: {organization?.requisites?.salesPhone || organization?.requisites?.phone}
                        </div>
                    )}
                </div>
                <BrandLogo variant="monochrome" size="sm" className="shrink-0" />
            </div>

            {/* Title Banner */}
            <div className="bg-yellow-300 border border-black p-2.5 text-center font-bold text-base uppercase mb-2 shadow-sm">
                ПРАЙС-ЛИСТ на {date} р.
            </div>

            {/* Table */}
            <table className="w-full border-collapse border border-black">
                <thead>
                    <tr className="bg-gray-100 font-bold">
                        <th className="border border-black p-1.5 text-center w-8">№</th>
                        <th className="border border-black p-1.5 text-center">Назва продукції</th>
                        <th className="border border-black p-1.5 text-center w-24">Штрих-код</th>
                        <th className="border border-black p-1.5 text-center w-24">Пакування одиниці</th>
                        <th className="border border-black p-1.5 text-center w-24">Тара</th>
                        <th className="border border-black p-1.5 text-center w-20">Вага нетто в тарі</th>
                        <th className="border border-black p-1.5 text-center w-28">{priceColumnHeader}</th>
                    </tr>
                </thead>
                <tbody>
                    {groupedProducts.map((group) => (
                        <React.Fragment key={group.category}>
                            {/* Category Header Row */}
                            <tr className="bg-gray-200/80 font-bold">
                                <td colSpan={7} className="border border-black px-2 py-1 text-left text-xs uppercase tracking-wider bg-gray-200">
                                    📁 {group.category}
                                </td>
                            </tr>
                            {/* Products in Category */}
                            {group.items.map((p) => {
                                const inBoxText = p.inBox ? `${p.inBox} ${p.unit || 'шт'}` : '';
                                const { price } = getEffectiveProductPrice(p, priceTypeId, activeDiscounts);
                                const displayPrice = isVatPriceType ? priceNoVatToWithVat(price) : Number(price);
                                const priceStr = Number(displayPrice).toFixed(2);
                                const isHighlighted = p.category && p.category.toLowerCase().includes('сир твердий');

                                return (
                                    <tr key={p.id} className={isHighlighted ? 'bg-yellow-100' : 'bg-white hover:bg-gray-50'}>
                                        <td className="border border-black p-1 text-center font-medium">{globalIndex++}</td>
                                        <td className="border border-black p-1 text-left font-medium">{p.name}</td>
                                        <td className="border border-black p-1 text-center text-gray-700">{p.barcode || ''}</td>
                                        <td className="border border-black p-1 text-center text-gray-700">{p.packing || ''}</td>
                                        <td className="border border-black p-1 text-center text-gray-700">{p.tara || ''}</td>
                                        <td className="border border-black p-1 text-center text-gray-700">{inBoxText}</td>
                                        <td className="border border-black p-1 text-center font-bold">{priceStr} ₴</td>
                                    </tr>
                                );
                            })}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>
            
            {/* Screen-only back button */}
            <div className="mt-8 print:hidden text-center">
                <button 
                    onClick={() => window.history.back()}
                    className="px-5 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow hover:bg-indigo-700 transition-colors"
                >
                    Повернутися назад
                </button>
            </div>
        </div>
    );
}
