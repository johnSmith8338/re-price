export interface RepriceProduct {
    id: string;
    name: string;
    article: string;
    quantity: number | null;
    unit: string;
    oldPrice: number | null;
    newPrice: number | null;
    sortOrder: number;
}