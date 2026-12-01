import { inject, Injectable } from "@angular/core";
import { RepriceFileService } from "./reprice-file.service";

@Injectable({
    providedIn: 'root'
})
export class RepricePngExportService {
    private readonly fileSvc = inject(RepriceFileService);

    async createPngBlob(svg: string): Promise<Blob> {
        const svgBlob = new Blob([svg], {
            type: 'image/svg+xml;charset=utf-8'
        });

        const url = URL.createObjectURL(svgBlob);

        try {
            const image = await this.loadImage(url);
            const canvas = document.createElement('canvas');

            canvas.width = image.naturalWidth * 2;
            canvas.height = image.naturalHeight * 2;

            const context = canvas.getContext('2d');

            if (!context) {
                throw new Error('Не удалось создать canvas-контекст');
            }

            context.scale(2, 2);
            context.drawImage(image, 0, 0);

            return await this.canvasToBlob(canvas);
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async exportSvg(svg: string, fileName: string): Promise<boolean> {
        const pngBlob = await this.createPngBlob(svg);

        return this.fileSvc.exportFile(pngBlob, fileName);
    }

    private loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const image = new Image();

            image.onload = () => resolve(image);
            image.onerror = () => reject(
                new Error('Не удалось преобразовать svg в изображение')
            );

            image.src = url;
        });
    }

    private canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
        return new Promise((resolve, reject) => {
            canvas.toBlob(blob => {
                if (!blob) {
                    reject(new Error('Не удалось создать png'));
                    return;
                }

                resolve(blob);
            }, 'image/png');
        });
    }
}