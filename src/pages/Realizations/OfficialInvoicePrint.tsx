import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { RealizationService } from '../../services/realization.service';
import { OrganizationService } from '../../services/organization.service';
import type { Realization } from '../../types/realization';
import type { Organization } from '../../types/organization';
import { numberToWordsUk } from '../../utils/numberToWords';
import {
    formatDateCapitalMonthUk,
    formatCommaNumber,
    DEFAULT_VAT_SUPPLIER,
} from '../../utils/officialDocHelpers';

export default function OfficialInvoicePrint() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [realization, setRealization] = useState<Realization | null>(null);
    const [organization, setOrganization] = useState<Organization | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;
        const load = async () => {
            try {
                setLoading(true);
                const [relData, orgData] = await Promise.all([
                    RealizationService.getById(id),
                    OrganizationService.getOrganization().catch(() => null),
                ]);
                setRealization(relData);
                setOrganization(orgData);
            } catch (err: any) {
                console.error('Failed to load realization for official invoice print', err);
                setError(err.response?.data?.message || err.message || 'Не вдалося завантажити накладну');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    useEffect(() => {
        if (realization) {
            const docNum = realization.accountingNumber?.trim() || realization.number;
            document.title = `Видаткова_накладна_${docNum}`;
            const timer = setTimeout(() => {
                window.print();
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [realization]);

    if (loading) {
        return (
            <div className="p-10 text-center text-gray-500 font-medium">
                Підготовка офіційної накладної до друку...
            </div>
        );
    }

    if (error || !realization) {
        return (
            <div className="p-10 text-center text-red-500 font-medium">
                {error || 'Накладну не знайдено'}
                <div className="mt-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                    >
                        Повернутися назад
                    </button>
                </div>
            </div>
        );
    }

    const req = realization.organizationRequisites || organization?.requisites || {};
    const supplierName = realization.organizationName || organization?.name || DEFAULT_VAT_SUPPLIER.name;
    const edrpou = req.edrpou || DEFAULT_VAT_SUPPLIER.edrpou;
    const phone = req.phone || DEFAULT_VAT_SUPPLIER.phone;
    const accountNumber = req.accountNumber || DEFAULT_VAT_SUPPLIER.accountNumber;
    const bankName = req.bankName || DEFAULT_VAT_SUPPLIER.bankName;
    const tin = req.tin || DEFAULT_VAT_SUPPLIER.tin;
    const certificateNumber = req.certificateNumber || DEFAULT_VAT_SUPPLIER.certificateNumber;
    const address = req.address || DEFAULT_VAT_SUPPLIER.address;
    const placeOfIssue = (req.placeOfIssue || DEFAULT_VAT_SUPPLIER.placeOfIssue).replace(/\s+/g, '');

    const rawDirector = (realization.organizationFullDetails || organization?.fullDetails || '').trim();
    const directorLine = rawDirector
        ? (rawDirector.toLowerCase().includes('директор') ? rawDirector : `директор ${rawDirector}`)
        : DEFAULT_VAT_SUPPLIER.directorInvoice;

    const officialNumber = realization.accountingNumber?.trim() || realization.number;
    const totalWithVat = Number(realization.amount || 0);
    const totalWithoutVat = Math.round((totalWithVat / 1.2) * 100) / 100;
    const vatAmount = Math.round((totalWithVat - totalWithoutVat) * 100) / 100;

    return (
        <div className="bg-white text-black min-h-screen">
            {/* Screen-only toolbar */}
            <div className="print:hidden sticky top-0 z-50 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex justify-between items-center shadow-sm">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Назад
                </button>
                <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Офіційна видаткова накладна № {officialNumber}
                </div>
                <button
                    onClick={() => window.print()}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm font-medium shadow-sm"
                >
                    <Printer className="mr-2 h-4 w-4" />
                    Друкувати
                </button>
            </div>

            {/* Official A4 Portrait Invoice matching 1834.xls */}
            <div
                className="mx-auto bg-white text-black p-6 sm:p-8 max-w-[210mm] print:p-0 print:m-0 print:max-w-none"
                style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '10pt', lineHeight: 1.3 }}
            >
                {/* Supplier & Recipient Requisites Block */}
                <table className="w-full border-collapse mb-4" style={{ fontSize: '9.5pt' }}>
                    <tbody>
                        <tr>
                            <td className="align-top font-bold underline pr-3 whitespace-nowrap" style={{ width: '135px' }}>
                                Постачальник
                            </td>
                            <td className="align-top font-normal">
                                {supplierName}
                            </td>
                        </tr>
                        <tr>
                            <td></td>
                            <td className="align-top">
                                ЄДРПОУ {edrpou}{phone ? `, тел. ${phone}` : ''}
                            </td>
                        </tr>
                        <tr>
                            <td></td>
                            <td className="align-top">
                                Р/р {accountNumber}{bankName ? ` в ${bankName}` : ''}
                            </td>
                        </tr>
                        <tr>
                            <td></td>
                            <td className="align-top">
                                ІПН {tin}{certificateNumber ? `, номер свідоцтва ${certificateNumber}` : ''}
                            </td>
                        </tr>
                        <tr>
                            <td style={{ height: '6px' }}></td>
                            <td></td>
                        </tr>
                        <tr>
                            <td></td>
                            <td className="align-top pb-2">
                                Адреса {address}
                            </td>
                        </tr>
                        <tr>
                            <td className="align-top font-bold underline pr-3 whitespace-nowrap">
                                Одержувач
                            </td>
                            <td className="align-top">
                                {realization.counterpartyOfficialName?.trim() || realization.counterpartyName}
                            </td>
                        </tr>
                        <tr>
                            <td></td>
                            <td className="align-top pb-0.5">
                                {realization.counterpartySubdivision?.trim() || '\u00A0'}
                            </td>
                        </tr>
                        <tr>
                            <td className="align-top font-bold underline pr-3 whitespace-nowrap">
                                Платник
                            </td>
                            <td className="align-top">той самий</td>
                        </tr>
                        <tr>
                            <td className="align-top font-bold underline pr-3 whitespace-nowrap">
                                Замовлення
                            </td>
                            <td className="align-top">
                                {realization.comment?.trim() ? realization.comment.trim() : 'Без замовлення'}
                            </td>
                        </tr>
                        <tr>
                            <td className="align-top font-bold underline pr-3 whitespace-nowrap">
                                Умова продажу:
                            </td>
                            <td className="align-top">Безготівковий розрахунок</td>
                        </tr>
                    </tbody>
                </table>

                {/* Centered Title */}
                <div className="text-center my-4">
                    <div className="font-bold" style={{ fontSize: '12.5pt' }}>
                        Видаткова накладна № {officialNumber}
                    </div>
                    <div className="font-bold" style={{ fontSize: '11.5pt' }}>
                        від {formatDateCapitalMonthUk(realization.date)}
                    </div>
                </div>

                {/* Items Table (exact 6 columns matching 1834.xls) */}
                <table className="w-full border-collapse" style={{ fontSize: '9.5pt' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#d9d9d9' }}>
                            <th
                                className="border border-black px-1 py-1 text-center font-bold"
                                style={{ width: '32px' }}
                            >
                                №
                            </th>
                            <th className="border border-black px-2 py-1 text-center font-bold">
                                Товар
                            </th>
                            <th
                                className="border border-black px-1 py-1 text-center font-bold"
                                style={{ width: '38px' }}
                            >
                                Од.
                            </th>
                            <th
                                className="border border-black px-1.5 py-1 text-center font-bold whitespace-nowrap"
                                style={{ width: '80px' }}
                            >
                                Кількість
                            </th>
                            <th
                                className="border border-black px-1.5 py-1 text-center font-bold whitespace-nowrap"
                                style={{ width: '92px' }}
                            >
                                Ціна без ПДВ
                            </th>
                            <th
                                className="border border-black px-1.5 py-1 text-center font-bold whitespace-nowrap"
                                style={{ width: '96px' }}
                            >
                                Сума без ПДВ
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {(realization.items || []).map((item, idx) => {
                            const qty = Number(item.quantity || 0);
                            const priceNoVat = Number(item.price || 0) / 1.2;
                            const sumNoVat = Number(item.total || 0) / 1.2;
                            return (
                                <tr key={item.id || idx}>
                                    <td className="border border-black px-1 py-0.5 text-right align-top">
                                        {idx + 1}
                                    </td>
                                    <td className="border border-black px-1.5 py-0.5 text-left align-top">
                                        {item.officialName?.trim() || ''}
                                    </td>
                                    <td className="border border-black px-1 py-0.5 text-center align-top">
                                        {item.unit || 'шт'}
                                    </td>
                                    <td className="border border-black px-1.5 py-0.5 text-right align-top whitespace-nowrap">
                                        {formatCommaNumber(qty, 3)}
                                    </td>
                                    <td className="border border-black px-1.5 py-0.5 text-right align-top whitespace-nowrap">
                                        {formatCommaNumber(priceNoVat, 2)}
                                    </td>
                                    <td className="border border-black px-1.5 py-0.5 text-right align-top whitespace-nowrap">
                                        {formatCommaNumber(sumNoVat, 2)}
                                    </td>
                                </tr>
                            );
                        })}

                        {/* Totals Rows (matching 1834.xls: label in col 5, bordered value in col 6) */}
                        <tr>
                            <td colSpan={4} className="border-0"></td>
                            <td className="border-0 px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                Разом без ПДВ:
                            </td>
                            <td className="border border-black px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                {formatCommaNumber(totalWithoutVat, 2)}
                            </td>
                        </tr>
                        <tr>
                            <td colSpan={4} className="border-0"></td>
                            <td className="border-0 px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                ПДВ:
                            </td>
                            <td className="border border-black px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                {formatCommaNumber(vatAmount, 2)}
                            </td>
                        </tr>
                        <tr>
                            <td colSpan={4} className="border-0"></td>
                            <td className="border-0 px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                Всього з ПДВ:
                            </td>
                            <td className="border border-black px-1.5 py-0.5 text-right font-bold whitespace-nowrap">
                                {formatCommaNumber(totalWithVat, 2)}
                            </td>
                        </tr>
                    </tbody>
                </table>

                {/* Total Sum in Words */}
                <div className="mt-4 space-y-0.5" style={{ fontSize: '9.5pt' }}>
                    <div>Всього на суму:</div>
                    <div className="font-bold">
                        {numberToWordsUk(totalWithVat)}
                    </div>
                    <div className="font-bold">
                        ПДВ:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{vatAmount.toFixed(2)} грн.
                    </div>
                </div>

                {/* Place of Issue */}
                <div className="mt-4 flex items-baseline gap-3" style={{ fontSize: '9.5pt', paddingLeft: '24px' }}>
                    <span className="font-bold">Місце складання:</span>
                    <span>{placeOfIssue}</span>
                </div>

                {/* Signatures */}
                <div className="mt-6 grid grid-cols-2 gap-10" style={{ fontSize: '9.5pt', paddingLeft: '24px' }}>
                    <div>
                        <div className="flex items-end gap-2">
                            <span className="font-bold whitespace-nowrap">Від постачальника*</span>
                            <span className="flex-1 border-b border-black h-4"></span>
                        </div>
                        <div className="text-center mt-0.5" style={{ paddingLeft: '110px' }}>
                            {directorLine}
                        </div>
                    </div>

                    <div>
                        <div className="flex items-end gap-2">
                            <span className="font-bold whitespace-nowrap">Отримав(ла)</span>
                            <span className="flex-1 border-b border-black h-4"></span>
                        </div>
                        <div className="mt-2 flex justify-between text-xs" style={{ paddingLeft: '75px' }}>
                            <span>за дов.</span>
                            <span>№ ____________</span>
                            <span>від &nbsp;&nbsp;.&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;</span>
                        </div>
                    </div>
                </div>

                {/* Footnote */}
                <div className="mt-4" style={{ fontSize: '8pt', paddingLeft: '24px' }}>
                    * Відповідальний за здійснення господарської операції і правильність її оформлення
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 10mm 12mm;
                    }
                    body {
                        background: white !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                }
            `}</style>
        </div>
    );
}
