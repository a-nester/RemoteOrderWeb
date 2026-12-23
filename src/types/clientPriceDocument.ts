export interface ClientPriceDocumentItem {
    id?: string;
    documentId?: string;
    productId: string;
    productCode?: string;
    productName?: string;
    productUnit?: string;
    category?: string;
    costPrice: number;
    basePrice: number;
    basePriceWithVat?: number | null;
    discountPercent: number;
    finalPrice: number;
    finalPriceNoVat?: number;
    finalPriceWithVat?: number | null;
}

export interface ClientPriceDocument {
    id: string;
    number: string;
    date: string;
    counterpartyId: string;
    counterpartyName?: string;
    priceTypeId?: string;
    priceTypeName?: string;
    priceTypeIsVat?: boolean;
    status: 'DRAFT' | 'APPLIED';
    comment?: string;
    roundingMethod?: 'UP' | 'DOWN';
    roundingValue?: number;
    createdBy?: number;
    createdByName?: string;
    postedBy?: number;
    postedByName?: string;
    postedAt?: string;
    createdAt?: string;
    updatedAt?: string;
    items?: ClientPriceDocumentItem[];
}

export interface PrepareClientPriceItemsResponse {
    counterpartyId: string;
    counterpartyName: string;
    priceTypeId?: string;
    priceTypeName: string;
    priceTypeIsVat?: boolean;
    items: ClientPriceDocumentItem[];
}

export interface ActiveClientDiscount {
    id: string;
    counterpartyId: string;
    productId: string;
    productCode: string;
    productName: string;
    priceTypeIsVat?: boolean;
    discountPercent: number;
    documentId?: string;
    roundingMethod?: 'UP' | 'DOWN';
    roundingValue?: number;
    basePrice?: number;
    basePriceWithVat?: number | null;
    finalPrice?: number;
    finalPriceNoVat?: number;
    finalPriceWithVat?: number | null;
}
