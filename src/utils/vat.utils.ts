import type { Realization, RealizationItem } from '../types/realization';

export const VAT_RATE = 0.2;
export const VAT_MULTIPLIER = 1.2;

export function round2(val: number): number {
    const n = Number(val || 0);
    if (!Number.isFinite(n)) return 0;
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function priceNoVatToWithVat(priceNoVat: number): number {
    return round2(Number(priceNoVat || 0) * VAT_MULTIPLIER);
}

export function priceWithVatToNoVat(priceWithVat: number): number {
    return round2(Number(priceWithVat || 0) / VAT_MULTIPLIER);
}

export interface NetVatItemInput {
    quantity: number;
    price: number;
}

export interface NetVatItemComputed {
    quantity: number;
    priceNoVat: number;
    priceWithVat: number;
    totalNoVat: number;
    totalWithVat: number;
}

/**
 * 1C Variant A ("ПДВ зверху"):
 *  - per line: totalNoVat = round(quantity * priceNoVat, 2)
 *  - document: totalWithoutVat = sum(totalNoVat)
 *  - document: vatAmount = round(totalWithoutVat * 0.2, 2)
 *  - document: totalWithVat = round(totalWithoutVat + vatAmount, 2)
 *  - per line totalWithVat allocated as round(totalNoVat * 1.2, 2) with ±0.01..0.02 residual
 *    applied to the largest line so sum(item.totalWithVat) === totalWithVat exactly.
 */
export function calculateVatDocumentTotals<T extends NetVatItemInput>(items: T[]): {
    items: Array<T & NetVatItemComputed>;
    totalWithoutVat: number;
    vatAmount: number;
    totalWithVat: number;
} {
    const computed = items.map((item) => {
        const qty = Number(item.quantity || 0);
        const priceNoVat = round2(Number(item.price || 0));
        const priceWithVat = priceNoVatToWithVat(priceNoVat);
        const totalNoVat = round2(qty * priceNoVat);
        const totalWithVat = round2(totalNoVat * VAT_MULTIPLIER);
        return {
            ...item,
            quantity: qty,
            priceNoVat,
            priceWithVat,
            totalNoVat,
            totalWithVat,
        };
    });

    const totalWithoutVat = round2(computed.reduce((sum, it) => sum + it.totalNoVat, 0));
    const vatAmount = round2(totalWithoutVat * VAT_RATE);
    const totalWithVat = round2(totalWithoutVat + vatAmount);

    if (computed.length > 0) {
        const rawWithVatSum = round2(computed.reduce((sum, it) => sum + it.totalWithVat, 0));
        const diff = round2(totalWithVat - rawWithVatSum);
        if (Math.abs(diff) >= 0.005) {
            let maxIdx = 0;
            for (let i = 1; i < computed.length; i++) {
                if (computed[i].totalNoVat > computed[maxIdx].totalNoVat) {
                    maxIdx = i;
                }
            }
            computed[maxIdx].totalWithVat = round2(computed[maxIdx].totalWithVat + diff);
        }
    }

    return {
        items: computed,
        totalWithoutVat,
        vatAmount,
        totalWithVat,
    };
}

export interface RealizationLineBreakdown {
    item: RealizationItem;
    qty: number;
    priceNoVat: number;
    priceWithVat: number;
    sumNoVat: number;
    sumWithVat: number;
}

export interface RealizationVatBreakdown {
    isNetVatMode: boolean;
    lines: RealizationLineBreakdown[];
    totalWithoutVat: number;
    vatAmount: number;
    totalWithVat: number;
}

/**
 * Unified breakdown for RealizationDetails, OfficialInvoicePrint, RealizationTtnPrint, and officialDocsExport.
 * - For new net-of-VAT realizations (priceIncludesVat === false): uses exact 1C Variant A values without dividing by 1.2!
 * - For legacy realizations (priceIncludesVat !== false): preserves exact legacy division-by-1.2 behavior so historical docs never change!
 */
export function getRealizationVatBreakdown(realization: Realization): RealizationVatBreakdown {
    const items = realization.items || [];
    const isNetVatMode = realization.priceIncludesVat === false;

    if (isNetVatMode) {
        const lines: RealizationLineBreakdown[] = items.map((item) => {
            const qty = Number(item.quantity || 0);
            const priceNoVat = round2(Number(item.priceNoVat ?? item.price ?? 0));
            const priceWithVat = priceNoVatToWithVat(priceNoVat);
            const sumNoVat =
                item.totalNoVat !== undefined && item.totalNoVat !== null
                    ? round2(Number(item.totalNoVat))
                    : round2(qty * priceNoVat);
            const sumWithVat =
                item.total !== undefined && item.total !== null
                    ? round2(Number(item.total))
                    : round2(sumNoVat * VAT_MULTIPLIER);
            return {
                item,
                qty,
                priceNoVat,
                priceWithVat,
                sumNoVat,
                sumWithVat,
            };
        });

        const totalWithoutVat = round2(lines.reduce((s, l) => s + l.sumNoVat, 0));
        const vatAmount = round2(totalWithoutVat * VAT_RATE);
        const totalWithVat = round2(totalWithoutVat + vatAmount);

        return {
            isNetVatMode: true,
            lines,
            totalWithoutVat,
            vatAmount,
            totalWithVat,
        };
    }

    // Legacy mode (priceIncludesVat !== false): preserve existing calculations untouched
    const lines: RealizationLineBreakdown[] = items.map((item) => {
        const qty = Number(item.quantity || 0);
        const priceWithVat = Number(item.price || 0);
        const sumWithVat = Number(item.total || 0);
        const priceNoVat = priceWithVat / VAT_MULTIPLIER;
        const sumNoVat = sumWithVat / VAT_MULTIPLIER;
        return {
            item,
            qty,
            priceNoVat,
            priceWithVat,
            sumNoVat,
            sumWithVat,
        };
    });

    const totalWithVat = Number(realization.amount || 0);
    const totalWithoutVat = Math.round((totalWithVat / VAT_MULTIPLIER) * 100) / 100;
    const vatAmount = Math.round((totalWithVat - totalWithoutVat) * 100) / 100;

    return {
        isNetVatMode: false,
        lines,
        totalWithoutVat,
        vatAmount,
        totalWithVat,
    };
}
