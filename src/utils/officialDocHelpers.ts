import type { RealizationItem } from '../types/realization';

const UK_MONTHS_GENITIVE_CAP = [
    'Січня',
    'Лютого',
    'Березня',
    'Квітня',
    'Травня',
    'Червня',
    'Липня',
    'Серпня',
    'Вересня',
    'Жовтня',
    'Листопада',
    'Грудня',
];

/**
 * Formats date as "2 Грудня 2026 р." (matching 1C / 1834.xls & 1834 ттн.xls).
 */
export function formatDateCapitalMonthUk(dateString?: string): string {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const day = d.getDate();
    const month = UK_MONTHS_GENITIVE_CAP[d.getMonth()] || '';
    const year = d.getFullYear();
    return `${day} ${month} ${year} р.`;
}

/**
 * Formats date as "02.12.26" (for TTN accompanying document "від 02.12.26р.").
 */
export function formatShortDateUk(dateString?: string): string {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${dd}.${mm}.${yy}`;
}

/**
 * Generates TTN number as YYYY + digits of accounting number without leading zeros.
 * Example: date="2026-12-02", accountingNumber="РН-0001834" -> "20261834".
 */
export function generateTtnNumber(dateString?: string, accountingNumber?: string | null, fallbackNumber?: string): string {
    const d = dateString ? new Date(dateString) : new Date();
    const year = !isNaN(d.getTime()) ? String(d.getFullYear()) : String(new Date().getFullYear());
    const source = (accountingNumber || '').trim() || (fallbackNumber || '').trim();
    const digitsMatch = source.match(/\d+/g);
    const allDigits = digitsMatch ? digitsMatch.join('') : '';
    const stripped = allDigits.replace(/^0+/, '');
    return stripped ? `${year}${stripped}` : year;
}

/**
 * Formats number with Ukrainian comma decimal separator (e.g. 5 -> "5,000", 44.8 -> "44,80").
 */
export function formatCommaNumber(val: number, decimals: number): string {
    const num = Number(val || 0);
    return num.toFixed(decimals).replace('.', ',');
}

/**
 * Formats quantity for TTN "Кількість місць" (integers without trailing .000, decimals trimmed).
 */
export function formatTtnQuantity(val: number): string {
    const num = Number(val || 0);
    if (Number.isInteger(num)) return String(num);
    return Number(num.toFixed(3)).toString().replace('.', ',');
}

/**
 * Determines temperature regime for TTN based on product category and name:
 * Кисломолочка / сметана / сир кисломолочний / молоко / кефір / ряжанка / йогурт -> "від 0 до +6"
 * All other cheese products -> "від +5 до +10"
 */
export function getTemperatureRegime(item: Pick<RealizationItem, 'category' | 'productName'>): string {
    const cat = (item.category || '').toLowerCase();
    const name = (item.productName || '').toLowerCase();

    if (
        cat.includes('кисломолоч') ||
        name.includes('кисломолоч') ||
        name.includes('сметана') ||
        name.includes('кефір') ||
        name.includes('ряжанк') ||
        name.includes('йогурт') ||
        name.includes('молоко')
    ) {
        return 'від 0 до +6';
    }
    return 'від +5 до +10';
}

/**
 * Formats next suggested accounting number (e.g., "РН-0001834" -> "РН-0001835").
 */
export function incrementAccountingNumber(lastNum?: string | null): string {
    if (!lastNum || !lastNum.trim()) return 'РН-0000001';
    const trimmed = lastNum.trim();
    const match = trimmed.match(/^(.*?)(\d+)$/);
    if (!match) return trimmed;
    const prefix = match[1];
    const digits = match[2];
    const next = String(parseInt(digits, 10) + 1).padStart(digits.length, '0');
    return `${prefix}${next}`;
}

/**
 * Default fallback requisites for ПП "СМАКОСИР" if organization requisites are partially missing.
 */
export const DEFAULT_VAT_SUPPLIER = {
    name: 'ПРИВАТНЕ ПІДПРИЄМСТВО "СМАКОСИР"',
    shortName: 'ПП "Смакосир"',
    edrpou: '37246044',
    phone: '0673627724',
    accountNumber: 'UA393333680000026009300014346',
    bankName: 'ФРІВНЕНСЬКЕ ОБЛАСНЕ УП ВАТОЩАД М.РІВНЕ',
    tin: '372460417161',
    certificateNumber: '200128469',
    address: '35523 Рівненська обл, Дубенський р-н, с. Пасіки, вул. Берестецька,б.2Б',
    shortAddress: 'Дубенський р-н,с. Пасіки, вул. Берестецька 2Б',
    placeOfIssue: 'с. Пасіки',
    directorInvoice: 'директор Юрій Погребицький',
    directorTtn: 'Погребицький Ю. В., директор',
};
