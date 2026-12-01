import { inject, Injectable } from "@angular/core";
import { RepriceDocument } from "../models/reprice-document.model";
import { RepriceExportFile } from "../models/reprice-export.model";
import { RepriceFileService } from "./reprice-file.service";

@Injectable({
    providedIn: 'root'
})
export class RepriceExportService {
    private readonly fileSvc = inject(RepriceFileService);

    private readonly formatVersion = 1;

    async createExportBlob(document: RepriceDocument): Promise<{
        blob: Blob;
        fileName: string;
    }> {
        const exportFile: RepriceExportFile = {
            format: 'reprice',
            formatVersion: this.formatVersion,
            exportedAt: new Date().toISOString(),
            document: structuredClone(document)
        };

        const content = JSON.stringify(exportFile, null, 2);
        const blob = new Blob(
            [content],
            { type: 'application/json;charset=utf-8' }
        );

        return {
            blob,
            fileName: this.getFileName(document)
        };
    }

    async exportDocument(document: RepriceDocument): Promise<boolean> {
        const { blob, fileName } = await this.createExportBlob(document);

        return this.fileSvc.exportFile(blob, fileName);
    }

    private getFileName(document: RepriceDocument): string {
        const name = document.name
            .trim()
            .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
            .replace(/\s+/g, '-')
            .slice(0, 60);

        return `reprice_${name}_${document.date}.reprice`;
    }
}