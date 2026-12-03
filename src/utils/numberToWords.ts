export function numberToWordsUk(number: number): string {
    const units = ['', 'одна', 'дві', 'три', 'чотири', 'п\'ять', 'шість', 'сім', 'вісім', 'дев\'ять'];
    const teens = ['десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', 'п\'ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев\'ятнадцять'];
    const tens = ['', '', 'двадцять', 'тридцять', 'сорок', 'п\'ятдесят', 'шістдесят', 'сімдесят', 'вісімдесят', 'дев\'яносто'];
    const hundreds = ['', 'сто', 'двісті', 'триста', 'чотириста', 'п\'ятсот', 'шістсот', 'сімсот', 'вісімсот', 'дев\'ятсот'];

    if (number === 0) return 'нуль';

    const integerPart = Math.floor(number);
    const fractionalPart = Math.round((number - integerPart) * 100);

    let num = integerPart;

    // Helper to fix 1/2 gender for generic numbers vs specific thousands
    // Actually, simple approach: split into groups of 3

    // Hardcoded simple implementation for max 999 999 999

    // Billions
    const billions = Math.floor(num / 1000000000);
    if (billions > 0) {
        // Needs "один", "два" for masculine
        // Refactor logic: pass gender to getGroupWord?
        // For now, let's assume standard integer logic, but fix for 1 and 2 if needed.
        // Actually, "один мільярд", "два мільярди".
        // "одна тисяча", "дві тисячі".
    }

    // Easier: Just handle 0-999 and combine.
    // Let's rewrite slightly for clarity and correctness with genders.

    const getPart = (n: number, gender: 'masc' | 'fem'): string => {
        let res = '';
        // Hundreds
        res += hundreds[Math.floor(n / 100)] + ' ';
        // Tens/Units
        const rem = n % 100;
        if (rem >= 10 && rem < 20) {
            res += teens[rem - 10] + ' ';
        } else {
            res += tens[Math.floor(rem / 10)] + ' ';
            const u = rem % 10;
            if (u === 1) res += (gender === 'fem' ? 'одна ' : 'один ');
            else if (u === 2) res += (gender === 'fem' ? 'дві ' : 'два ');
            else if (u === 3) res += 'три ';
            else if (u === 4) res += 'чотири ';
            else if (u > 0) res += units[u] + ' '; // 5-9 same
        }
        return res;
    };

    let result = '';

    // Billions (masc)
    const b = Math.floor(num / 1000000000);
    num %= 1000000000;
    if (b > 0) {
        result += getPart(b, 'masc');
        const rem = b % 100;
        if (rem % 10 === 1 && rem !== 11) result += 'мільярд ';
        else if (rem % 10 >= 2 && rem % 10 <= 4 && (rem < 10 || rem > 20)) result += 'мільярди ';
        else result += 'мільярдів ';
    }

    // Millions (masc)
    const m = Math.floor(num / 1000000);
    num %= 1000000;
    if (m > 0) {
        result += getPart(m, 'masc');
        const rem = m % 100;
        if (rem % 10 === 1 && rem !== 11) result += 'мільйон ';
        else if (rem % 10 >= 2 && rem % 10 <= 4 && (rem < 10 || rem > 20)) result += 'мільйони ';
        else result += 'мільйонів ';
    }

    // Thousands (fem)
    const t = Math.floor(num / 1000);
    num %= 1000;
    if (t > 0) {
        result += getPart(t, 'fem');
        const rem = t % 100;
        if (rem % 10 === 1 && rem !== 11) result += 'тисяча ';
        else if (rem % 10 >= 2 && rem % 10 <= 4 && (rem < 10 || rem > 20)) result += 'тисячі ';
        else result += 'тисяч ';
    }

    // Currency (Grivna - fem)
    if (num > 0) {
        result += getPart(num, 'fem');
    } else if (result === '') {
        // Zero whole currency? Maybe not say anything or say "нуль"?
        // Usually "Нуль гривень"
    }

    // Add currency name
    const rem = integerPart % 100;
    if (rem % 10 === 1 && rem !== 11) result += 'гривня ';
    else if (rem % 10 >= 2 && rem % 10 <= 4 && (rem < 10 || rem > 20)) result += 'гривні ';
    else result += 'гривень ';

    // Kopeks
    const kopStr = String(fractionalPart).padStart(2, '0');
    result += `${kopStr} `;
    const krem = fractionalPart % 100;
    if (krem % 10 === 1 && krem !== 11) result += 'копійка';
    else if (krem % 10 >= 2 && krem % 10 <= 4 && (krem < 10 || krem > 20)) result += 'копійки';
    else result += 'копійок';

    // Capitalize first letter
    if (result.length > 0) {
        result = result.charAt(0).toUpperCase() + result.slice(1);
    }

    return result.replace(/\s+/g, ' ').trim();
}

/**
 * Converts a non-negative integer to Ukrainian words in lowercase (e.g. 89 -> "вісімдесят дев'ять").
 * Used for TTN "кількість місць (словами)".
 */
export function integerToWordsUk(n: number): string {
    const numVal = Math.round(Number(n) || 0);
    if (numVal <= 0) return 'нуль';

    const unitsMasc = ['', 'один', 'два', 'три', 'чотири', "п'ять", 'шість', 'сім', 'вісім', "дев'ять"];
    const unitsFem = ['', 'одна', 'дві', 'три', 'чотири', "п'ять", 'шість', 'сім', 'вісім', "дев'ять"];
    const teens = [
        'десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять',
        "п'ятнадцять", 'шістнадцять', 'сімнадцять', 'вісімнадцять', "дев'ятнадцять",
    ];
    const tens = ['', '', 'двадцять', 'тридцять', 'сорок', "п'ятдесят", 'шістдесят', 'сімдесят', 'вісімдесят', "дев'яносто"];
    const hundreds = ['', 'сто', 'двісті', 'триста', 'чотириста', "п'ятсот", 'шістсот', 'сімсот', 'вісімсот', "дев'ятсот"];

    const partToWords = (v: number, fem: boolean): string => {
        const parts: string[] = [];
        const h = Math.floor(v / 100);
        if (h > 0) parts.push(hundreds[h]);
        const rem = v % 100;
        if (rem >= 10 && rem < 20) {
            parts.push(teens[rem - 10]);
        } else {
            const t = Math.floor(rem / 10);
            const u = rem % 10;
            if (t > 0) parts.push(tens[t]);
            if (u > 0) parts.push(fem ? unitsFem[u] : unitsMasc[u]);
        }
        return parts.join(' ');
    };

    const chunks: string[] = [];
    let rem = numVal;

    const millions = Math.floor(rem / 1000000);
    rem %= 1000000;
    if (millions > 0) {
        chunks.push(partToWords(millions, false));
        const r = millions % 100;
        if (r % 10 === 1 && r !== 11) chunks.push('мільйон');
        else if (r % 10 >= 2 && r % 10 <= 4 && (r < 10 || r > 20)) chunks.push('мільйони');
        else chunks.push('мільйонів');
    }

    const thousands = Math.floor(rem / 1000);
    rem %= 1000;
    if (thousands > 0) {
        chunks.push(partToWords(thousands, true));
        const r = thousands % 100;
        if (r % 10 === 1 && r !== 11) chunks.push('тисяча');
        else if (r % 10 >= 2 && r % 10 <= 4 && (r < 10 || r > 20)) chunks.push('тисячі');
        else chunks.push('тисяч');
    }

    if (rem > 0) {
        chunks.push(partToWords(rem, false));
    }

    return chunks.join(' ').replace(/\s+/g, ' ').trim();
}
