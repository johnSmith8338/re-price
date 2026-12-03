import { describe, expect, it } from 'vitest';
import { RepriceCalculationEngine } from './reprice-calculation.engine';
import { RepriceProduct } from '../models/reprice-product.model';

describe('RepriceCalculationEngine', () => {
    const engine = new RepriceCalculationEngine();

    const createProduct = (
        oldPrice: number,
        newPrice: number,
        name = 'Test product',
        quantity = 1,
        unit = ''
    ): RepriceProduct => ({
        id: crypto.randomUUID(),
        name,
        article: '',
        quantity,
        unit,
        oldPrice,
        newPrice,
        sortOrder: 0
    });

    it('should calculate price increase for product quantity', () => {
        const product = createProduct(4000, 4500, 'Sugar', 12.5, 'kg');

        expect(engine.calculateProduct(product)).toEqual({
            oldTotal: 50000,
            newTotal: 56250,
            difference: 6250,
            percentage: 12.5,
            changeType: 'increase'
        });
    });

    it('should calculate price decrease', () => {
        const product = createProduct(10000, 8000);

        expect(engine.calculateProduct(product)).toEqual({
            oldTotal: 10000,
            newTotal: 8000,
            difference: -2000,
            percentage: -20,
            changeType: 'decrease'
        });
    });

    it('should detect unchanged price', () => {
        const product = createProduct(10000, 10000);

        expect(engine.calculateProduct(product)).toEqual({
            oldTotal: 10000,
            newTotal: 10000,
            difference: 0,
            percentage: 0,
            changeType: 'unchanged'
        });
    });

    it('should return null percentage when old total is zero', () => {
        const product = createProduct(0, 10000, 'Test', 4);

        expect(engine.calculateProduct(product)).toEqual({
            oldTotal: 0,
            newTotal: 40000,
            difference: 40000,
            percentage: null,
            changeType: 'increase'
        });
    });

    it('should ignore incomplete products in summary', () => {
        const products = [
            createProduct(10000, 15000),
            createProduct(20000, 18000),
            createProduct(10000, 10000),
            createProduct(10000, 15000, '')
        ];

        expect(engine.calculateSummary(products)).toEqual({
            productsCount: 3,
            oldPriceTotal: 40000,
            newPriceTotal: 43000,
            differenceTotal: 3000,
            percentageTotal: 7.5,
            increasedCount: 1,
            decreasedCount: 1,
            unchangedCount: 1
        });
    });

    it('should ignore products with zero or missing quantity', () => {
        const products = [
            createProduct(10000, 15000, 'Product 1', 0),
            createProduct(10000, 15000, 'Product 2', null as unknown as number)
        ];

        expect(engine.calculateSummary(products).productsCount).toBe(0);
    });

    it('should calculate product without unit', () => {
        const product = createProduct(10000, 12000, 'Water', 4);

        expect(engine.calculateProduct(product)?.newTotal).toBe(48000);
    });
});