import { Injectable } from "@angular/core";
import { RepriceProduct } from "../models/reprice-product.model";
import { RepriceProductCalculation, RepriceSummary } from "../models/reprice-calculation.model";

@Injectable({
    providedIn: 'root'
})
export class RepriceCalculationEngine {
    /** Проверяем, учитывать товар в расчётах или нет */
    isCalculableProduct(
        product: RepriceProduct
    ): product is RepriceProduct & {
        quantity: number;
        oldPrice: number;
        newPrice: number;
    } {
        return (
            product.name.trim().length > 0 &&
            typeof product.quantity === 'number' &&
            Number.isFinite(product.quantity) &&
            product.quantity > 0 &&
            typeof product.oldPrice === 'number' &&
            typeof product.newPrice === 'number' &&
            Number.isSafeInteger(product.oldPrice) &&
            Number.isSafeInteger(product.newPrice) &&
            product.oldPrice >= 0 &&
            product.newPrice >= 0
        );
    }

    /** Рассчитываем изменение стоимости остатка одного товара */
    calculateProduct(
        product: RepriceProduct
    ): RepriceProductCalculation | null {
        if (!this.isCalculableProduct(product)) return null;

        // Цены хранятся в копейках.
        // Округляем итоговую стоимость до целой копейки.
        const oldTotal = Math.round(product.quantity * product.oldPrice);
        const newTotal = Math.round(product.quantity * product.newPrice);

        const difference = newTotal - oldTotal;

        const percentage = oldTotal === 0
            ? null
            : difference / oldTotal * 100;

        const changeType =
            difference > 0 ? 'increase' :
                difference < 0 ? 'decrease' :
                    'unchanged';

        return {
            oldTotal,
            newTotal,
            difference,
            percentage,
            changeType
        };
    }

    /** Рассчитываем общую статистику документа */
    calculateSummary(products: RepriceProduct[]): RepriceSummary {
        const summary: RepriceSummary = {
            productsCount: 0,
            oldPriceTotal: 0,
            newPriceTotal: 0,
            differenceTotal: 0,
            percentageTotal: null,
            increasedCount: 0,
            decreasedCount: 0,
            unchangedCount: 0
        };

        for (const product of products) {
            const calculation = this.calculateProduct(product);

            if (!calculation) continue;

            summary.productsCount++;

            summary.oldPriceTotal += calculation.oldTotal;
            summary.newPriceTotal += calculation.newTotal;
            summary.differenceTotal += calculation.difference;

            switch (calculation.changeType) {
                case 'increase':
                    summary.increasedCount++;
                    break;

                case 'decrease':
                    summary.decreasedCount++;
                    break;

                case 'unchanged':
                    summary.unchangedCount++;
                    break;
            }
        }

        if (summary.oldPriceTotal > 0) {
            summary.percentageTotal = summary.differenceTotal / summary.oldPriceTotal * 100;
        }

        return summary;
    }
}