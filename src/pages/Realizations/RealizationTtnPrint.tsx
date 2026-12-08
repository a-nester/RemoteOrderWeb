import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { RealizationService } from '../../services/realization.service';
import { OrganizationService } from '../../services/organization.service';
import type { Realization } from '../../types/realization';
import type { Organization } from '../../types/organization';
import { numberToWordsUk, integerToWordsUk } from '../../utils/numberToWords';
import {
    formatDateCapitalMonthUk,
    formatShortDateUk,
    generateTtnNumber,
    formatCommaNumber,
    formatTtnQuantity,
    getTemperatureRegime,
    DEFAULT_VAT_SUPPLIER,
} from '../../utils/officialDocHelpers';

export default function RealizationTtnPrint() {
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
                console.error('Failed to load realization for TTN print', err);
                setError(err.response?.data?.message || err.message || 'Не вдалося завантажити ТТН');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    useEffect(() => {
        if (realization) {
            const ttnNum = generateTtnNumber(realization.date, realization.accountingNumber, realization.number);
            document.title = `ТТН_${ttnNum}`;
            const timer = setTimeout(() => {
                window.print();
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [realization]);

    if (loading) {
        return (
            <div className="p-10 text-center text-gray-500 font-medium">
                Підготовка ТТН до друку...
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
    const supplierRawName = realization.organizationName || organization?.name || DEFAULT_VAT_SUPPLIER.shortName;
    const supplierShortName = supplierRawName.toLowerCase().includes('приватне підприємство') && supplierRawName.toLowerCase().includes('смакосир')
        ? DEFAULT_VAT_SUPPLIER.shortName
        : supplierRawName;
    const supplierEdrpou = req.edrpou || DEFAULT_VAT_SUPPLIER.edrpou;
    const supplierWithEdrpou = `${supplierShortName} ${supplierEdrpou}`.trim();

    const placeOfIssue = req.placeOfIssue || DEFAULT_VAT_SUPPLIER.placeOfIssue;
    const loadingAddress = req.address
        ? req.address.replace(/^\d{5}\s+Рівненська\s+обл,?\s*/i, '').trim()
        : DEFAULT_VAT_SUPPLIER.shortAddress;

    const officialNumber = realization.accountingNumber?.trim() || realization.number;
    const ttnNumber = generateTtnNumber(realization.date, realization.accountingNumber, realization.number);
    const accompanyingDoc = `Видаткова накладна № ${officialNumber} від ${formatShortDateUk(realization.date)}р.`;

    const officialCounterpartyName =
        realization.counterpartyOfficialName?.trim() || realization.counterpartyName || '';

    const counterpartyLine = [
        officialCounterpartyName,
        realization.counterpartyEdrpou?.trim() || '',
    ].filter(Boolean).join(' ');

    const vehicleInfo = realization.vehicleInfo?.trim() || '';
    const transportType = realization.transportType?.trim() || 'міжміський';
    const driverName = realization.driverName?.trim() || '';
    const driverPosition = realization.driverPosition?.trim() || '';
    const driverWithPosition = [driverName, driverPosition].filter(Boolean).join(', ');

    const vehicleLength = realization.vehicleLength?.trim() || '6';
    const vehicleWidth = realization.vehicleWidth?.trim() || '1.97';
    const vehicleHeight = realization.vehicleHeight?.trim() || '2.35';

    const items = realization.items || [];
    const totalPlaces = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
    const totalWithVat = Number(realization.amount || 0);
    const totalWithoutVat = Math.round((totalWithVat / 1.2) * 100) / 100;
    const vatAmount = Math.round((totalWithVat - totalWithoutVat) * 100) / 100;

    const rawDirector = (realization.organizationFullDetails || organization?.fullDetails || '').trim();
    const directorTtnLine = rawDirector
        ? (rawDirector.toLowerCase().includes('погребицький')
            ? DEFAULT_VAT_SUPPLIER.directorTtn
            : rawDirector.toLowerCase().includes('директор')
                ? rawDirector
                : `${rawDirector}, директор`)
        : DEFAULT_VAT_SUPPLIER.directorTtn;

    const entityHint =
        "(повне найменування (прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), код платника податків згідно з Єдиним державним реєстром підприємств та організацій України (ЄДРПОУ) або податковий номер / серія та номер паспорта)";

    return (
        <div className="bg-gray-100 print:bg-white text-black min-h-screen pb-8 print:pb-0">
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
                    ТТН № {ttnNumber} (Форма № 1-ТН, 2 сторінки, альбомна орієнтація)
                </div>
                <button
                    onClick={() => window.print()}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm font-medium shadow-sm"
                >
                    <Printer className="mr-2 h-4 w-4" />
                    Друкувати
                </button>
            </div>

            {/* PAGE 1: Official A4 Landscape TTN Form № 1-ТН (Лицьовий бік) */}
            <div
                className="ttn-sheet mx-auto mt-4 print:mt-0 bg-white text-black p-6 sm:p-8 max-w-[297mm] shadow-md print:shadow-none print:p-0 print:m-0 print:max-w-none"
                style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '9.5pt', lineHeight: 1.28 }}
            >
                {/* Top-right Appendix Note */}
                <div className="flex justify-end mb-2">
                    <div className="text-left" style={{ fontSize: '8.5pt', width: '38%', lineHeight: 1.22 }}>
                        <div>Додаток 7</div>
                        <div>до Правил перевезень вантажів</div>
                        <div>автомобільним транспортом в Україні пункт 11.1 глави 11</div>
                    </div>
                </div>

                {/* Title & Form Number */}
                <div className="relative text-center mb-3">
                    <div className="font-bold uppercase" style={{ fontSize: '12pt' }}>
                        ТОВАРНО-ТРАНСПОРТНА НАКЛАДНА
                    </div>
                    <div className="font-bold mt-0.5" style={{ fontSize: '10.5pt' }}>
                        №&nbsp;&nbsp;&nbsp;{ttnNumber}&nbsp;&nbsp;&nbsp;{formatDateCapitalMonthUk(realization.date)}
                    </div>
                    <div className="absolute right-0 bottom-0 font-normal" style={{ fontSize: '9pt' }}>
                        Форма № 1-ТН
                    </div>
                </div>

                {/* Header Lines */}
                <div className="space-y-2.5">
                    {/* Row 4: Place of issue */}
                    <div className="flex items-baseline gap-2">
                        <span className="whitespace-nowrap">Місце складання</span>
                        <span className="border-b border-black font-bold px-2 min-w-[180px] text-left">
                            {placeOfIssue}
                        </span>
                    </div>

                    {/* Row 5-6: Vehicle, Trailer, Transport Type */}
                    <div className="grid grid-cols-12 gap-2.5 items-start">
                        <div className="col-span-5 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Автомобіль</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {vehicleInfo || '\u00A0'}
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (марка, модель, тип, реєстраційний номер)
                                </div>
                            </div>
                        </div>

                        <div className="col-span-4 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Причіп/напівпричіп</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">&nbsp;</div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (марка, модель, тип, реєстраційний номер)
                                </div>
                            </div>
                        </div>

                        <div className="col-span-3 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Вид перевезень</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 text-center min-h-[18px]">
                                    {transportType}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 7-8: Vehicle storage address */}
                    <div className="flex items-start gap-1.5">
                        <span className="whitespace-nowrap pt-0.5">Місце, де зберігається автомобіль</span>
                        <div className="flex-1">
                            <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                {loadingAddress}
                            </div>
                            <div className="text-left text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                (адреса місцезнаходження автомобільного перевізника, його структурного підрозділу або філії, де зберігається транспортний засіб)
                            </div>
                        </div>
                    </div>

                    {/* Row 9-10: Carrier & Driver */}
                    <div className="grid grid-cols-12 gap-2.5 items-start">
                        <div className="col-span-8 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Автомобільний перевізник</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {supplierWithEdrpou}
                                </div>
                                <div className="text-left text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                    {entityHint}
                                </div>
                            </div>
                        </div>

                        <div className="col-span-4 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Водій</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {driverName ? `${driverName},` : '\u00A0'}
                                </div>
                                <div className="text-left text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                    (прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), номер посвідчення водія)
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 11-12: Shipper */}
                    <div className="flex items-start gap-1.5">
                        <span className="whitespace-nowrap pt-0.5">Вантажовідправник</span>
                        <div className="flex-1">
                            <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                {supplierWithEdrpou}
                            </div>
                            <div className="text-left text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                {entityHint}
                            </div>
                        </div>
                    </div>

                    {/* Row 13-14: Consignee */}
                    <div className="flex items-start gap-1.5">
                        <span className="whitespace-nowrap pt-0.5">Вантажоодержувач</span>
                        <div className="flex-1">
                            <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                {counterpartyLine || '\u00A0'}
                            </div>
                            <div className="text-left text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                {entityHint}
                            </div>
                        </div>
                    </div>

                    {/* Row 15-16: Loading & Unloading Points */}
                    <div className="grid grid-cols-12 gap-2.5 items-start">
                        <div className="col-span-6 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Пункт навантаження</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {loadingAddress}
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (місцезнаходження)
                                </div>
                            </div>
                        </div>
                        <div className="col-span-6 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Пункт розвантаження</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {realization.counterpartyAddress || '\u00A0'}
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (місцезнаходження)
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 17-18: Places count (words), Gross mass, Received by driver/forwarder */}
                    <div className="grid grid-cols-12 gap-2 items-start">
                        <div className="col-span-3 flex items-start gap-1">
                            <span className="whitespace-nowrap pt-0.5">кількість місць</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 text-center min-h-[18px]">
                                    {integerToWordsUk(totalPlaces)}
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (словами)
                                </div>
                            </div>
                        </div>
                        <div className="col-span-3 flex items-start gap-1">
                            <span className="whitespace-nowrap pt-0.5">, масою брутто, т</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 text-center min-h-[18px]">
                                    &nbsp;
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (словами)
                                </div>
                            </div>
                        </div>
                        <div className="col-span-6 flex items-start gap-1">
                            <span className="whitespace-nowrap pt-0.5">, отримав водій/експедитор</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {driverWithPosition || '\u00A0'}
                                </div>
                                <div className="text-left text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                    (прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), посада, підпис)
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 19-20: Vehicle Dimensions */}
                    <div className="grid grid-cols-12 gap-2.5 items-end">
                        <div className="col-span-4 leading-tight" style={{ fontSize: '8.5pt' }}>
                            <div>Відомості про транспортний засіб</div>
                            <div>(автомобіль/автопоїзд/комбінований транспортний засіб)</div>
                        </div>
                        <div className="col-span-2 text-center">
                            <div className="border-b border-black px-1 min-h-[18px]">{vehicleLength}</div>
                            <div className="text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>(довжина, м)</div>
                        </div>
                        <div className="col-span-2 text-center">
                            <div className="border-b border-black px-1 min-h-[18px]">{vehicleWidth}</div>
                            <div className="text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>(ширина, м)</div>
                        </div>
                        <div className="col-span-2 text-center">
                            <div className="border-b border-black px-1 min-h-[18px]">{vehicleHeight}</div>
                            <div className="text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>(висота, м)</div>
                        </div>
                        <div className="col-span-2 text-center">
                            <div className="border-b border-black px-1 min-h-[18px]">&nbsp;</div>
                            <div className="text-gray-800 leading-tight mt-0.5" style={{ fontSize: '6.5pt' }}>
                                (загальна вага/маса з вантажем та маса брутто, т)
                            </div>
                        </div>
                    </div>

                    {/* Row 21-22: Total sum in words & VAT */}
                    <div className="grid grid-cols-12 gap-2 items-start">
                        <div className="col-span-9 flex items-start gap-1.5">
                            <span className="whitespace-nowrap pt-0.5">Усього відпущено на загальну суму</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 min-h-[18px]">
                                    {numberToWordsUk(totalWithVat)}
                                </div>
                                <div className="text-center text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                                    (словами, з урахуванням ПДВ)
                                </div>
                            </div>
                        </div>
                        <div className="col-span-3 flex items-start gap-1">
                            <span className="whitespace-nowrap pt-0.5">, у т.ч. ПДВ</span>
                            <div className="flex-1">
                                <div className="border-b border-black font-bold px-1 text-center min-h-[18px] whitespace-nowrap">
                                    {vatAmount.toFixed(2)} грн.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Row 23: Accompanying Documents */}
                    <div className="flex items-baseline gap-2 pt-1">
                        <span className="whitespace-nowrap">Супровідні документи на вантаж</span>
                        <span className="flex-1 border-b border-black font-bold px-1">
                            {accompanyingDoc}
                        </span>
                    </div>
                </div>
            </div>

            {/* PAGE 2: ВІДОМОСТІ ПРО ВАНТАЖ + Підписи + ВАНТАЖНО-РОЗВАНТАЖУВАЛЬНІ ОПЕРАЦІЇ */}
            <div
                className="ttn-sheet ttn-page-break mx-auto mt-6 print:mt-0 bg-white text-black p-6 sm:p-8 max-w-[297mm] shadow-md print:shadow-none print:p-0 print:m-0 print:max-w-none"
                style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '9pt', lineHeight: 1.24 }}
            >
                {/* Cargo Table Heading */}
                <div className="text-center font-bold uppercase mb-2" style={{ fontSize: '10.5pt' }}>
                    ВІДОМОСТІ ПРО ВАНТАЖ
                </div>

                {/* Cargo Table (exact 12 columns matching 1834 ттн.xls) */}
                <table className="w-full border-collapse" style={{ fontSize: '8.5pt' }}>
                    <thead>
                        <tr>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '28px' }}>
                                № з/п
                            </th>
                            <th className="border border-black px-1.5 py-1.5 text-center font-normal" style={{ width: '24%' }}>
                                Найменування вантажу (туші, напівтуші, четвертини, відруби, шматки м'яса)* / номер контейнера; клас небезпечних речовин, до якого віднесено вантаж, у разі перевезення небезпечних вантажів
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '6%' }}>
                                Ідентифікаційний номер тварини від якої отримано сировину
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '5%' }}>
                                Вид тварини*
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '7.5%' }}>
                                Температурний режим транспортування**
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '5.5%' }}>
                                Одиниця вимірювання
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '5.5%' }}>
                                Кількість місць
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '7%' }}>
                                Ціна без ПДВ за одиницю, грн
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '7.5%' }}>
                                Загальна сума з ПДВ, грн
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '5%' }}>
                                Вид пакування
                            </th>
                            <th className="border border-black px-1.5 py-1.5 text-center font-normal" style={{ width: '16%' }}>
                                Документи з вантажем
                            </th>
                            <th className="border border-black px-1 py-1.5 text-center font-normal" style={{ width: '5%' }}>
                                Маса брутто, т
                            </th>
                        </tr>
                        {/* Column Numbers Row */}
                        <tr>
                            <td className="border border-black text-center py-0.5">1</td>
                            <td className="border border-black text-center py-0.5">2</td>
                            <td className="border border-black text-center py-0.5">3</td>
                            <td className="border border-black text-center py-0.5">4</td>
                            <td className="border border-black text-center py-0.5"></td>
                            <td className="border border-black text-center py-0.5">5</td>
                            <td className="border border-black text-center py-0.5">6</td>
                            <td className="border border-black text-center py-0.5">7</td>
                            <td className="border border-black text-center py-0.5">8</td>
                            <td className="border border-black text-center py-0.5">9</td>
                            <td className="border border-black text-center py-0.5">10</td>
                            <td className="border border-black text-center py-0.5">11</td>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, idx) => {
                            const priceNoVat = Number(item.price || 0) / 1.2;
                            const totalItemWithVat = Number(item.total || 0);
                            return (
                                <tr key={item.id || idx}>
                                    <td className="border border-black px-1 py-1 text-center align-middle">
                                        {idx + 1}
                                    </td>
                                    <td className="border border-black px-1.5 py-1 text-left align-middle">
                                        {item.officialName?.trim() || ''}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-center align-middle"></td>
                                    <td className="border border-black px-1 py-1 text-center align-middle"></td>
                                    <td className="border border-black px-1 py-1 text-center align-middle whitespace-nowrap">
                                        {getTemperatureRegime(item)}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-center align-middle">
                                        {item.unit || 'шт'}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-right align-middle whitespace-nowrap">
                                        {formatTtnQuantity(item.quantity)}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-right align-middle whitespace-nowrap">
                                        {formatCommaNumber(priceNoVat, 2)}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-right align-middle whitespace-nowrap">
                                        {formatCommaNumber(totalItemWithVat, 2)}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-left align-middle">
                                        ящ.
                                    </td>
                                    <td className="border border-black px-1.5 py-1 text-left align-middle">
                                        {accompanyingDoc}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-right align-middle">
                                        0
                                    </td>
                                </tr>
                            );
                        })}

                        {/* Totals Row */}
                        <tr>
                            <td colSpan={2} className="border border-black px-1.5 py-1 text-left font-bold">
                                Всього:
                            </td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black px-1 py-1 text-right font-bold whitespace-nowrap">
                                {totalWithVat.toFixed(2)}
                            </td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                            <td className="border border-black"></td>
                        </tr>
                    </tbody>
                </table>

                {/* Handover Signatures (Здав / Прийняв) */}
                <div className="mt-5 grid grid-cols-12 gap-6" style={{ fontSize: '9pt' }}>
                    <div className="col-span-6">
                        <div className="mb-3">Здав (відповідальна особа вантажовідправника)</div>
                        <div className="border-b border-black font-bold px-1 min-h-[18px] w-4/5">
                            {directorTtnLine}
                        </div>
                        <div className="text-center w-4/5 text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                            (прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)
                        </div>
                    </div>

                    <div className="col-span-6">
                        <div className="mb-3 text-right">Прийняв (відповідальна особа вантажоодержувача)</div>
                        <div className="border-b border-black font-bold px-1 min-h-[18px] w-4/5 ml-auto">
                            {officialCounterpartyName || '\u00A0'}
                        </div>
                        <div className="text-center w-4/5 ml-auto text-gray-800 mt-0.5" style={{ fontSize: '7pt' }}>
                            (прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)
                        </div>
                    </div>
                </div>

                {/* Loading / Unloading Operations Table */}
                <div className="mt-6">
                    <div className="text-center font-bold uppercase mb-2" style={{ fontSize: '9.5pt' }}>
                        ВАНТАЖНО-РОЗВАНТАЖУВАЛЬНІ ОПЕРАЦІЇ
                    </div>
                    <table className="w-full border-collapse" style={{ fontSize: '8.5pt' }}>
                        <thead>
                            <tr>
                                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center font-normal" style={{ width: '18%' }}>
                                    Операція
                                </th>
                                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center font-normal" style={{ width: '18%' }}>
                                    Маса брутто, т
                                </th>
                                <th colSpan={3} className="border border-black px-1.5 py-1 text-center font-normal" style={{ width: '46%' }}>
                                    Час (год., хв.)
                                </th>
                                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center font-normal" style={{ width: '18%' }}>
                                    Підпис відповідальної особи
                                </th>
                            </tr>
                            <tr>
                                <th className="border border-black px-1.5 py-1 text-center font-normal">прибуття</th>
                                <th className="border border-black px-1.5 py-1 text-center font-normal">вибуття</th>
                                <th className="border border-black px-1.5 py-1 text-center font-normal">простою</th>
                            </tr>
                            <tr>
                                <td className="border border-black text-center py-0.5">1</td>
                                <td className="border border-black text-center py-0.5">2</td>
                                <td className="border border-black text-center py-0.5">3</td>
                                <td className="border border-black text-center py-0.5">4</td>
                                <td className="border border-black text-center py-0.5">5</td>
                                <td className="border border-black text-center py-0.5">6</td>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-black px-2 py-2">Навантаження</td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                            </tr>
                            <tr>
                                <td className="border border-black px-2 py-2">Розвантаження</td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                                <td className="border border-black px-1.5 py-2"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Footnotes */}
                <div className="mt-3 space-y-0.5 text-gray-800" style={{ fontSize: '7.5pt' }}>
                    <div>* відомості заповнюються у разі перевезення туш, напівтуш, четвертин, відрубів, шматків м'яса.</div>
                    <div>** відомості заповнюються у разі перевезення харчових продуктів, які потребують дотримання температурного режиму.</div>
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: A4 landscape;
                        margin: 8mm 10mm;
                    }
                    body {
                        background: white !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    .ttn-page-break {
                        page-break-before: always;
                        break-before: page;
                    }
                }
            `}</style>
        </div>
    );
}
