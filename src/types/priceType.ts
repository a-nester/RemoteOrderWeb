export interface PriceType {
    id: string;
    name: string;
    slug: string; // e.g. "wholesale", "vip"
    currency?: string;
    isVat?: boolean;
    vatConvertedAt?: string | null;
    createdAt: number;
    updatedAt?: number;
    isDeleted?: boolean;
}
